'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Ban, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface Props {
  userId: string
  isSuspended: boolean
  isActive: boolean
}

export function UserAdminActions({ userId, isSuspended, isActive }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  async function update(data: Record<string, unknown>, label: string) {
    setLoading(label)
    try {
      const res = await fetch(`/api/v1/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok || !json.success) { toast.error('Failed'); return }
      toast.success('Updated')
      router.refresh()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex gap-1">
      <Button
        size="icon-sm"
        variant="ghost"
        title={isSuspended ? 'Unsuspend' : 'Suspend'}
        className={isSuspended ? 'text-emerald-600' : 'text-destructive hover:text-destructive'}
        disabled={!!loading}
        onClick={() => update({ is_suspended: !isSuspended, suspension_reason: isSuspended ? undefined : 'Suspended by admin' }, 'suspend')}
      >
        {loading === 'suspend' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isSuspended ? <CheckCircle className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
      </Button>
    </div>
  )
}
