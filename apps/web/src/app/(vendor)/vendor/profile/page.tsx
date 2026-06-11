import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorProfileEditor } from '@/components/vendor/vendor-profile-editor'

export const metadata = { title: 'Edit Profile — EventNest Vendor' }

export default async function VendorProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: vendorProfile }, { data: categories }, { data: mappings }] = await Promise.all([
    supabase
      .from('vendor_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('vendor_categories')
      .select('id, name, slug, icon')
      .eq('is_active', true)
      .order('display_order'),
    supabase
      .from('vendor_category_mappings')
      .select('category_id, is_primary')
      .eq('vendor_id', (await supabase.from('vendor_profiles').select('id').eq('user_id', user.id).single()).data?.id ?? ''),
  ])

  if (!vendorProfile) redirect('/vendor/onboarding')

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Edit Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Keep your profile up to date to attract more customers
        </p>
      </div>
      <VendorProfileEditor
        vendorProfile={vendorProfile as any}
        categories={categories ?? []}
        currentMappings={mappings ?? []}
      />
    </div>
  )
}
