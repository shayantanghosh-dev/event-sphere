import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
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

  const parsed = z.object({
    title: z.string().max(200).nullable().optional(),
    description: z.string().max(2000).nullable().optional(),
    event_type: z.string().max(100).nullable().optional(),
    is_featured: z.boolean().optional(),
    display_order: z.number().int().min(0).optional(),
  }).strict().safeParse(await request.json().catch(() => null))
  if (!parsed.success || Object.keys(parsed.data).length === 0) return NextResponse.json({success: false, error: 'Invalid portfolio update'}, {status: 422})

  const { data, error } = await supabase
    .from('vendor_portfolio_items')
    .update(parsed.data)
    .eq('id', id)
    .eq('vendor_id', vendorId)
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
    .eq('vendor_id', vendorId)

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // Best-effort: delete from storage
  if (item?.media_url) {
    try {
      const url = new URL(item.media_url)
      const pathParts = url.pathname.split('/object/public/portfolio/')
      if (pathParts.length > 1 && pathParts[1].startsWith(`${vendorId}/`) && supabase.storage.from('portfolio').getPublicUrl(pathParts[1]).data.publicUrl === item.media_url) {
        await supabase.storage.from('portfolio').remove([pathParts[1]])
      }
    } catch { /* Invalid legacy URL; the database item is already deleted. */ }
  }

  return NextResponse.json({ success: true })
}
