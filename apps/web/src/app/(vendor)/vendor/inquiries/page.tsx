import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { formatRelativeTime, formatCurrency } from '@/lib/utils'

export const metadata = { title: 'Inquiries — EventNest Vendor' }

const STATUS_COLORS: Record<string, NonNullable<BadgeProps['variant']>> = {
  sent: 'warning', viewed: 'info', responded: 'default', negotiating: 'info',
  accepted: 'success', rejected: 'destructive', cancelled: 'secondary', expired: 'secondary',
}

export default async function VendorInquiriesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const { data: inquiries } = await supabase
    .from('inquiries')
    .select(`
      id, subject, status, created_at, event_date, guest_count,
      budget_range_min, budget_range_max,
      events (id, name, type, city),
      customer:user_profiles!inquiries_customer_id_fkey (id, full_name, avatar_url)
    `)
    .eq('vendor_id', vendorProfile.id)
    .order('created_at', { ascending: false })

  const pending = inquiries?.filter((i) => i.status === 'sent') ?? []
  const others = inquiries?.filter((i) => i.status !== 'sent') ?? []

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Inquiries</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {pending.length} new · {inquiries?.length ?? 0} total
        </p>
      </div>

      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            New ({pending.length})
          </h2>
          <div className="space-y-3">
            {pending.map((inq) => (
              <InquiryRow key={inq.id} inquiry={inq} />
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            All inquiries
          </h2>
          <div className="space-y-3">
            {others.map((inq) => (
              <InquiryRow key={inq.id} inquiry={inq} />
            ))}
          </div>
        </section>
      )}

      {!inquiries?.length && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg font-medium">No inquiries yet</p>
          <p className="text-sm mt-2">When customers reach out, their inquiries will appear here</p>
        </div>
      )}
    </div>
  )
}

function InquiryRow({ inquiry }: { inquiry: { id: string; subject: string; status: string; created_at: string; event_date: string | null; guest_count: number | null; budget_range_min: number | null; budget_range_max: number | null; events: { name: string; city: string | null } | null; customer: { full_name: string } | null } }) {
  return (
    <Link href={`/vendor/inquiries/${inquiry.id}`}>
      <div className="bg-card border rounded-xl p-4 hover:shadow-sm transition-shadow flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-medium text-sm truncate">{inquiry.subject}</h3>
            <Badge variant={STATUS_COLORS[inquiry.status] ?? 'secondary'} className="text-xs">
              {inquiry.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {inquiry.events?.name} · {inquiry.customer?.full_name}
            {inquiry.events?.city && ` · ${inquiry.events.city}`}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
            {inquiry.event_date && (
              <span>Event: {new Date(inquiry.event_date).toLocaleDateString('en-IN')}</span>
            )}
            {inquiry.guest_count && <span>{inquiry.guest_count} guests</span>}
            {inquiry.budget_range_min && inquiry.budget_range_max && (
              <span>
                Budget: {formatCurrency(inquiry.budget_range_min, 'INR', true)} –{' '}
                {formatCurrency(inquiry.budget_range_max, 'INR', true)}
              </span>
            )}
          </div>
        </div>
        <span className="text-xs text-muted-foreground shrink-0">
          {formatRelativeTime(inquiry.created_at)}
        </span>
      </div>
    </Link>
  )
}
