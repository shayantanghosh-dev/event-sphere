import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createQuotationSchema } from '@/lib/validations/vendor'

async function getVendorId(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', userId)
    .single()
  return data?.id ?? null
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendorId = await getVendorId(supabase, user.id)
  if (!vendorId) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  const { searchParams } = new URL(request.url)
  const inquiryId = searchParams.get('inquiry_id')

  let query = supabase
    .from('quotations')
    .select(`
      *,
      inquiries (id, subject, customer_id, events (id, name, type))
    `)
    .eq('vendor_id', vendorId)
    .order('created_at', { ascending: false })

  if (inquiryId) query = query.eq('inquiry_id', inquiryId)

  const { data, error } = await query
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
  const parsed = createQuotationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const data = parsed.data

  // Verify inquiry belongs to this vendor
  const { data: inquiry } = await supabase
    .from('inquiries')
    .select('id, customer_id, event_id, event_date, status')
    .eq('id', data.inquiry_id)
    .eq('vendor_id', vendorId)
    .single()

  if (!inquiry) return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 })

  const { data: conversation } = await supabase.from('conversations').select('id').eq('inquiry_id', inquiry.id).eq('customer_id', inquiry.customer_id).maybeSingle()
  if (!conversation) return NextResponse.json({ error: 'Inquiry conversation has not been created' }, { status: 409 })

  // Get current version number
  const { data: previous } = await supabase.from('quotations').select('version').eq('inquiry_id', data.inquiry_id).order('version', {ascending: false}).limit(1).maybeSingle()

  // Compute totals
  const round = (amount: number) => Math.round(amount * 100) / 100
  const lineItems = data.line_items.map(item => ({...item, total: round(item.quantity * item.unit_price)}))
  const subtotal = round(lineItems.reduce((sum, item) => sum + item.total, 0))
  const taxAmount = round(subtotal * (data.tax_rate / 100))
  const totalAmount = round(subtotal + taxAmount - data.discount_amount)
  if (!Number.isFinite(totalAmount) || totalAmount < 0 || totalAmount > 999999999999) return NextResponse.json({ error: 'Invalid quotation total' }, { status: 422 })

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + data.validity_days)

  const { data: quotation, error } = await supabase
    .from('quotations')
    .insert({
      vendor_id: vendorId,
      inquiry_id: data.inquiry_id,
      customer_id: inquiry.customer_id,
      package_id: data.package_id ?? null,
      version: (previous?.version ?? 0) + 1,
      conversation_id: conversation.id,
      event_id: inquiry.event_id,
      line_items: lineItems,
      subtotal,
      tax_rate: data.tax_rate,
      tax_amount: taxAmount,
      discount_amount: data.discount_amount,
      total_amount: totalAmount,
      event_date: data.event_date ?? inquiry.event_date,
      event_duration: data.event_duration ?? null,
      venue_type: data.venue_type ?? null,
      guest_count: data.guest_count ?? null,
      notes: data.notes ?? null,
      terms: data.terms ?? null,
      validity_days: data.validity_days,
      valid_until: expiresAt.toISOString().slice(0,10),
      status: 'draft',
    })
    .select()
    .single()

  if (error?.code === '23505') return NextResponse.json({ success: false, error: 'Concurrent quotation created; retry' }, { status: 409 })
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // The transaction that sends a draft notifies the customer and advances the inquiry.
  return NextResponse.json({ success: true, data: quotation }, { status: 201 })
}
