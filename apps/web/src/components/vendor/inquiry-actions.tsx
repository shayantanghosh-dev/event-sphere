'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, CheckCircle, XCircle, MessageSquare, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Props {
  inquiry: {
    id: string
    status: string
  }
  vendorProfileId: string
}

export function InquiryActions({ inquiry, vendorProfileId }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [showDecline, setShowDecline] = useState(false)
  const [declineReason, setDeclineReason] = useState('')

  if (inquiry.status !== 'pending') {
    return (
      <div className="flex gap-3 flex-wrap">
        <Button variant="outline" asChild>
          <a href={`/vendor/messages`}><MessageSquare className="h-4 w-4 mr-2" />Open conversation</a>
        </Button>
        {inquiry.status === 'accepted' && (
          <Button asChild>
            <a href={`/vendor/quotations/new?inquiry_id=${inquiry.id}`}><FileText className="h-4 w-4 mr-2" />Create quotation</a>
          </Button>
        )}
      </div>
    )
  }

  async function updateStatus(status: 'accepted' | 'declined', reason?: string) {
    setLoading(status)
    try {
      const res = await fetch(`/api/v1/inquiries/${inquiry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, decline_reason: reason }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to update inquiry')
        return
      }
      toast.success(status === 'accepted' ? 'Inquiry accepted!' : 'Inquiry declined')
      setShowDecline(false)
      router.refresh()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(null)
    }
  }

  return (
    <>
      <div className="flex gap-3 flex-wrap">
        <Button
          variant="outline"
          className="text-destructive border-destructive/30 hover:bg-destructive/5"
          onClick={() => setShowDecline(true)}
          disabled={!!loading}
        >
          <XCircle className="h-4 w-4 mr-2" />Decline
        </Button>
        <Button
          onClick={() => updateStatus('accepted')}
          disabled={!!loading}
        >
          {loading === 'accepted' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
          Accept inquiry
        </Button>
        <Button variant="outline" asChild>
          <a href={`/vendor/messages`}><MessageSquare className="h-4 w-4 mr-2" />Message client</a>
        </Button>
      </div>

      <Dialog open={showDecline} onOpenChange={setShowDecline}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Decline inquiry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <p className="text-sm text-muted-foreground">Optionally add a reason to help the client understand.</p>
            <Textarea
              rows={3}
              placeholder="e.g. Already booked for that date"
              value={declineReason}
              onChange={e => setDeclineReason(e.target.value)}
            />
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowDecline(false)} className="flex-1">Cancel</Button>
              <Button
                variant="destructive"
                onClick={() => updateStatus('declined', declineReason || undefined)}
                disabled={loading === 'declined'}
                className="flex-1"
              >
                {loading === 'declined' && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Confirm decline
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
