'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

export function ReviewResponseForm({ reviewId }: { reviewId: string }) {
  const router = useRouter()
  const [response, setResponse] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (response.trim().length < 10) { toast.error('Response must be at least 10 characters'); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/reviews/${reviewId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: response.trim() }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) { toast.error(json.error?.message ?? 'Failed to save response'); return }
      toast.success('Response published!')
      router.refresh()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-4 pt-4 border-t space-y-2">
      <Textarea
        rows={3}
        placeholder="Write a professional response to this review..."
        value={response}
        onChange={e => setResponse(e.target.value)}
      />
      <Button size="sm" onClick={submit} disabled={saving}>
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-2" />}
        Publish response
      </Button>
    </div>
  )
}
