import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { UserAdminActions } from '@/components/admin/user-admin-actions'
import { formatRelativeTime } from '@/lib/utils'

export const metadata = { title: 'Users — Admin' }

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ role?: string; page?: string }> }) {
  const { role, page: pageStr } = await searchParams
  const requestedPage = Number(pageStr ?? '1')
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const limit = 25
  const offset = (page - 1) * limit

  const supabase = await createClient()

  let query = supabase
    .from('user_profiles')
    .select('id, full_name, role, is_active, is_suspended, onboarding_completed, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (role === 'customer' || role === 'vendor' || role === 'admin') query = query.eq('role', role)

  const { data: users, count } = await query
  const totalPages = Math.ceil((count ?? 0) / limit)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-sm text-muted-foreground mt-1">{count ?? 0} total</p>
      </div>

      <div className="flex gap-2 mb-6">
        {['', 'customer', 'vendor', 'admin'].map(r => (
          <a
            key={r}
            href={r ? `/admin/users?role=${r}` : '/admin/users'}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              role === r || (!role && !r) ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
            }`}
          >
            {r ? r.charAt(0).toUpperCase() + r.slice(1) : 'All'}
          </a>
        ))}
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">User</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Role</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Joined</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users?.map((u: any) => (
              <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium">{u.full_name}</p>
                </td>
                <td className="px-4 py-3 capitalize text-muted-foreground">{u.role}</td>
                <td className="px-4 py-3">
                  {u.is_suspended
                    ? <Badge variant="destructive" className="text-xs">Suspended</Badge>
                    : u.is_active
                    ? <Badge variant="success" className="text-xs">Active</Badge>
                    : <Badge variant="secondary" className="text-xs">Inactive</Badge>
                  }
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatRelativeTime(u.created_at)}</td>
                <td className="px-4 py-3">
                  <UserAdminActions userId={u.id} isSuspended={u.is_suspended} isActive={u.is_active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex gap-2 justify-center mt-6">
          {Array.from({ length: totalPages }).map((_, i) => (
            <a
              key={i}
              href={`/admin/users?${role ? `role=${role}&` : ''}page=${i + 1}`}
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
