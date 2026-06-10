import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function getVendorId(supabase: any, userId: string): Promise<string | null> {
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
    .from('vendor_portfolio')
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

  const body = await request.json()
  const { media_url, media_type, title, description, event_type, is_featured } = body

  if (!media_url || !media_type) {
    return NextResponse.json({ success: false, error: 'media_url and media_type are required' }, { status: 422 })
  }

  const { count } = await supabase
    .from('vendor_portfolio')
    .select('*', { count: 'exact', head: true })
    .eq('vendor_id', vendorId)

  const { data, error } = await supabase
    .from('vendor_portfolio')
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
