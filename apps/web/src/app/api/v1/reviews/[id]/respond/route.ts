import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const respondSchema = z.object({
  response: z.string().min(10, 'Response must be at least 10 characters').max(1000),
})

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })

  const { data: review } = await supabase
    .from('reviews')
    .select('id, vendor_id, vendor_response')
    .eq('id', id)
    .eq('vendor_id', vendorProfile.id)
    .single()

  if (!review) return NextResponse.json({ error: 'Review not found' }, { status: 404 })
  if (review.vendor_response) return NextResponse.json({ error: 'Already responded to this review' }, { status: 409 })

  const body = await request.json()
  const parsed = respondSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data, error } = await supabase
    .from('reviews')
    .update({
      vendor_response: parsed.data.response,
      vendor_responded_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('vendor_id', vendorProfile.id)
    .is('vendor_response', null)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}
