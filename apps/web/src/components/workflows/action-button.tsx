'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export function ActionButton({ url, payload, label, method = 'POST', variant = 'default' }: {
  url: string; payload: Record<string, string>; label: string; method?: 'POST' | 'PATCH'; variant?: 'default' | 'outline' | 'destructive'
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  async function run() {
    setBusy(true)
    try {
      const response = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) })
      const json = await response.json()
      if (!response.ok || !json.success) throw new Error(typeof json.error === 'string' ? json.error : 'Could not complete the action')
      toast.success('Updated successfully'); router.refresh()
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Unable to complete request') }
    finally { setBusy(false) }
  }
  return <Button onClick={run} disabled={busy} variant={variant}>{busy ? 'Updating…' : label}</Button>
}
