import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { VendorAdminActions } from '@/components/admin/vendor-admin-actions'
import { formatRelativeTime } from '@/lib/utils'
import { ShieldCheck } from 'lucide-react'

export const metadata = { title: 'Verification Queue — Admin' }

export default async function AdminVerificationPage() {
  const supabase = await createClient()

  const { data: vendors } = await supabase
    .from('vendor_profiles')
    .select(`
      id, business_name, city, state, verification_status, is_active, is_featured,
      years_in_business, team_size, created_at,
      user_profiles!vendor_profiles_user_id_fkey (full_name, email)
    `)
    .in('verification_status', ['pending', 'unverified'])
    .order('created_at', { ascending: true })

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Verification Queue</h1>
        <p className="text-sm text-muted-foreground mt-1">{vendors?.length ?? 0} vendors awaiting review</p>
      </div>

      {vendors?.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <ShieldCheck className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>No vendors pending verification</p>
        </div>
      )}

      <div className="space-y-4">
        {vendors?.map((v: any) => (
          <div key={v.id} className="bg-card border rounded-xl p-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h3 className="font-semibold">{v.business_name}</h3>
                <p className="text-sm text-muted-foreground">{v.user_profiles?.full_name} · {v.user_profiles?.email}</p>
                <div className="flex gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                  {v.city && <span>{v.city}, {v.state}</span>}
                  {v.years_in_business && <span>{v.years_in_business} years in business</span>}
                  {v.team_size && <span>Team: {v.team_size}</span>}
                  <span>Joined {formatRelativeTime(v.created_at)}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="warning" className="text-xs capitalize">{v.verification_status}</Badge>
                <VendorAdminActions
                  vendorId={v.id}
                  currentStatus={v.verification_status}
                  isActive={v.is_active}
                  isFeatured={v.is_featured}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
