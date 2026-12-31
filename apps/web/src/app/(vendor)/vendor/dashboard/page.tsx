import { redirect } from 'next/navigation'
import Link from 'next/link'
import { MessageSquare, FileText, Star, TrendingUp, AlertCircle, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'

export const metadata = { title: 'Vendor Dashboard — EventNest' }

export default async function VendorDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id, business_name, avg_rating, total_reviews, total_bookings, is_active, is_accepting_inquiries, is_verified')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) {
    redirect('/vendor/onboarding')
  }

  // Parallel data fetch
  const [inquiriesRes, quotationsRes, reviewsRes] = await Promise.all([
    supabase
      .from('inquiries')
      .select('id, subject, status, created_at, events(name, type), customer_id')
      .eq('vendor_id', vendorProfile.id)
      .in('status', ['sent', 'viewed'])
      .order('created_at', { ascending: false })
      .limit(5),

    supabase
      .from('quotations')
      .select('id, quote_number, total_amount, status, created_at, inquiries(subject, events(name))')
      .eq('vendor_id', vendorProfile.id)
      .in('status', ['sent', 'viewed'])
      .order('created_at', { ascending: false })
      .limit(5),

    supabase
      .from('reviews')
      .select('id, rating, title, content, created_at, events(name)')
      .eq('vendor_id', vendorProfile.id)
      .order('created_at', { ascending: false })
      .limit(3),
  ])

  const pendingInquiries = inquiriesRes.data ?? []
  const pendingQuotations = quotationsRes.data ?? []
  const recentReviews = reviewsRes.data ?? []

  // Stats
  const { count: totalInquiries } = await supabase
    .from('inquiries')
    .select('*', { count: 'exact', head: true })
    .eq('vendor_id', vendorProfile.id)

  const { count: activeBookings } = await supabase
    .from('bookings')
    .select('*', { count: 'exact', head: true })
    .eq('vendor_id', vendorProfile.id)
    .in('status', ['confirmed', 'in_progress'])

  const stats = [
    { label: 'Pending inquiries', value: pendingInquiries.length, icon: MessageSquare, color: 'text-blue-600', href: '/vendor/inquiries' },
    { label: 'Pending quotes', value: pendingQuotations.length, icon: FileText, color: 'text-amber-600', href: '/vendor/quotations' },
    { label: 'Active bookings', value: activeBookings ?? 0, icon: TrendingUp, color: 'text-emerald-600', href: '/vendor/bookings' },
    { label: 'Avg rating', value: vendorProfile.avg_rating?.toFixed(1) ?? '—', icon: Star, color: 'text-purple-600', href: '/vendor/reviews' },
  ]

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome back, {vendorProfile.business_name}
          </p>
        </div>
        {!vendorProfile.is_verified && (
          <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertCircle className="h-4 w-4" />
            <span>Get verified to increase trust</span>
            <Link href="/vendor/settings" className="underline">Apply</Link>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <div className="bg-card border rounded-xl p-4 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Inquiries */}
        <div className="bg-card border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">Pending Inquiries</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/vendor/inquiries">View all</Link>
            </Button>
          </div>
          {pendingInquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No pending inquiries
            </div>
          ) : (
            <ul className="divide-y">
              {pendingInquiries.map((inq: any) => (
                <li key={inq.id}>
                  <Link
                    href={`/vendor/inquiries/${inq.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{inq.subject}</p>
                      <p className="text-xs text-muted-foreground">
                        {inq.events?.name} · {formatRelativeTime(inq.created_at)}
                      </p>
                    </div>
                    <Badge variant="warning" className="text-xs shrink-0">New</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pending Quotations */}
        <div className="bg-card border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">Pending Quotations</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/vendor/quotations">View all</Link>
            </Button>
          </div>
          {pendingQuotations.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No pending quotations
            </div>
          ) : (
            <ul className="divide-y">
              {pendingQuotations.map((q: any) => (
                <li key={q.id}>
                  <Link
                    href={`/vendor/quotations/${q.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {q.quote_number}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(q.inquiries as any)?.subject} · {formatCurrency(q.total_amount, 'INR', true)}
                      </p>
                    </div>
                    <Badge variant={q.status === 'viewed' ? 'info' : 'secondary'} className="text-xs shrink-0">
                      {q.status === 'viewed' ? 'Viewed' : 'Sent'}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent reviews */}
      {recentReviews.length > 0 && (
        <div className="bg-card border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">Recent Reviews</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/vendor/reviews">View all</Link>
            </Button>
          </div>
          <ul className="divide-y">
            {recentReviews.map((review: any) => (
              <li key={review.id} className="px-5 py-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-border'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">{formatRelativeTime(review.created_at)}</span>
                </div>
                {review.title && <p className="text-sm font-medium">{review.title}</p>}
                {review.content && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{review.content}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
