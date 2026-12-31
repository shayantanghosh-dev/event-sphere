import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { ReviewModerationActions } from '@/components/admin/review-moderation-actions'
import { Star } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'

export const metadata = { title: 'Reviews — Admin' }

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('reviews')
    .select(`
      id, rating, title, content, is_published, is_flagged, created_at,
      reviewer:user_profiles!reviews_customer_id_fkey (full_name),
      vendor_profiles (business_name)
    `)
    .order('created_at', { ascending: false })
    .limit(50)

  if (status === 'published') query = query.eq('is_published', true).eq('is_flagged', false)
  else if (status === 'flagged') query = query.eq('is_flagged', true)
  else if (status === 'hidden') query = query.eq('is_published', false).eq('is_flagged', false)

  const { data } = await query
  const reviews = data?.map(r => ({ ...r, status: r.is_flagged ? 'flagged' : r.is_published ? 'published' : 'hidden' }))

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Reviews</h1>
        <p className="text-sm text-muted-foreground mt-1">Moderate customer reviews</p>
      </div>

      <div className="flex gap-2 mb-6">
        {[['', 'All'], ['published', 'Published'], ['flagged', 'Flagged'], ['hidden', 'Hidden']].map(([val, label]) => (
          <a
            key={val}
            href={val ? `/admin/reviews?status=${val}` : '/admin/reviews'}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              status === val || (!status && !val) ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
            }`}
          >
            {label}
          </a>
        ))}
      </div>

      <div className="space-y-3">
        {reviews?.map((r: any) => (
          <div key={r.id} className="bg-card border rounded-xl p-4">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="font-medium text-sm">{r.reviewer?.full_name}</p>
                  <span className="text-muted-foreground text-xs">→</span>
                  <p className="text-sm text-muted-foreground">{r.vendor_profiles?.business_name}</p>
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className={`h-3 w-3 ${i <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                    ))}
                  </div>
                  <Badge
                    variant={r.status === 'published' ? 'success' : r.status === 'flagged' ? 'destructive' : 'secondary'}
                    className="text-xs"
                  >
                    {r.status}
                  </Badge>
                </div>
                {r.title && <p className="font-semibold text-sm">{r.title}</p>}
                <p className="text-sm text-muted-foreground line-clamp-3">{r.content}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="text-xs text-muted-foreground">{formatRelativeTime(r.created_at)}</span>
                <ReviewModerationActions reviewId={r.id} currentStatus={r.status} />
              </div>
            </div>
          </div>
        ))}
        {!reviews?.length && (
          <div className="text-center py-16 text-muted-foreground">No reviews to moderate</div>
        )}
      </div>
    </div>
  )
}
