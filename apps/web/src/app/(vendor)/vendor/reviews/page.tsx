import type { Database } from '@/types/database'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { ReviewResponseForm } from '@/components/vendor/review-response-form'
import { Star } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'

export const metadata = { title: 'Reviews — EventNest Vendor' }

export default async function VendorReviewsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id, avg_rating, total_reviews')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const { data: reviews } = await supabase
    .from('reviews')
    .select(`
      *,
      reviewer:user_profiles!reviews_customer_id_fkey (full_name, avatar_url)
    `)
    .eq('vendor_id', vendorProfile.id)
    .eq('is_published', true)
    .eq('is_flagged', false)
    .order('created_at', { ascending: false })

  const pending = reviews?.filter(r => !r.vendor_response) ?? []
  const responded = reviews?.filter(r => r.vendor_response) ?? []

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Reviews</h1>
        <div className="flex items-center gap-3 mt-2">
          <div className="flex items-center gap-1">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <span className="font-bold text-lg">{vendorProfile.avg_rating?.toFixed(1) ?? '—'}</span>
          </div>
          <span className="text-sm text-muted-foreground">{vendorProfile.total_reviews ?? 0} reviews</span>
        </div>
      </div>

      {reviews?.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Star className="h-10 w-10 mx-auto mb-3 text-muted-foreground/30" />
          <p>No reviews yet. Reviews appear after clients complete their bookings.</p>
        </div>
      )}

      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">Awaiting response ({pending.length})</h2>
          <div className="space-y-4">
            {pending.map((review) => (
              <ReviewCard key={review.id} review={review} showResponseForm />
            ))}
          </div>
        </section>
      )}

      {responded.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-4">All reviews</h2>
          <div className="space-y-4">
            {responded.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={`h-3.5 w-3.5 ${i <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
      ))}
    </div>
  )
}

function ReviewCard({ review, showResponseForm = false }: { review: Database['public']['Tables']['reviews']['Row'] & { reviewer: { full_name: string; avatar_url: string | null } | null }; showResponseForm?: boolean }) {
  return (
    <div className="bg-card border rounded-xl p-5">
      <div className="flex items-start gap-3 mb-3">
        {review.reviewer?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={review.reviewer.avatar_url} alt={review.reviewer.full_name} className="h-9 w-9 rounded-full object-cover shrink-0" />
        ) : (
          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
            {review.reviewer?.full_name?.[0]?.toUpperCase() ?? '?'}
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="font-medium text-sm">{review.reviewer?.full_name}</p>
            <span className="text-xs text-muted-foreground">{formatRelativeTime(review.created_at)}</span>
          </div>
          <StarRow rating={review.rating} />
        </div>
      </div>

      {review.title && <p className="font-semibold text-sm mb-1">{review.title}</p>}
      <p className="text-sm text-muted-foreground">{review.content}</p>

      {/* Sub-ratings */}
      {(review.rating_quality || review.rating_communication || review.rating_value || review.rating_punctuality) && (
        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t text-xs text-muted-foreground">
          {review.rating_quality && <div>Quality: {review.rating_quality}/5</div>}
          {review.rating_communication && <div>Communication: {review.rating_communication}/5</div>}
          {review.rating_value && <div>Value: {review.rating_value}/5</div>}
          {review.rating_punctuality && <div>Punctuality: {review.rating_punctuality}/5</div>}
        </div>
      )}

      {/* Vendor response */}
      {review.vendor_response && (
        <div className="mt-3 pt-3 border-t bg-muted/50 rounded-lg p-3 text-sm">
          <p className="font-semibold text-xs text-muted-foreground mb-1">Your response</p>
          <p>{review.vendor_response}</p>
        </div>
      )}

      {showResponseForm && <ReviewResponseForm reviewId={review.id} />}
    </div>
  )
}
