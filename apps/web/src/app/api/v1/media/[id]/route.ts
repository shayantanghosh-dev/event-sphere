import { NextRequest, NextResponse } from 'next/server'
import { Binary } from 'mongodb'
import { currentActor, isActive } from '@/lib/atlas/auth'
import { database } from '@/lib/atlas/database'
const limit=2*1024*1024
const types=['image/jpeg','image/png','image/webp']
function signature(bytes:Uint8Array,type:string){
  if(type==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255
  if(type==='image/png')return bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10'
  return type==='image/webp'&&Buffer.from(bytes.slice(0,4)).toString()==='RIFF'&&Buffer.from(bytes.slice(8,12)).toString()==='WEBP'
}
export async function PUT(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  if(process.env.EVENT_SPHERE_BACKEND!=='atlas')return new Response(null,{status:404})
  const actor=await currentActor()
  if(!isActive(actor)||actor?.profile.role!=='vendor')return new Response(null,{status:403})
  const {id}=await params;const db=await database()
  const item=await db.collection('_media').findOne({id,user_id:actor!.user.id,bytes:{$exists:false},expiresAt:{$gt:new Date()}})
  const type=request.headers.get('content-type')??''
  if(!item||!types.includes(type)||item.type!==type)return new Response(null,{status:400})
  if(Number(request.headers.get('content-length'))>limit)return new Response(null,{status:413})
  const bytes=new Uint8Array(await request.arrayBuffer())
  if(bytes.length>limit||!signature(bytes,type))return new Response(null,{status:422})
  const result=await db.collection('_media').updateOne({id,user_id:actor!.user.id,bytes:{$exists:false}},{$set:{bytes:new Binary(bytes),uploadedAt:new Date()}})
  return NextResponse.json({success:result.modifiedCount===1},{status:result.modifiedCount===1?200:409})
}
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
  if(process.env.EVENT_SPHERE_BACKEND!=='atlas')return new Response(null,{status:404})
  const {id}=await params;const db=await database()
  const item=await db.collection('_media').findOne({id,bytes:{$exists:true}})
  if(!item)return new Response(null,{status:404})
  const vendor=await db.collection('vendor_profiles').findOne({id:item.vendor_id,is_active:true,deleted_at:null})
  if(!vendor)return new Response(null,{status:404})
  const published=await db.collection('vendor_portfolio_items').findOne({vendor_id:vendor.id,media_url:item.public_url})
  const a=await currentActor()
  if(!published&&a?.user.id!==item.user_id)return new Response(null,{status:404})
  return new Response(new Uint8Array(item.bytes.buffer),{headers:{'Content-Type':item.type,'X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=60'}})
}
