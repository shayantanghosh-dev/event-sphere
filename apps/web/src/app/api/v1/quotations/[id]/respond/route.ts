import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const respondSchema = z.object({
  action: z.enum(['accept', 'reject']),
  rejection_reason: z.string().max(500).optional(),
})

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = respondSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data: quotation } = await supabase
    .from('quotations')
    .select('id, customer_id, vendor_id, inquiry_id, total_amount, status, expires_at')
    .eq('id', id)
    .eq('customer_id', user.id)
    .single()

  if (!quotation) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (!['sent', 'viewed'].includes(quotation.status)) {
    return NextResponse.json({ error: `Cannot respond to quotation in status: ${quotation.status}` }, { status: 400 })
  }

  if (quotation.expires_at && new Date(quotation.expires_at) < new Date()) {
    return NextResponse.json({ error: 'This quotation has expired' }, { status: 400 })
  }

  const { action } = parsed.data
  const newStatus = action === 'accept' ? 'accepted' : 'rejected'

  const { data: updated, error } = await supabase
    .from('quotations')
    .update({ status: newStatus, responded_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // Get vendor user_id for notification
  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('user_id')
    .eq('id', quotation.vendor_id)
    .single()

  if (vendorProfile) {
    await supabase.from('notifications').insert({
      user_id: vendorProfile.user_id,
      type: action === 'accept' ? 'quotation_accepted' : 'quotation_rejected',
      title: action === 'accept' ? 'Quotation accepted!' : 'Quotation rejected',
      body: action === 'accept' ? 'The client has accepted your quotation' : 'The client has rejected your quotation',
      resource_type: 'quotation',
      resource_id: id,
      action_url: `/vendor/quotations/${id}`,
    })
  }

  if (action === 'accept') {
    // Create booking from accepted quotation
    const { data: inquiry } = await supabase
      .from('inquiries')
      .select('event_id, event_date')
      .eq('id', quotation.inquiry_id)
      .single()

    if (inquiry) {
      await supabase.from('bookings').insert({
        inquiry_id: quotation.inquiry_id,
        quotation_id: id,
        customer_id: user.id,
        vendor_id: quotation.vendor_id,
        event_id: inquiry.event_id,
        agreed_amount: quotation.total_amount,
        event_date: inquiry.event_date,
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
      })

      // Update shortlist status
      await supabase
        .from('event_vendor_shortlists')
        .update({ status: 'booked' })
        .eq('event_id', inquiry.event_id)
        .eq('vendor_id', quotation.vendor_id)
    }
  }

  return NextResponse.json({ success: true, data: updated })
}
