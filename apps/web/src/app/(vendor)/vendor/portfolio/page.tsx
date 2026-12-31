import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorPortfolioManager } from '@/components/vendor/vendor-portfolio-manager'

export const metadata = { title: 'Portfolio — Event Sphere Vendor' }

export default async function VendorPortfolioPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const { data: items } = await supabase
    .from('vendor_portfolio_items')
    .select('*')
    .eq('vendor_id', vendorProfile.id)
    .order('display_order')

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Portfolio</h1>
        <p className="text-sm text-muted-foreground mt-1">Showcase your best work to attract the right clients</p>
      </div>
      <VendorPortfolioManager items={(items ?? [])} />
    </div>
  )
}
