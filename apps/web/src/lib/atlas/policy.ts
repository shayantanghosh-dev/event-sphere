import type { Db, Document, ClientSession } from 'mongodb'
import { type Actor, isActive } from './auth'
const denied = { id: { $exists: false } }
const activeVendor = {is_active:true,deleted_at:null}
const publicTables = ['vendor_categories','budget_categories','subscription_plans']
const vendorTables = ['vendor_category_mappings','vendor_services','vendor_packages','vendor_portfolio_items','vendor_availability']
const eventTables = ['event_workspaces','event_tasks','event_notes','budget_items','event_vendor_shortlists']
const participants = ['inquiries','quotations','bookings','reviews']
export class Forbidden extends Error { constructor(){super('Forbidden');this.name='Forbidden'} }
export const assert = (valid: unknown) => {if (!valid) throw new Forbidden()}
export async function scope(db:Db,actor:Actor,table:string,write=false,session?:ClientSession):Promise<Document> {
  const a = isActive(actor) ? actor : null
  const uid = a?.user.id
  const role = a?.profile.role
  const admin = role==='admin'
  if (admin) return {}
  if (table==='user_profiles') return actor ? {id:actor.user.id} : denied
  if (publicTables.includes(table)) return write?denied:table==='vendor_categories'?{is_active:true}:{}
  const vendor=uid && role==='vendor' ? await db.collection('vendor_profiles').findOne({user_id:uid,deleted_at:null},{session}) : null
  const vid=vendor?.id
  if(table==='vendor_profiles') return write ? vid?{id:vid}:denied : vid?{$or:[activeVendor,{id:vid}]}:activeVendor
  if(vendorTables.includes(table)){
    if(write)return vid?{vendor_id:vid}:denied
    const ids=(await db.collection('vendor_profiles').find(activeVendor,{session,projection:{id:1}}).toArray()).map(v=>v.id)
    return {$and:[{vendor_id:{$in:vid?[...ids,vid]:ids}},...(['vendor_services','vendor_packages'].includes(table)?[{$or:[{is_active:true},...(vid?[{vendor_id:vid}]:[])]}]:[])]}
  }
  if(table==='events'||eventTables.includes(table)){
    if(!uid)return denied
    if(table==='events'){
      if(role==='customer')return {customer_id:uid,deleted_at:null}
      if(!write&&vid){
        const ids=await db.collection('inquiries').distinct('event_id',{vendor_id:vid},{session})
        return {id:{$in:ids},deleted_at:null}
      }
      return denied
    }
    if(role!=='customer')return denied
    const ids=await db.collection('events').distinct('id',{customer_id:uid,deleted_at:null},{session})
    return {event_id:{$in:ids}}
  }
  if(table==='vendor_favorites')return uid&&role==='customer'?{customer_id:uid}:denied
  if(participants.includes(table)){
    if(table==='reviews'&&!write)return {$or:[{is_published:true,is_flagged:{$ne:true}},...(uid?[{customer_id:uid}]:[]),...(vid?[{vendor_id:vid}]:[])]}
    if(!uid)return denied
    if(table==='quotations'&&role==='customer')return write?denied:{customer_id:uid,status:{$ne:'draft'}}
    if(table==='bookings'&&write)return denied
    return role==='customer'?{customer_id:uid}:vid?{vendor_id:vid}:denied
  }
  if(table==='conversations')return uid&&!write?{$or:[{customer_id:uid},{vendor_id:uid}]}:denied
  if(table==='messages'){
    if(!uid)return denied
    const ids=await db.collection('conversations').distinct('id',{$or:[{customer_id:uid},{vendor_id:uid}]},{session})
    return {conversation_id:{$in:ids},deleted_at:null}
  }
  if(table==='notifications')return uid?{user_id:uid}:denied
  if(table==='vendor_verifications'||table==='vendor_subscriptions')return vid?{vendor_id:vid}:denied
  return denied
}

export async function allowMutation(db:Db,a:Actor,table:string,op:'insert'|'update'|'delete',old:Document|null,row:Document,patch:Document,session:ClientSession){
  assert(isActive(a))
  const uid=a!.user.id,role=a!.profile.role
  if(role==='admin'){
    // Explicit administrative surfaces only; workflow state is managed separately.
    assert(['user_profiles','vendor_profiles','vendor_categories','reviews','notifications'].includes(table))
    return
  }
  const same=(fields:string[])=>assert(Object.keys(patch).every(k=>fields.includes(k)))
  const vendor=role==='vendor'?await db.collection('vendor_profiles').findOne({user_id:uid,deleted_at:null},{session}):null
  const vid=vendor?.id
  if(table==='user_profiles'){
    assert(op==='update'&&row.id===uid)
    same(['full_name','display_name','avatar_url','phone','city','state','country','bio','onboarding_completed','onboarding_step','preferences'])
  }else if(table==='vendor_profiles'){
    assert(role==='vendor'&&row.user_id===uid&&op!=='delete')
    same(['user_id','business_name','slug','tagline','description','logo_url','cover_image_url','website_url','instagram_url','facebook_url','youtube_url','address','city','state','pincode','service_areas','years_in_business','team_size','languages_spoken','pricing_type','base_price','max_price','currency','is_accepting_inquiries','is_active'])
    if(old)assert(old.user_id===row.user_id&&old.id===row.id&&old.is_active===row.is_active)
  }else if(vendorTables.includes(table)){
    assert(vid&&row.vendor_id===vid)
    if(table==='vendor_availability')assert(old?.status!=='booked'&&row.status!=='booked'&&!row.booking_id)
  }else if(table==='events'||eventTables.includes(table)){
    assert(role==='customer')
    const event=table==='events'?row:await db.collection('events').findOne({id:row.event_id,customer_id:uid,deleted_at:null},{session})
    assert(event?.customer_id===uid)
    if(table==='events'&&old)assert(old.customer_id===row.customer_id)
    if(row.workspace_id)assert(await db.collection('event_workspaces').findOne({id:row.workspace_id,event_id:row.event_id},{session}))
    if(table==='event_notes')assert(row.author_id===uid)
  }else if(table==='vendor_favorites'){
    assert(role==='customer'&&row.customer_id===uid)
    assert(await db.collection('vendor_profiles').findOne({id:row.vendor_id,...activeVendor},{session}))
  }else if(table==='inquiries'){
    if(op==='insert'){
      assert(role==='customer'&&row.customer_id===uid&&row.status==='sent')
      assert(await db.collection('events').findOne({id:row.event_id,customer_id:uid,deleted_at:null},{session}))
      assert(await db.collection('vendor_profiles').findOne({id:row.vendor_id,...activeVendor,is_accepting_inquiries:true},{session}))
    }else{
      assert(op==='update'&&old&&(old.customer_id===uid||old.vendor_id===vid))
      same(['status','viewed_at','responded_at','decline_reason'])
      const allowed=old!.customer_id===uid?['cancelled']:['viewed','responded','negotiating','accepted','rejected']
      assert(!['cancelled','rejected','expired'].includes(old!.status)&&allowed.includes(row.status))
    }
  }else if(table==='quotations'){
    assert(vid&&row.vendor_id===vid)
    if(op==='insert'){
      assert(row.status==='draft'&&row.total_amount>=0&&row.subtotal>=0)
      assert(await db.collection('inquiries').findOne({id:row.inquiry_id,event_id:row.event_id,vendor_id:vid,customer_id:row.customer_id},{session}))
      assert(await db.collection('conversations').findOne({id:row.conversation_id,inquiry_id:row.inquiry_id},{session}))
      if(row.package_id)assert(await db.collection('vendor_packages').findOne({id:row.package_id,vendor_id:vid},{session}))
    }else{
      assert(op==='update'&&old)
      same(['status'])
      assert((old!.status==='draft'&&['sent','draft','cancelled'].includes(row.status))||(['sent','viewed','negotiating'].includes(old!.status)&&row.status==='cancelled'))
    }
  }else if(table==='messages'){
    const conv=await db.collection('conversations').findOne({id:row.conversation_id,$or:[{customer_id:uid},{vendor_id:uid}]},{session})
    assert(conv)
    if(op==='insert')assert(row.sender_id===uid&&row.type==='text')
    else{assert(op==='update'&&old?.sender_id!==uid);same(['read_at','is_read'])}
  }else if(table==='reviews'){
    if(op==='insert')assert(role==='customer'&&row.customer_id===uid&&await db.collection('bookings').findOne({id:row.booking_id,customer_id:uid,vendor_id:row.vendor_id,event_id:row.event_id,status:'completed'},{session}))
    else{assert(op==='update'&&old?.vendor_id===vid&&!old?.vendor_response&&row.vendor_response);same(['vendor_response','vendor_responded_at'])}
  }else if(table==='notifications'){
    // Notifications for other accounts are emitted only by the transactional workflow layer.
    assert(op==='update'&&row.user_id===uid);same(['is_read','read_at'])
  }else throw new Forbidden()
}
