import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { VendorAdminActions } from '@/components/admin/vendor-admin-actions'
import { formatRelativeTime } from '@/lib/utils'

export const metadata = { title: 'Vendors — Admin' }

export default async function AdminVendorsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { status, page: pageStr } = await searchParams
  const value = Number(pageStr ?? '1')
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1
  const limit = 25
  const offset = (page - 1) * limit

  const supabase = await createClient()

  let query = supabase
    .from('vendor_profiles')
    .select(`
      id, business_name, slug, city, state, is_verified, is_active, is_featured,
      avg_rating, total_reviews, created_at,
      user_profiles!vendor_profiles_user_id_fkey (full_name)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (status === 'verified' || status === 'unverified') query = query.eq('is_verified', status === 'verified')

  const { data: vendors, count } = await query
  const totalPages = Math.ceil((count ?? 0) / limit)

  const STATUS_FILTERS = ['', 'unverified', 'verified']

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Vendors</h1>
          <p className="text-sm text-muted-foreground mt-1">{count ?? 0} total</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {STATUS_FILTERS.map(s => (
          <a
            key={s}
            href={s ? `/admin/vendors?status=${s}` : '/admin/vendors'}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              status === s || (!status && !s) ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
            }`}
          >
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
          </a>
        ))}
      </div>

      <div className="bg-card border rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Business</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Location</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Rating</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Joined</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {vendors?.map((v: any) => (
              <tr key={v.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium">{v.business_name}</p>
                  <p className="text-xs text-muted-foreground">{v.user_profiles?.full_name}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{[v.city, v.state].filter(Boolean).join(', ')}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <Badge
                      variant={v.is_verified ? 'success' : 'secondary'}
                      className="text-xs w-fit"
                    >
                      {v.is_verified ? 'verified' : 'unverified'}
                    </Badge>
                    {!v.is_active && <Badge variant="destructive" className="text-xs w-fit">Inactive</Badge>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {v.avg_rating ? <span>{v.avg_rating.toFixed(1)} ⭐ ({v.total_reviews})</span> : <span className="text-muted-foreground">—</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{formatRelativeTime(v.created_at)}</td>
                <td className="px-4 py-3">
                  <VendorAdminActions vendorId={v.id} currentStatus={v.is_verified ? 'verified' : 'unverified'} isActive={v.is_active} isFeatured={v.is_featured} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex gap-2 justify-center mt-6">
          {Array.from({ length: totalPages }).map((_, i) => (
            <a
              key={i}
              href={`/admin/vendors?${status ? `status=${status}&` : ''}page=${i + 1}`}
              className={`px-3 py-1.5 rounded text-sm ${page === i + 1 ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
            >
              {i + 1}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
