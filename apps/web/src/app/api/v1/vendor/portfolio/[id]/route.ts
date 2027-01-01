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

async function ownsItem(supabase: Awaited<ReturnType<typeof createClient>>, vendorId: string, itemId: string): Promise<boolean> {
  const { data } = await supabase
    .from('vendor_portfolio_items')
    .select('id')
    .eq('id', itemId)
    .eq('vendor_id', vendorId)
    .single()
  return !!data
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendorId = await getVendorId(supabase, user.id)
  if (!vendorId) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  if (!(await ownsItem(supabase, vendorId, id))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json()
  const parsed = z.object({ title: z.string().max(200).nullable().optional(), description: z.string().max(2000).nullable().optional(), event_type: z.string().max(100).nullable().optional(), is_featured: z.boolean().optional(), display_order: z.number().int().min(0).optional() }).safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid portfolio item' }, { status: 422 })
  const updateData = parsed.data

  const { data, error } = await supabase
    .from('vendor_portfolio_items')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendorId = await getVendorId(supabase, user.id)
  if (!vendorId) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  if (!(await ownsItem(supabase, vendorId, id))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // Fetch media_url to delete from storage
  const { data: item } = await supabase
    .from('vendor_portfolio_items')
    .select('media_url')
    .eq('id', id)
    .single()

  const { error } = await supabase
    .from('vendor_portfolio_items')
    .delete()
    .eq('id', id)

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // Best-effort: delete from storage
  if(process.env.EVENT_SPHERE_BACKEND==='atlas'&&item?.media_url){await (await database()).collection('_media').deleteOne({vendor_id:vendorId,user_id:user.id,public_url:item.media_url})}
  else if (item?.media_url) {
    const url = new URL(item.media_url)
    const pathParts = url.pathname.split('/object/public/portfolio/')
    if (pathParts.length > 1) {
      await supabase.storage.from('portfolio').remove([pathParts[1]])
    }
  }

  return NextResponse.json({ success: true })
}
