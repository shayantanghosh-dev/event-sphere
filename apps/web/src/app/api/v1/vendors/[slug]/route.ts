import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: vendor, error } = await supabase
    .from('vendor_profiles')
    .select(`
      *,
      vendor_category_mappings (
        is_primary,
        vendor_categories (id, name, slug, icon)
      ),
      vendor_services (
        id, name, description, pricing_type, base_price, unit,
        min_guests, max_guests, inclusions, exclusions, is_active, display_order
      ),
      vendor_packages (
        id, name, description, price, currency, event_types,
        min_guests, max_guests, inclusions, exclusions, is_popular, display_order
      ),
      vendor_portfolio_items (
        id, title, media_url, media_type, thumbnail_url, event_type, is_featured, display_order
      )
    `)
    .eq('slug', slug)
    .eq('is_active', true)
    .is('deleted_at', null)
    .single()

  if (error || !vendor) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Vendor not found' } },
      { status: 404 }
    )
  }

  // Reshape
  const response = {
    ...vendor,
    categories: vendor.vendor_category_mappings
      ?.map((m: any) => ({ ...m.vendor_categories, is_primary: m.is_primary }))
      .filter(Boolean),
    services: vendor.vendor_services?.filter((s: any) => s.is_active)
      .sort((a: any, b: any) => a.display_order - b.display_order),
    packages: vendor.vendor_packages?.filter((p: any) => p.is_active)
      .sort((a: any, b: any) => a.display_order - b.display_order),
    portfolio: vendor.vendor_portfolio_items
      ?.sort((a: any, b: any) => a.display_order - b.display_order),
    vendor_category_mappings: undefined,
    vendor_services: undefined,
    vendor_packages: undefined,
    vendor_portfolio_items: undefined,
  }

  return NextResponse.json({ success: true, data: response })
}
