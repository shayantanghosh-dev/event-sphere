import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { reviewSchema } from '@/lib/validations/vendor'
import { z } from 'zod'

const createReviewSchema = reviewSchema.extend({
  booking_id: z.string().uuid(),
  vendor_id: z.string().uuid(),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = createReviewSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { booking_id, vendor_id, ...reviewData } = parsed.data

  // Verify booking belongs to customer and is completed
  const { data: booking } = await supabase
    .from('bookings')
    .select('id, customer_id, vendor_id, event_id, status')
    .eq('id', booking_id)
    .eq('customer_id', user.id)
    .single()

  if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
  if (booking.vendor_id !== vendor_id) return NextResponse.json({ error: 'Vendor mismatch' }, { status: 400 })
  if (booking.status !== 'completed') {
    return NextResponse.json({ error: 'Can only review completed bookings' }, { status: 400 })
  }

  // Check for duplicate
  const { data: existing } = await supabase
    .from('reviews')
    .select('id')
    .eq('booking_id', booking_id)
    .eq('customer_id', user.id)
    .single()

  if (existing) return NextResponse.json({ error: 'You have already reviewed this booking' }, { status: 409 })

  const { data: review, error } = await supabase
    .from('reviews')
    .insert({
      vendor_id,
      customer_id: user.id,
      booking_id,
      event_id: booking.event_id,
      ...reviewData,
      is_published: true,
    })
    .select()
    .single()

  if (error?.code === '23505') return NextResponse.json({ error: 'You have already reviewed this booking' }, { status: 409 })
  if (error || !review) return NextResponse.json({ success: false, error: 'Unable to save review' }, { status: 500 })

  // Get vendor user_id to notify
  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('user_id')
    .eq('id', vendor_id)
    .single()

  if (vendorProfile) {
    await supabase.from('notifications').insert({
      user_id: vendorProfile.user_id,
      type: 'new_review',
      title: 'New review received',
      body: `You have a new ${reviewData.rating}-star review`,
      resource_type: 'review',
      resource_id: review.id,
      action_url: `/vendor/reviews`,
    })
  }

  return NextResponse.json({ success: true, data: review }, { status: 201 })
}
