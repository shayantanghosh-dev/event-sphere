import type { ClientSession, Db, Document } from 'mongodb'
import { randomUUID } from 'node:crypto'
import { type Actor, isActive } from './auth'
import { makeDocument, transaction } from './database'
import { assert } from './policy'
const now=()=>new Date().toISOString()
const today=()=>now().slice(0,10)
export async function notify(db:Db,s:ClientSession,userId:string,type:string,title:string,body:string,resourceType:string,resourceId:string,actionUrl:string){
  await db.collection('notifications').insertOne(makeDocument('notifications',{user_id:userId,type,title,body,resource_type:resourceType,resource_id:resourceId,action_url:actionUrl}),{session:s})
}
async function updateWorkspace(db:Db,s:ClientSession,eventId:string){
  const e=await db.collection('events').findOne({id:eventId},{session:s})
  if(!e)return
  const tasks=await db.collection('event_tasks').find({event_id:eventId},{session:s}).toArray()
  const budget=await db.collection('budget_items').find({event_id:eventId,status:{$ne:'cancelled'}},{session:s}).toArray()
  const vendors=await db.collection('event_vendor_shortlists').distinct('vendor_id',{event_id:eventId,status:'booked'},{session:s})
  const done=tasks.filter(t=>['done','skipped'].includes(t.status)).length
  const spent=budget.reduce((sum,r)=>sum+(r.actual_amount??r.estimated_amount??0),0)
  const pct=tasks.length?done/tasks.length*100:0
  await db.collection('event_workspaces').updateOne({event_id:eventId},{$set:{tasks_total:tasks.length,tasks_completed:done,tasks_completion_pct:pct,budget_utilization_pct:e.budget_total>0?spent/e.budget_total*100:0,vendors_confirmed_count:vendors.length,overall_health_score:Math.round(pct*.4+(e.budget_total>0?30:0)+Math.min(vendors.length,3)*10),updated_at:now()}},{session:s})
}
export async function afterWrite(db:Db,s:ClientSession,table:string,op:string,row:Document,old:Document|null){
  if(table==='events'&&op==='insert') await db.collection('event_workspaces').insertOne(makeDocument('event_workspaces',{event_id:row.id}),{session:s})
  if(['events','event_tasks','budget_items','event_vendor_shortlists'].includes(table)) await updateWorkspace(db,s,table==='events'?row.id:row.event_id)
  if(table==='inquiries'&&op==='insert'){
    const vendor=await db.collection('vendor_profiles').findOne({id:row.vendor_id},{session:s})
    assert(vendor)
    const conv=makeDocument('conversations',{inquiry_id:row.id,customer_id:row.customer_id,vendor_id:vendor!.user_id,last_message_preview:row.message,vendor_unread:1})
    await db.collection('conversations').insertOne(conv,{session:s})
    await db.collection('messages').insertOne(makeDocument('messages',{conversation_id:conv.id,sender_id:row.customer_id,type:'text',content:row.message}),{session:s})
    await notify(db,s,vendor!.user_id,'new_inquiry','New inquiry received',row.subject,'inquiry',row.id,'/vendor/inquiries/'+row.id)
  }
  if(table==='inquiries'&&op==='update'&&old?.status!==row.status&&['accepted','rejected','cancelled'].includes(row.status)){
    const v=await db.collection('vendor_profiles').findOne({id:row.vendor_id},{session:s})
    if(v)await notify(db,s,row.status==='cancelled'?v.user_id:row.customer_id,'inquiry_'+row.status,'Inquiry '+row.status,'Your inquiry status has changed.','inquiry',row.id,row.status==='cancelled'?'/vendor/inquiries/'+row.id:'/events/'+row.event_id+'/inquiries/'+row.id)
  }
  if(table==='messages'&&op==='insert'){
    const conv=await db.collection('conversations').findOne({id:row.conversation_id},{session:s})
    assert(conv)
    await db.collection('conversations').updateOne({id:row.conversation_id},{$set:{last_message_at:row.created_at,last_message_preview:row.content,updated_at:now()},$inc:{[conv!.customer_id===row.sender_id?'vendor_unread':'customer_unread']:1}},{session:s})
  }
  if(table==='quotations'&&old?.status==='draft'&&row.status==='sent'){
    await db.collection('inquiries').updateOne({id:row.inquiry_id,status:{$in:['sent','viewed','negotiating','accepted']}},{$set:{status:'responded',updated_at:now()}},{session:s})
    await notify(db,s,row.customer_id,'quotation_sent','Quotation received','A vendor sent a quotation for your event.','quotation',row.id,'/events/'+row.event_id+'/inquiries/'+row.inquiry_id)
  }
  if(table==='reviews'){
    const visible=await db.collection('reviews').find({vendor_id:row.vendor_id,is_published:true,is_flagged:{$ne:true}},{session:s}).toArray()
    await db.collection('vendor_profiles').updateOne({id:row.vendor_id},{$set:{total_reviews:visible.length,avg_rating:visible.length?visible.reduce((sum,r)=>sum+r.rating,0)/visible.length:0}},{session:s})
    if(op==='insert'){const v=await db.collection('vendor_profiles').findOne({id:row.vendor_id},{session:s});if(v)await notify(db,s,v.user_id,'new_review','New review received','A customer reviewed your booking.','review',row.id,'/vendor/reviews')}
  }
}
export async function rpc(actor:Actor,name:string,args:Document){
  assert(isActive(actor))
  return transaction(async(db,s)=>{
    const uid=actor!.user.id,role=actor!.profile.role
    if(name==='respond_to_quotation'){
      assert(role==='customer'&&['accept','reject'].includes(args.p_action))
      const q=await db.collection('quotations').findOne({id:args.p_quotation_id,customer_id:uid,status:{$in:['sent','viewed','negotiating']}},{session:s})
      assert(q&&(!q.valid_until||q.valid_until>=today()))
      const i=await db.collection('inquiries').findOne({id:q!.inquiry_id,customer_id:uid,status:{$nin:['cancelled','rejected','expired']}},{session:s})
      assert(i)
      assert(!await db.collection('bookings').findOne({inquiry_id:i!.id},{session:s}))
      if(args.p_action==='accept'){
        const e=await db.collection('events').findOne({id:q!.event_id,customer_id:uid,deleted_at:null},{session:s})
        const date=q!.event_date??i!.event_date??e?.event_date
        assert(e&&date)
        const slot=await db.collection('vendor_availability').findOne({vendor_id:q!.vendor_id,date},{session:s})
        assert(!slot||['available','tentative'].includes(slot.status))
        const b=makeDocument('bookings',{quotation_id:q!.id,inquiry_id:i!.id,event_id:q!.event_id,customer_id:uid,vendor_id:q!.vendor_id,total_amount:q!.total_amount,event_date:date,booking_number:'BK-'+randomUUID()})
        await db.collection('bookings').insertOne(b,{session:s})
        if(slot)await db.collection('vendor_availability').updateOne({id:slot.id},{$set:{status:'booked',booking_id:b.id}},{session:s})
        else await db.collection('vendor_availability').insertOne(makeDocument('vendor_availability',{vendor_id:q!.vendor_id,date,status:'booked',booking_id:b.id}),{session:s})
        await db.collection('inquiries').updateOne({id:i!.id},{$set:{status:'accepted',responded_at:now()}},{session:s})
        await db.collection('event_vendor_shortlists').updateOne({event_id:q!.event_id,vendor_id:q!.vendor_id},{$set:{status:'booked'},$setOnInsert:{id:randomUUID(),created_at:now(),event_id:q!.event_id,vendor_id:q!.vendor_id}},{session:s,upsert:true})
        await db.collection('quotations').updateMany({inquiry_id:i!.id,id:{$ne:q!.id},status:{$in:['draft','sent','viewed','negotiating']}},{$set:{status:'cancelled'}},{session:s})
        await db.collection('vendor_profiles').updateOne({id:q!.vendor_id},{$inc:{total_bookings:1}},{session:s})
        await updateWorkspace(db,s,q!.event_id)
      }
      const status=args.p_action==='accept'?'accepted':'rejected'
      await db.collection('quotations').updateOne({id:q!.id},{$set:{status,responded_at:now(),updated_at:now()}},{session:s})
      const v=await db.collection('vendor_profiles').findOne({id:q!.vendor_id},{session:s})
      if(v)await notify(db,s,v.user_id,'quotation_'+status,'Quotation '+status,'The customer responded to your quotation.','quotation',q!.id,'/vendor/quotations/'+q!.id)
      return {...q,status}
    }
    if(name==='transition_booking'){
      const b=await db.collection('bookings').findOne({id:args.p_booking_id},{session:s});assert(b)
      const v=await db.collection('vendor_profiles').findOne({id:b!.vendor_id},{session:s})
      const next=args.p_status
      const allowed=(uid===v?.user_id&&((b!.status==='confirmed'&&next==='in_progress')||(b!.status==='in_progress'&&next==='completed')||(['confirmed','in_progress'].includes(b!.status)&&next==='cancelled_by_vendor')))||(uid===b!.customer_id&&['confirmed','in_progress'].includes(b!.status)&&next==='cancelled_by_customer')
      assert(allowed)
      const patch={status:next,updated_at:now(),...(next==='completed'?{completed_at:now()}:{}),...(next.startsWith('cancelled_')?{cancelled_at:now()}:{})}
      await db.collection('bookings').updateOne({id:b!.id},{$set:patch},{session:s})
      if(next.startsWith('cancelled_')){await db.collection('vendor_availability').deleteOne({booking_id:b!.id},{session:s});await db.collection('vendor_profiles').updateOne({id:b!.vendor_id},{$inc:{total_bookings:-1}},{session:s})}
      return {...b,...patch}
    }
    throw new Error('Unknown workflow')
  })
}
