import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const statusUpdateSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'cancelled']),
  decline_reason: z.string().max(500).optional(),
})

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('inquiries')
    .select(`
      *,
      vendor_profiles (id, business_name, slug, logo_url, avg_rating, verification_badge, city, state),
      events (id, name, type, event_date, city, guest_count, budget_total),
      quotations (id, status, total_amount, created_at, valid_until)
    `)
    .eq('id', id)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Access check: must be the customer or the vendor
  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  const isCustomer = data.customer_id === user.id
  const isVendor = vendorProfile && data.vendor_id === vendorProfile.id

  if (!isCustomer && !isVendor) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({ success: true, data })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = statusUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { status, decline_reason } = parsed.data

  // Fetch inquiry to check ownership
  const { data: inquiry } = await supabase
    .from('inquiries')
    .select('id, customer_id, vendor_id, status')
    .eq('id', id)
    .single()

  if (!inquiry) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id, user_id')
    .eq('user_id', user.id)
    .maybeSingle()

  const isVendor = vendorProfile && inquiry.vendor_id === vendorProfile.id
  const isCustomer = inquiry.customer_id === user.id

  // Vendors can accept/decline; customers can cancel
  if (status === 'cancelled' && !isCustomer) {
    return NextResponse.json({ error: 'Only the customer can cancel' }, { status: 403 })
  }
  if ((status === 'accepted' || status === 'rejected') && !isVendor) {
    return NextResponse.json({ error: 'Only the vendor can accept or decline' }, { status: 403 })
  }

  if (!['sent', 'viewed'].includes(inquiry.status)) {
    return NextResponse.json({ error: `Cannot update inquiry in status: ${inquiry.status}` }, { status: 400 })
  }

  const updateData: import('@/types/database').Database['public']['Tables']['inquiries']['Update'] = { status }
  if (decline_reason) updateData.decline_reason = decline_reason
  if (status === 'accepted') updateData.responded_at = new Date().toISOString()

  const { data: updated, error } = await supabase
    .from('inquiries')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // Notify the other party
  const notifyUserId = isVendor ? inquiry.customer_id : vendorProfile?.user_id
  if (notifyUserId) {
    const notifMap = {
      accepted: { title: 'Inquiry accepted', body: 'The vendor has accepted your inquiry', type: 'inquiry_accepted' },
      rejected: { title: 'Inquiry declined', body: 'The vendor has declined your inquiry', type: 'inquiry_declined' },
      cancelled: { title: 'Inquiry cancelled', body: 'The customer has cancelled the inquiry', type: 'inquiry_cancelled' },
    }
    const notif = notifMap[status]
    await supabase.from('notifications').insert({
      user_id: notifyUserId,
      type: notif.type,
      title: notif.title,
      body: notif.body,
      resource_type: 'inquiry',
      resource_id: id,
      action_url: isVendor ? `/events` : `/vendor/inquiries/${id}`,
    })
  }

  return NextResponse.json({ success: true, data: updated })
}
