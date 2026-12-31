import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const statusUpdateSchema = z.object({
  status: z.enum(['sent', 'withdrawn']),
})

async function getVendorId(supabase: any, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', userId)
    .single()
  return data?.id ?? null
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('quotations')
    .select(`
      *,
      inquiries (id, subject, events (id, name, type, event_date)),
      vendor_profiles (id, business_name, logo_url, city, state)
    `)
    .eq('id', id)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Access check
  const vendorId = await getVendorId(supabase, user.id)
  const isVendor = vendorId && data.vendor_id === vendorId
  const isCustomer = data.customer_id === user.id

  if (!isVendor && !isCustomer) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({ success: true, data })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const vendorId = await getVendorId(supabase, user.id)
  if (!vendorId) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  const { data: quotation } = await supabase
    .from('quotations')
    .select('id, vendor_id, status, customer_id, inquiry_id')
    .eq('id', id)
    .eq('vendor_id', vendorId)
    .single()

  if (!quotation) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  const parsed = statusUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  if (quotation.status !== 'draft' && parsed.data.status === 'sent') {
    return NextResponse.json({ error: 'Only draft quotations can be sent' }, { status: 400 })
  }

  if (parsed.data.status === 'withdrawn' && !['draft', 'sent', 'viewed', 'negotiating'].includes(quotation.status)) return NextResponse.json({error: 'Quotation cannot be withdrawn in its current status'}, {status: 409})

  const { data: updated, error } = await supabase
    .from('quotations')
    .update({ status: parsed.data.status === 'withdrawn' ? 'cancelled' : 'sent' })
    .eq('id', id)
    .eq('vendor_id', vendorId)
    .eq('status', quotation.status)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  if (parsed.data.status === 'sent') {
    await supabase.from('notifications').insert({
      user_id: quotation.customer_id,
      type: 'quotation_sent',
      title: 'Quotation sent',
      body: 'The vendor has sent you a quotation',
      resource_type: 'quotation',
      resource_id: id,
      action_url: `/events`,
    })
  }

  return NextResponse.json({ success: true, data: updated })
}
