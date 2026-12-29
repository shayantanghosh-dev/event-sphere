import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { createInquirySchema } from '@/lib/validations/event'
import { sendEmail, emailTemplates } from '@/lib/email/resend'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const { searchParams } = new URL(request.url)
  const eventId = searchParams.get('event_id')
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const offset = (page - 1) * limit

  let query = supabase
    .from('inquiries')
    .select(`
      *,
      vendor_profiles (id, business_name, slug, logo_url, avg_rating, verification_badge),
      events (id, name, type, event_date, city)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (profile?.role === 'customer') {
    query = query.eq('customer_id', user.id)
  } else if (profile?.role === 'vendor') {
    const { data: vendorProfile } = await supabase
      .from('vendor_profiles')
      .select('id')
      .eq('user_id', user.id)
      .single()
    if (vendorProfile) {
      query = query.eq('vendor_id', vendorProfile.id)
    }
  }

  if (eventId) query = query.eq('event_id', eventId)
  if (status) {
    const validated = z.enum(['sent', 'viewed', 'responded', 'negotiating', 'accepted', 'rejected', 'cancelled', 'expired']).safeParse(status)
    if (!validated.success) return NextResponse.json({ error: 'Invalid inquiry status' }, { status: 400 })
    query = query.eq('status', validated.data)
  }

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    data,
    meta: { page, limit, total: count ?? 0, total_pages: Math.ceil((count ?? 0) / limit) },
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = createInquirySchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const data = parsed.data

  // Verify event belongs to customer
  const { data: event } = await supabase
    .from('events')
    .select('id, name, type')
    .eq('id', data.event_id)
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .single()

  if (!event) {
    return NextResponse.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'Event not found or not yours' } },
      { status: 403 }
    )
  }

  // Verify vendor exists and is accepting inquiries
  const { data: vendor } = await supabase
    .from('vendor_profiles')
    .select('id, is_accepting_inquiries, user_id')
    .eq('id', data.vendor_id)
    .eq('is_active', true)
    .single()

  if (!vendor || !vendor.is_accepting_inquiries) {
    return NextResponse.json(
      { success: false, error: { code: 'VENDOR_NOT_ACCEPTING', message: 'Vendor is not accepting inquiries' } },
      { status: 400 }
    )
  }

  // Create inquiry
  const { data: inquiry, error: inquiryError } = await supabase
    .from('inquiries')
    .insert({
      event_id: data.event_id,
      customer_id: user.id,
      vendor_id: data.vendor_id,
      category_id: data.category_id,
      subject: data.subject,
      message: data.message,
      event_date: data.event_date,
      event_location: data.event_location,
      guest_count: data.guest_count,
      budget_range_min: data.budget_range_min,
      budget_range_max: data.budget_range_max,
      requirements: data.requirements,
    })
    .select()
    .single()

  if (inquiryError) {
    return NextResponse.json({ success: false, error: inquiryError.message }, { status: 500 })
  }

  // Create conversation thread
  const { data: conversation } = await supabase
    .from('conversations')
    .insert({
      inquiry_id: inquiry.id,
      customer_id: user.id,
      vendor_id: vendor.user_id,
    })
    .select()
    .single()

  // Send opening message
  if (conversation) {
    await supabase.from('messages').insert({
      conversation_id: conversation.id,
      sender_id: user.id,
      type: 'text',
      content: data.message,
    })

    // Update shortlist status
    await supabase
      .from('event_vendor_shortlists')
      .upsert({
        event_id: data.event_id,
        vendor_id: data.vendor_id,
        status: 'inquired',
      })

    // Create notification for vendor
    await supabase.from('notifications').insert({
      user_id: vendor.user_id,
      type: 'new_inquiry',
      title: 'New inquiry received',
      body: `${data.subject} — for ${event.name}`,
      resource_type: 'inquiry',
      resource_id: inquiry.id,
      action_url: `/vendor/inquiries/${inquiry.id}`,
    })

    // Send email to vendor
    const { data: vendorUserProfile } = await supabase
      .from('user_profiles')
      .select('full_name')
      .eq('id', vendor.user_id)
      .single()

    const { data: customerProfile } = await supabase
      .from('user_profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    if (vendorUserProfile && customerProfile) {
      const emailData = emailTemplates.newInquiry(
        vendorUserProfile.full_name,
        customerProfile.full_name,
        event.type,
        `${process.env.NEXT_PUBLIC_APP_URL}/vendor/inquiries/${inquiry.id}`
      )
      const { data: vendorAuthUser } = await supabase.auth.admin.getUserById(vendor.user_id)
      if (vendorAuthUser.user?.email) {
        await sendEmail({ to: vendorAuthUser.user.email, ...emailData })
      }
    }
  }

  return NextResponse.json({ success: true, data: { inquiry, conversation } }, { status: 201 })
}
