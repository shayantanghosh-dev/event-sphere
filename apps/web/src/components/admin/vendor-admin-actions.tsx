'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, CheckCircle, XCircle, Eye, EyeOff, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface Props {
  vendorId: string
  currentStatus: string | null
  isActive: boolean
  isFeatured: boolean
}

export function VendorAdminActions({ vendorId, currentStatus, isActive, isFeatured }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  async function update(data: Record<string, unknown>, label: string) {
    setLoading(label)
    try {
      const res = await fetch(`/api/v1/admin/vendors/${vendorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok || !json.success) { toast.error(json.error?.message ?? 'Failed'); return }
      toast.success('Updated')
      router.refresh()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex gap-1 flex-wrap">
      {currentStatus !== 'verified' && (
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-emerald-600 hover:text-emerald-700"
          title="Verify"
          disabled={!!loading}
          onClick={() => update({ verification_status: 'verified' }, 'verify')}
        >
          {loading === 'verify' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
        </Button>
      )}
      {currentStatus !== 'rejected' && (
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          title="Reject"
          disabled={!!loading}
          onClick={() => update({ verification_status: 'rejected' }, 'reject')}
        >
          {loading === 'reject' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
        </Button>
      )}
      <Button
        size="icon-sm"
        variant="ghost"
        title={isActive ? 'Deactivate' : 'Activate'}
        disabled={!!loading}
        onClick={() => update({ is_active: !isActive }, 'active')}
      >
        {loading === 'active' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        className={isFeatured ? 'text-amber-500' : ''}
        title={isFeatured ? 'Unfeature' : 'Feature'}
        disabled={!!loading}
        onClick={() => update({ is_featured: !isFeatured }, 'feature')}
      >
        {loading === 'feature' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className={`h-3.5 w-3.5 ${isFeatured ? 'fill-amber-400' : ''}`} />}
      </Button>
    </div>
  )
}
