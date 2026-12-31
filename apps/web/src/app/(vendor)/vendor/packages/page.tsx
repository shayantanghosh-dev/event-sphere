import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorPackagesManager } from '@/components/vendor/vendor-packages-manager'

export const metadata = { title: 'Packages — Event Sphere Vendor' }

export default async function VendorPackagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const { data: packages } = await supabase
    .from('vendor_packages')
    .select('*')
    .eq('vendor_id', vendorProfile.id)
    .order('display_order')

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Packages</h1>
        <p className="text-sm text-muted-foreground mt-1">Bundle your services into packages to simplify booking decisions</p>
      </div>
      <VendorPackagesManager packages={packages ?? []} />
    </div>
  )
}
