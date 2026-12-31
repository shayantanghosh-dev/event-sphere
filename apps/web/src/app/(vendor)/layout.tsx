import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorNav } from '@/components/vendor/vendor-nav'
import { VendorSidebar } from '@/components/vendor/vendor-sidebar'

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, full_name, avatar_url, is_suspended, is_active, deleted_at')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'vendor') redirect('/dashboard')
  if (!profile.is_active || profile.is_suspended || profile.deleted_at) redirect('/suspended')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id, business_name, slug, logo_url, is_active, is_verified')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <VendorNav user={profile} vendorProfile={vendorProfile} />
      <div className="flex flex-col md:flex-row flex-1">
        <VendorSidebar vendorProfile={vendorProfile} />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
