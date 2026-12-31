import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorAvailabilityCalendar } from '@/components/vendor/vendor-availability-calendar'

export const metadata = { title: 'Availability — Event Sphere Vendor' }

export default async function VendorAvailabilityPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  // Load next 3 months of availability
  const today = new Date()
  const from = today.toISOString().slice(0, 10)
  const to = new Date(today.getFullYear(), today.getMonth() + 3, 0).toISOString().slice(0, 10)

  const { data: availability } = await supabase
    .from('vendor_availability')
    .select('date, status, note')
    .eq('vendor_id', vendorProfile.id)
    .gte('date', from)
    .lte('date', to)
    .order('date')

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Availability</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Mark your calendar so clients know when you&apos;re free. Booked dates are set automatically.
        </p>
      </div>
      <VendorAvailabilityCalendar initialData={availability ?? []} />
    </div>
  )
}
