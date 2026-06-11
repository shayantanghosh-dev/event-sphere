import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { vendorProfileSchema } from '@/lib/validations/vendor'
import { z } from 'zod'

const updateSchema = vendorProfileSchema.partial().extend({
  service_areas: z.array(z.string()).optional(),
  languages_spoken: z.array(z.string()).optional(),
  category_ids: z.array(z.string().uuid()).optional(),
  primary_category_id: z.string().uuid().optional(),
})

export async function GET(_request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('vendor_profiles')
    .select(`*, vendor_category_mappings(category_id, is_primary, vendor_categories(id, name, slug, icon))`)
    .eq('user_id', user.id)
    .single()

  if (error || !data) {
    return NextResponse.json({ success: false, error: { code: 'NOT_FOUND' } }, { status: 404 })
  }

  return NextResponse.json({ success: true, data })
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) {
    return NextResponse.json({ error: 'Vendor profile not found' }, { status: 404 })
  }

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { category_ids, primary_category_id, service_areas, languages_spoken, ...profileData } = parsed.data

  // Explicit allowlist — only updatable fields
  const allowedUpdates: Record<string, unknown> = {}
  const allowed = ['business_name','tagline','description','website_url','instagram_url','facebook_url','youtube_url','city','state','pincode','address','pricing_type','base_price','max_price','years_in_business','team_size','is_accepting_inquiries','meta_title','meta_description']

  for (const key of allowed) {
    if (key in profileData) {
      allowedUpdates[key] = (profileData as any)[key]
    }
  }

  if (service_areas !== undefined) allowedUpdates['service_areas'] = service_areas
  if (languages_spoken !== undefined) allowedUpdates['languages_spoken'] = languages_spoken

  const { data: updated, error } = await supabase
    .from('vendor_profiles')
    .update(allowedUpdates)
    .eq('id', vendorProfile.id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  // Update category mappings if provided
  if (category_ids && category_ids.length > 0) {
    await supabase.from('vendor_category_mappings').delete().eq('vendor_id', vendorProfile.id)
    await supabase.from('vendor_category_mappings').insert(
      category_ids.map(cid => ({
        vendor_id: vendorProfile.id,
        category_id: cid,
        is_primary: cid === primary_category_id,
      }))
    )
  }

  return NextResponse.json({ success: true, data: updated })
}
