import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
 const {id}=await params; const db=await createClient()
 const {data:{user}}=await db.auth.getUser()
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
 const parsed=z.object({status:z.enum(['in_progress','completed','cancelled_by_vendor','cancelled_by_customer'])}).safeParse(await request.json().catch(()=>null))
 if(!parsed.success)return NextResponse.json({error:'Invalid status'},{status:422})
 const {data,error}=await db.rpc('transition_booking',{p_booking_id:id,p_status:parsed.data.status})
 if(error)return NextResponse.json({error:'Booking unavailable or transition not allowed'},{status:error.code==='42501'?403:409})
 return NextResponse.json({success:true,data})
}
