import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { slugify } from '@/lib/utils'

const schema = z.object({
  business_name: z.string().min(2).max(100),
  tagline: z.string().max(150).optional(),
  description: z.string().min(20).max(2000),
  city: z.string().min(1),
  state: z.string().min(1),
  pincode: z.string().optional(),
  pricing_type: z.enum(['fixed', 'hourly', 'per_event', 'custom', 'package_only']),
  base_price: z.coerce.number().min(0).optional(),
  category_ids: z.array(z.string().uuid()).min(1),
  primary_category_id: z.string().uuid(),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify vendor role
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'vendor') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const d = parsed.data

  // Generate unique slug
  let slug = slugify(d.business_name)
  const { data: existing } = await supabase
    .from('vendor_profiles')
    .select('slug')
    .ilike('slug', `${slug}%`)

  if (existing && existing.length > 0) {
    slug = `${slug}-${existing.length + 1}`
  }

  // Check if vendor profile already exists (idempotent upsert)
  const { data: existingProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  let vendorId: string

  if (existingProfile) {
    // Update existing profile
    const { error } = await supabase
      .from('vendor_profiles')
      .update({
        business_name: d.business_name,
        tagline: d.tagline ?? null,
        description: d.description,
        city: d.city,
        state: d.state,
        pincode: d.pincode ?? null,
        pricing_type: d.pricing_type,
        base_price: d.base_price ?? null,
        is_active: true,
      })
      .eq('id', existingProfile.id)

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
    vendorId = existingProfile.id
  } else {
    const { data: vendorProfile, error } = await supabase
      .from('vendor_profiles')
      .insert({
        user_id: user.id,
        business_name: d.business_name,
        slug,
        tagline: d.tagline ?? null,
        description: d.description,
        city: d.city,
        state: d.state,
        pincode: d.pincode ?? null,
        pricing_type: d.pricing_type,
        base_price: d.base_price ?? null,
        is_active: true,
        is_accepting_inquiries: true,
      })
      .select('id')
      .single()

    if (error || !vendorProfile) {
      return NextResponse.json({ success: false, error: error?.message ?? 'Failed to create profile' }, { status: 500 })
    }
    vendorId = vendorProfile.id
  }

  // Upsert category mappings
  await supabase
    .from('vendor_category_mappings')
    .delete()
    .eq('vendor_id', vendorId)

  const categoryInserts = d.category_ids.map(cid => ({
    vendor_id: vendorId,
    category_id: cid,
    is_primary: cid === d.primary_category_id,
  }))

  const { error: catError } = await supabase
    .from('vendor_category_mappings')
    .insert(categoryInserts)

  if (catError) {
    return NextResponse.json({ success: false, error: catError.message }, { status: 500 })
  }

  // Mark onboarding complete
  await supabase
    .from('user_profiles')
    .update({ onboarding_completed: true, onboarding_step: 4 })
    .eq('id', user.id)

  return NextResponse.json({ success: true, data: { vendor_id: vendorId } }, { status: 201 })
}
