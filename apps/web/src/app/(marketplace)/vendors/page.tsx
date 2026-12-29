import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { VendorSearchPage } from '@/components/marketplace/vendor-search-page'

export const metadata: Metadata = { title: 'Browse Vendors' }

export default async function BrowseVendors({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const supabase = await createClient()
  const { data, error } = await supabase.from('vendor_categories').select('*').eq('is_active', true).order('display_order')
  if (error) return <main className="mx-auto max-w-6xl p-6">Vendor search is temporarily unavailable.</main>
  const filters = await searchParams
  const initialFilters = Object.fromEntries(Object.entries(filters).map(([key,value]) => [key,Array.isArray(value) ? value[0] : value]))
  return <main className="mx-auto max-w-6xl p-6"><VendorSearchPage categories={data ?? []} initialFilters={initialFilters} /></main>
}
