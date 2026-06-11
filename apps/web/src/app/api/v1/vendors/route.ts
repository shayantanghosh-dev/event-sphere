import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)

  const q = searchParams.get('q') ?? ''
  const category = searchParams.get('category') ?? ''
  const city = searchParams.get('city') ?? ''
  const minPrice = searchParams.get('min_price')
  const maxPrice = searchParams.get('max_price')
  const minRating = searchParams.get('min_rating')
  const date = searchParams.get('date')
  const verifiedOnly = searchParams.get('verified_only') === 'true'
  const sort = searchParams.get('sort') ?? 'rating'
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const offset = (page - 1) * limit

  let query = supabase
    .from('vendor_profiles')
    .select(`
      id, business_name, slug, tagline, logo_url, cover_image_url,
      city, state, avg_rating, total_reviews, base_price, max_price,
      pricing_type, is_verified, verification_badge, is_featured,
      vendor_category_mappings (
        vendor_categories (name, slug)
      )
    `, { count: 'exact' })
    .eq('is_active', true)
    .is('deleted_at', null)

  // Full-text search using generated fts column (added in migration 00002)
  if (q) {
    query = query.textSearch('fts', q.trim(), { type: 'websearch', config: 'english' })
  }

  // City filter
  if (city) {
    query = query.or(`city.ilike.%${city}%,service_areas.cs.{${city}}`)
  }

  // Category filter (via join)
  if (category) {
    const { data: categoryData } = await supabase
      .from('vendor_categories')
      .select('id')
      .eq('slug', category)
      .single()

    if (categoryData) {
      const { data: vendorIds } = await supabase
        .from('vendor_category_mappings')
        .select('vendor_id')
        .eq('category_id', categoryData.id)

      if (vendorIds && vendorIds.length > 0) {
        query = query.in('id', vendorIds.map((v) => v.vendor_id))
      } else {
        return NextResponse.json({
          success: true,
          data: [],
          meta: { page, limit, total: 0, total_pages: 0 },
        })
      }
    }
  }

  // Price filters
  if (minPrice) query = query.gte('base_price', parseFloat(minPrice))
  if (maxPrice) query = query.lte('base_price', parseFloat(maxPrice))

  // Rating filter
  if (minRating) query = query.gte('avg_rating', parseFloat(minRating))

  // Verified only
  if (verifiedOnly) query = query.eq('is_verified', true)

  // Availability check
  if (date) {
    const { data: unavailableVendors } = await supabase
      .from('vendor_availability')
      .select('vendor_id')
      .eq('date', date)
      .in('status', ['booked', 'blocked'])

    if (unavailableVendors && unavailableVendors.length > 0) {
      query = query.not('id', 'in', `(${unavailableVendors.map((v) => v.vendor_id).join(',')})`)
    }
  }

  // Sorting
  switch (sort) {
    case 'price_asc':
      query = query.order('base_price', { ascending: true, nullsFirst: false })
      break
    case 'price_desc':
      query = query.order('base_price', { ascending: false, nullsFirst: false })
      break
    case 'newest':
      query = query.order('created_at', { ascending: false })
      break
    case 'popular':
      query = query.order('total_bookings', { ascending: false })
      break
    default: // rating
      query = query.order('is_featured', { ascending: false })
        .order('avg_rating', { ascending: false })
  }

  query = query.range(offset, offset + limit - 1)

  const { data, error, count } = await query

  if (error) {
    console.error('[Vendor Search Error]', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }

  // Reshape category data
  const vendors = data?.map((v: any) => ({
    ...v,
    categories: v.vendor_category_mappings?.map((m: any) => m.vendor_categories).filter(Boolean) ?? [],
    vendor_category_mappings: undefined,
  })) ?? []

  const total = count ?? 0

  return NextResponse.json({
    success: true,
    data: vendors,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  })
}
