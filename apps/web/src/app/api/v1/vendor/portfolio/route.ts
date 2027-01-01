import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { database } from '@/lib/atlas/database'
import { createClient } from '@/lib/supabase/server'

async function getVendorId(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', userId)
    .single()
  return data?.id ?? null
}

export async function GET(_request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendorId = await getVendorId(supabase, user.id)
  if (!vendorId) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('vendor_portfolio_items')
    .select('*')
    .eq('vendor_id', vendorId)
    .order('display_order')

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendorId = await getVendorId(supabase, user.id)
  if (!vendorId) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  const parsed = z.object({media_url:z.string().url(), media_type:z.enum(['image','video']), title:z.string().max(200).optional(), description:z.string().max(2000).optional(), event_type:z.string().max(100).optional(), is_featured:z.boolean().optional()}).safeParse(await request.json().catch(()=>null))
  if (!parsed.success) return NextResponse.json({ success:false,error:'Invalid portfolio item' },{status:422})
  const {media_url,media_type,title,description,event_type,is_featured}=parsed.data
  const expected=process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/portfolio/' + vendorId + '/'
  if(process.env.EVENT_SPHERE_BACKEND==='atlas'){
    const db=await database()
    const media=await db.collection('_media').findOne({vendor_id:vendorId,user_id:user.id,public_url:media_url,bytes:{$exists:true}})
    if(!media||media_type!=='image')return NextResponse.json({error:'Upload a supported portfolio image first'},{status:422})
  }else if(!media_url.startsWith(expected)) return NextResponse.json({error:'Upload media to your portfolio first'},{status:422})
  const { count } = await supabase
    .from('vendor_portfolio_items')
    .select('*', { count: 'exact', head: true })
    .eq('vendor_id', vendorId)

  const { data, error } = await supabase
    .from('vendor_portfolio_items')
    .insert({
      vendor_id: vendorId,
      media_url,
      media_type,
      title: title ?? null,
      description: description ?? null,
      event_type: event_type ?? null,
      is_featured: is_featured ?? false,
      display_order: (count ?? 0) + 1,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data }, { status: 201 })
}
