import { createClient } from '@/lib/supabase/server'
import { Users, Store, Calendar, Star, AlertCircle, TrendingUp } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

export const metadata = { title: 'Admin Dashboard — EventNest' }

async function getStats(supabase: Awaited<ReturnType<typeof createClient>>) {
  const [
    { count: totalUsers },
    { count: totalVendors },
    { count: pendingVerification },
    { count: totalEvents },
    { count: totalBookings },
    { count: pendingReviews },
    { count: totalReviews },
  ] = await Promise.all([
    supabase.from('user_profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
    supabase.from('vendor_profiles').select('*', { count: 'exact', head: true }),
    supabase.from('vendor_profiles').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
    supabase.from('events').select('*', { count: 'exact', head: true }).is('deleted_at', null),
    supabase.from('bookings').select('*', { count: 'exact', head: true }),
    supabase.from('vendor_reviews').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('vendor_reviews').select('*', { count: 'exact', head: true }).eq('status', 'published'),
  ])
  return { totalUsers, totalVendors, pendingVerification, totalEvents, totalBookings, pendingReviews, totalReviews }
}

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  const stats = await getStats(supabase)

  const { data: recentVendors } = await supabase
    .from('vendor_profiles')
    .select('id, business_name, city, verification_status, created_at, is_active')
    .order('created_at', { ascending: false })
    .limit(5)

  const { data: recentUsers } = await supabase
    .from('user_profiles')
    .select('id, full_name, email, role, created_at')
    .order('created_at', { ascending: false })
    .limit(5)

  const statCards = [
    { label: 'Customers', value: stats.totalUsers ?? 0, icon: Users, color: 'text-blue-500' },
    { label: 'Vendors', value: stats.totalVendors ?? 0, icon: Store, color: 'text-violet-500' },
    { label: 'Events', value: stats.totalEvents ?? 0, icon: Calendar, color: 'text-emerald-500' },
    { label: 'Bookings', value: stats.totalBookings ?? 0, icon: TrendingUp, color: 'text-amber-500' },
    { label: 'Reviews', value: stats.totalReviews ?? 0, icon: Star, color: 'text-orange-500' },
    { label: 'Pending verification', value: stats.pendingVerification ?? 0, icon: AlertCircle, color: 'text-red-500' },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Platform overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {statCards.map(card => (
          <div key={card.label} className="bg-card border rounded-xl p-4">
            <div className={`mb-2 ${card.color}`}><card.icon className="h-5 w-5" /></div>
            <p className="text-2xl font-bold">{card.value.toLocaleString('en-IN')}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent vendors */}
        <div className="bg-card border rounded-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold text-sm">Recent vendors</h2>
            <a href="/admin/vendors" className="text-xs text-primary hover:underline">View all</a>
          </div>
          <div className="divide-y">
            {recentVendors?.map((v) => (
              <div key={v.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium">{v.business_name}</p>
                  <p className="text-xs text-muted-foreground">{v.city}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  v.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  v.verification_status === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {v.verification_status ?? 'unverified'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent users */}
        <div className="bg-card border rounded-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold text-sm">Recent registrations</h2>
            <a href="/admin/users" className="text-xs text-primary hover:underline">View all</a>
          </div>
          <div className="divide-y">
            {recentUsers?.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium">{u.full_name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <span className="text-xs capitalize text-muted-foreground">{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
