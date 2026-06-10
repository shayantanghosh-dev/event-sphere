import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorSearchPage } from '@/components/marketplace/vendor-search-page'

interface Props {
  params: Promise<{ eventId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export const metadata: Metadata = { title: 'Find Vendors' }

export default async function EventVendorsPage({ params, searchParams }: Props) {
  const { eventId } = await params
  const filters = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: event } = await supabase
    .from('events')
    .select('id, name, city, event_date, guest_count, budget_total, type')
    .eq('id', eventId)
    .eq('customer_id', user!.id)
    .single()

  if (!event) notFound()

  const { data: categories } = await supabase
    .from('vendor_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order')

  return (
    <VendorSearchPage
      event={event}
      categories={categories ?? []}
      initialFilters={filters}
    />
  )
}
