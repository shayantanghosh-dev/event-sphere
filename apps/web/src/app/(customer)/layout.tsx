import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CustomerNav } from '@/components/customer/customer-nav'
import { CustomerSidebar } from '@/components/customer/customer-sidebar'

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile || !profile.is_active || profile.is_suspended || profile.deleted_at) redirect('/suspended')
  if (profile.role === 'vendor') redirect('/vendor/dashboard')
  if (profile.role === 'admin') redirect('/admin')

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <CustomerNav profile={profile} />
      <div className="flex flex-col lg:flex-row flex-1">
        <CustomerSidebar />
        <main className="flex-1 min-w-0 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
