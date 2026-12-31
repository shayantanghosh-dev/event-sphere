import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { createQuotationSchema } from '@/lib/validations/vendor'
import { formatCurrency, formatRelativeTime } from '@/lib/utils'
import { QuotationStatusActions } from '@/components/vendor/quotation-status-actions'
import { ArrowLeft, Calendar, Clock } from 'lucide-react'

export const metadata = { title: 'Quotation — EventNest Vendor' }

const STATUS_COLORS: Record<string, NonNullable<BadgeProps['variant']>> = {
  draft: 'secondary',
  sent: 'default',
  viewed: 'default',
  accepted: 'success',
  rejected: 'destructive',
  cancelled: 'secondary',
  expired: 'secondary',
}

export default async function VendorQuotationPage({ params }: { params: Promise<{ id: string }> }) {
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

  const { data: quotation } = await supabase
    .from('quotations')
    .select(`
      *,
      inquiries (id, subject, events (id, name, type))
    `)
    .eq('id', id)
    .eq('vendor_id', vendorProfile.id)
    .single()

  if (!quotation) notFound()

  const inquiry = quotation.inquiries
  const event = inquiry?.events
  const parsedItems = createQuotationSchema.shape.line_items.safeParse(quotation.line_items)
  const lineItems = parsedItems.success ? parsedItems.data : []
  const isExpired = quotation.valid_until && new Date(quotation.valid_until) < new Date()

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <Link href={`/vendor/inquiries/${inquiry?.id}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" />Back to inquiry
        </Link>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Quotation v{quotation.version}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{inquiry?.subject} · {event?.name}</p>
          </div>
          <Badge variant={STATUS_COLORS[quotation.status] ?? 'secondary'} className="capitalize">
            {isExpired && quotation.status === 'sent' ? 'expired' : quotation.status}
          </Badge>
        </div>
      </div>

      <div className="flex gap-4 text-xs text-muted-foreground mb-6 flex-wrap">
        <div className="flex items-center gap-1"><Clock className="h-3 w-3" />Created {formatRelativeTime(quotation.created_at)}</div>
        {quotation.valid_until && (
          <div className="flex items-center gap-1"><Calendar className="h-3 w-3" />
            Expires {new Date(quotation.valid_until).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
          </div>
        )}
      </div>

      {/* Line items */}
      <div className="border rounded-xl overflow-hidden mb-4">
        <div className="bg-muted/50 px-4 py-2.5">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Line items</h2>
        </div>
        <div className="divide-y">
          {!parsedItems.success && <p className="p-4 text-sm text-muted-foreground">Line items are unavailable. Please review the saved quotation before sending.</p>}
          {lineItems.map((item, i) => (
            <div key={i} className="px-4 py-3 flex items-start justify-between gap-4">
              <div className="flex-1">
                <p className="text-sm font-medium">{item.description}</p>
                {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                <p className="text-xs text-muted-foreground mt-0.5">
                  {item.quantity} × {formatCurrency(item.unit_price, 'INR', true)}
                </p>
              </div>
              <span className="text-sm font-semibold shrink-0">{formatCurrency(item.total, 'INR', true)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="bg-muted/50 rounded-xl p-4 mb-4 space-y-2">
        <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(quotation.subtotal, 'INR', true)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-muted-foreground">Tax ({quotation.tax_rate}%)</span><span>{formatCurrency(quotation.tax_amount, 'INR', true)}</span></div>
        {quotation.discount_amount > 0 && (
          <div className="flex justify-between text-sm text-emerald-600"><span>Discount</span><span>-{formatCurrency(quotation.discount_amount, 'INR', true)}</span></div>
        )}
        <div className="flex justify-between font-bold text-base pt-2 border-t"><span>Total</span><span className="text-primary">{formatCurrency(quotation.total_amount, 'INR', true)}</span></div>
      </div>

      {quotation.notes && (
        <div className="border rounded-xl p-4 mb-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Notes</h2>
          <p className="text-sm whitespace-pre-wrap">{quotation.notes}</p>
        </div>
      )}

      {quotation.terms && (
        <div className="border rounded-xl p-4 mb-6">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Terms & conditions</h2>
          <p className="text-sm whitespace-pre-wrap">{quotation.terms}</p>
        </div>
      )}

      <QuotationStatusActions quotation={quotation} />
    </div>
  )
}
