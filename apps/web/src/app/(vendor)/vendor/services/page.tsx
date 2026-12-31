import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorServicesManager } from '@/components/vendor/vendor-services-manager'

export const metadata = { title: 'Services — Event Sphere Vendor' }

export default async function VendorServicesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const [{ data: services }, { data: categories }] = await Promise.all([
    supabase
      .from('vendor_services')
      .select('*')
      .eq('vendor_id', vendorProfile.id)
      .order('display_order'),
    supabase
      .from('vendor_categories')
      .select('id, name')
      .eq('is_active', true)
      .order('display_order'),
  ])

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Services</h1>
        <p className="text-sm text-muted-foreground mt-1">Define what you offer and how you price it</p>
      </div>
      <VendorServicesManager
        vendorId={vendorProfile.id}
        services={services ?? []}
        categories={categories ?? []}
      />
    </div>
  )
}
