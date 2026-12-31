import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'
import { InquiryActions } from '@/components/vendor/inquiry-actions'
import { ArrowLeft, Calendar, Users, IndianRupee, MapPin, MessageSquare } from 'lucide-react'

export const metadata = { title: 'Inquiry Detail — EventNest Vendor' }

const STATUS_COLORS: Record<string, NonNullable<BadgeProps['variant']>> = {
  sent: 'warning', viewed: 'info', responded: 'default', negotiating: 'info',
  accepted: 'success', rejected: 'destructive', cancelled: 'secondary', expired: 'secondary',
}

export default async function VendorInquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const { data: inquiry } = await supabase
    .from('inquiries')
    .select(`
      *,
      events (id, name, type, event_date, city, state, guest_count, budget_total),
      customer:user_profiles!inquiries_customer_id_fkey (id, full_name, avatar_url, phone),
      quotations (id, status, total_amount, created_at, valid_until, version)
    `)
    .eq('id', id)
    .eq('vendor_id', vendorProfile.id)
    .single()

  if (!inquiry) notFound()

  const event = inquiry.events
  const customer = inquiry.customer
  const quotations = inquiry.quotations ?? []
  

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <Link href="/vendor/inquiries" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" />Back to inquiries
        </Link>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">{inquiry.subject}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{formatRelativeTime(inquiry.created_at)}</p>
          </div>
          <Badge variant={STATUS_COLORS[inquiry.status] ?? 'secondary'} className="capitalize">
            {inquiry.status}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 mb-6">
        {/* Customer info */}
        <div className="bg-card border rounded-xl p-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Client</h2>
          <div className="flex items-center gap-3">
            {customer?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={customer.avatar_url} alt={customer.full_name} className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                {customer?.full_name?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-medium text-sm">{customer?.full_name}</p>
              {customer?.phone && <p className="text-xs text-muted-foreground">{customer.phone}</p>}
            </div>
          </div>
        </div>

        {/* Event info */}
        <div className="bg-card border rounded-xl p-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Event</h2>
          <p className="font-medium text-sm">{event?.name}</p>
          <div className="mt-2 space-y-1 text-xs text-muted-foreground">
            {event?.event_date && (
              <div className="flex items-center gap-1.5"><Calendar className="h-3 w-3" />{new Date(event.event_date).toLocaleDateString('en-IN', { dateStyle: 'long' })}</div>
            )}
            {(event?.city || event?.state) && (
              <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3" />{[event.city, event.state].filter(Boolean).join(', ')}</div>
            )}
            {event?.guest_count && (
              <div className="flex items-center gap-1.5"><Users className="h-3 w-3" />{event.guest_count} guests</div>
            )}
          </div>
        </div>
      </div>

      {/* Budget range */}
      {(inquiry.budget_range_min || inquiry.budget_range_max) && (
        <div className="bg-card border rounded-xl p-4 mb-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Budget range</h2>
          <p className="text-lg font-bold text-primary">
            {inquiry.budget_range_min ? formatCurrency(inquiry.budget_range_min, 'INR', true) : '—'}
            {' '}–{' '}
            {inquiry.budget_range_max ? formatCurrency(inquiry.budget_range_max, 'INR', true) : '∞'}
          </p>
        </div>
      )}

      {/* Message */}
      <div className="bg-card border rounded-xl p-4 mb-4">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Message</h2>
        <p className="text-sm whitespace-pre-wrap">{inquiry.message}</p>
      </div>

      {/* Requirements */}
      {inquiry.requirements && (
        <div className="bg-card border rounded-xl p-4 mb-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Special requirements</h2>
          <p className="text-sm whitespace-pre-wrap">{inquiry.requirements}</p>
        </div>
      )}

      {/* Quotes */}
      {quotations.length > 0 && (
        <div className="bg-card border rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Quotations</h2>
            <Link href={`/vendor/quotations/new?inquiry_id=${inquiry.id}`}>
              <Button size="sm" variant="outline">+ New quote</Button>
            </Link>
          </div>
          <div className="space-y-2">
            {quotations.map((q) => (
              <Link key={q.id} href={`/vendor/quotations/${q.id}`}>
                <div className="flex items-center justify-between py-2 border-b last:border-0 hover:text-primary transition-colors">
                  <div className="text-sm">
                    <span className="font-medium">Quote v{q.version}</span>
                    <span className="text-muted-foreground ml-2">{formatRelativeTime(q.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">{formatCurrency(q.total_amount, 'INR', true)}</span>
                    <Badge variant="secondary" className="text-xs capitalize">{q.status}</Badge>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <InquiryActions inquiry={inquiry} vendorProfileId={vendorProfile.id} />
    </div>
  )
}
