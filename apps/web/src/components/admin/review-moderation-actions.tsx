'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface Props {
  reviewId: string
  currentStatus: string
}

export function ReviewModerationActions({ reviewId, currentStatus }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  async function updateStatus(status: string) {
    setLoading(status)
    try {
      const res = await fetch(`/api/v1/admin/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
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
      {currentStatus !== 'published' && (
        <Button size="sm" variant="outline" className="text-emerald-600 h-7 text-xs" onClick={() => updateStatus('published')} disabled={!!loading}>
          {loading === 'published' && <Loader2 className="h-3 w-3 animate-spin mr-1" />}Publish
        </Button>
      )}
      {currentStatus !== 'hidden' && (
        <Button size="sm" variant="outline" className="text-muted-foreground h-7 text-xs" onClick={() => updateStatus('hidden')} disabled={!!loading}>
          {loading === 'hidden' && <Loader2 className="h-3 w-3 animate-spin mr-1" />}Hide
        </Button>
      )}
    </div>
  )
}
