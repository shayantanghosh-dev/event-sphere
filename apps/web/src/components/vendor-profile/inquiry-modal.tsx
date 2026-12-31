'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createInquirySchema } from '@/lib/validations/event'

type FormValues = z.infer<typeof createInquirySchema>

interface InquiryModalProps {
  vendor: { id: string; business_name: string }
  eventId: string
  onClose: () => void
}

export function InquiryModal({ vendor, eventId, onClose }: InquiryModalProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<z.input<typeof createInquirySchema>, unknown, FormValues>({
    resolver: zodResolver(createInquirySchema),
    defaultValues: {
      event_id: eventId,
      vendor_id: vendor.id,
      subject: '',
      message: '',
    },
  })

  useEffect(() => {
    // Fetch event details to prefill
    fetch(`/api/v1/events/${eventId}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          const e = json.data
          if (e.event_date) setValue('event_date', e.event_date)
          if (e.city) setValue('event_location', e.city)
          if (e.guest_count) setValue('guest_count', e.guest_count)
          const subj = `Inquiry for ${e.name}`
          setValue('subject', subj)
          setValue('message', `Hi, I'm planning ${e.name} and I'd love to discuss how you can be part of it.`)
        }
      })
      .catch(() => {})
  }, [eventId, setValue])

  async function onSubmit(values: FormValues) {
    setLoading(true)
    try {
      const res = await fetch('/api/v1/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const json = await res.json()

      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to send inquiry')
        return
      }

      toast.success('Inquiry sent! The vendor will respond shortly.')
      onClose()
      if (json.data?.conversation?.id) {
        router.push(`/messages/${json.data.conversation.id}`)
      }
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send inquiry to {vendor.business_name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <input type="hidden" {...register('event_id')} />
          <input type="hidden" {...register('vendor_id')} />

          <div className="space-y-2">
            <Label htmlFor="inquiry-subject">Subject *</Label>
            <Input
              placeholder="What do you need help with?"
              id="inquiry-subject" {...register('subject')}
              error={errors.subject?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="inquiry-event_date">Event date</Label>
              <Input type="date" id="inquiry-event_date" {...register('event_date')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inquiry-guest_count">Guest count</Label>
              <Input
                type="number"
                placeholder="200"
                id="inquiry-guest_count" {...register('guest_count', { setValueAs: value => value === '' ? undefined : Number(value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="inquiry-budget_range_min">Budget min (₹)</Label>
              <Input
                type="number"
                placeholder="50,000"
                id="inquiry-budget_range_min" {...register('budget_range_min', { setValueAs: value => value === '' ? undefined : Number(value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inquiry-budget_range_max">Budget max (₹)</Label>
              <Input
                type="number"
                placeholder="2,00,000"
                id="inquiry-budget_range_max" {...register('budget_range_max', { setValueAs: value => value === '' ? undefined : Number(value) })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="inquiry-message">Message *</Label>
            <textarea
              rows={4}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Tell the vendor about your event and what you need..."
              id="inquiry-message" {...register('message')}
            />
            {errors.message && (
              <p className="text-xs text-destructive">{errors.message.message}</p>
            )}
          </div>

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Send Inquiry
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
