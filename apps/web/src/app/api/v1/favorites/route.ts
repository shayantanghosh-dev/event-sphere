import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
export async function GET() {
 const db=await createClient(); const {data:{user}}=await db.auth.getUser()
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
 const {data,error}=await db.from('vendor_favorites').select('vendor_id').eq('customer_id',user.id)
 return error?NextResponse.json({error:'Unable to load favorites'},{status:500}):NextResponse.json({success:true,data})
}
export async function POST(request:NextRequest) {
 const db=await createClient(); const {data:{user}}=await db.auth.getUser()
 if(!user)return NextResponse.json({error:'Sign in to save favorites'},{status:401})
 const parsed=z.object({vendor_id:z.string().uuid(),saved:z.boolean()}).safeParse(await request.json().catch(()=>null))
 if(!parsed.success)return NextResponse.json({error:'Invalid favorite'},{status:422})
 const {vendor_id,saved}=parsed.data
 const {error}=saved?await db.from('vendor_favorites').upsert({customer_id:user.id,vendor_id},{onConflict:'customer_id,vendor_id'}):await db.from('vendor_favorites').delete().eq('customer_id',user.id).eq('vendor_id',vendor_id)
 return error?NextResponse.json({error:'Unable to update favorite'},{status:500}):NextResponse.json({success:true})
}
