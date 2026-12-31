'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Send, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface Props {
  quotation: { id: string; status: string }
}

export function QuotationStatusActions({ quotation }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  if (!['draft', 'sent'].includes(quotation.status)) return null

  async function update(status: 'sent' | 'cancelled') {
    setLoading(status)
    try {
      const res = await fetch(`/api/v1/vendor/quotations/${quotation.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to update')
        return
      }
      toast.success(status === 'sent' ? 'Quotation sent!' : 'Quotation withdrawn')
      router.refresh()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex gap-3 flex-wrap">
      {quotation.status === 'draft' && (
        <Button onClick={() => update('sent')} disabled={!!loading}>
          {loading === 'sent' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
          Send to client
        </Button>
      )}
      {quotation.status === 'sent' && (
        <Button variant="outline" className="text-muted-foreground" onClick={() => update('cancelled')} disabled={!!loading}>
          {loading === 'cancelled' && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          <XCircle className="h-4 w-4 mr-2" />Withdraw
        </Button>
      )}
    </div>
  )
}
