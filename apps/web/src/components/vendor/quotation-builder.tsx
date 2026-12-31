'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatCurrency } from '@/lib/utils'

interface LineItem {
  id: string
  description: string
  quantity: number
  unit_price: number
  total: number
  notes?: string
}

interface Props {
  inquiryId: string
  inquirySubject: string
  eventName: string
}

const DEFAULT_TERMS = `Payment Terms:
- 50% advance to confirm booking
- Remaining 50% on or before event date

Cancellation Policy:
- Cancellation 30+ days before event: 80% refund
- Cancellation 15-30 days before event: 50% refund
- Cancellation less than 15 days: No refund`

function newItem(): LineItem {
  return { id: crypto.randomUUID(), description: '', quantity: 1, unit_price: 0, total: 0 }
}

export function QuotationBuilder({ inquiryId, inquirySubject, eventName }: Props) {
  const router = useRouter()
  const [items, setItems] = useState<LineItem[]>([newItem()])
  const [taxRate, setTaxRate] = useState(18)
  const [discount, setDiscount] = useState(0)
  const [notes, setNotes] = useState('')
  const [terms, setTerms] = useState(DEFAULT_TERMS)
  const [validityDays, setValidityDays] = useState(7)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)

  function updateItem<K extends keyof LineItem>(id: string, field: K, value: LineItem[K]) {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item
      const updated = { ...item, [field]: value }
      if (field === 'quantity' || field === 'unit_price') {
        updated.total = updated.quantity * updated.unit_price
      }
      return updated
    }))
  }

  function removeItem(id: string) {
    if (items.length === 1) return
    setItems(prev => prev.filter(i => i.id !== id))
  }

  const subtotal = items.reduce((s, i) => s + i.total, 0)
  const taxAmount = subtotal * (taxRate / 100)
  const total = subtotal + taxAmount - discount

  async function saveQuotation(andSend = false) {
    const validItems = items.filter(i => i.description.trim() && i.total > 0)
    if (validItems.length === 0) {
      toast.error('Add at least one line item with a description and price')
      return
    }

    if (andSend) setSending(true)
    else setSaving(true)

    try {
      const res = await fetch('/api/v1/vendor/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiry_id: inquiryId,
          line_items: validItems,
          tax_rate: taxRate,
          discount_amount: discount,
          notes: notes || undefined,
          terms: terms || undefined,
          validity_days: validityDays,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to create quotation')
        return
      }

      // If send, update status to sent
      if (andSend) {
        const sendResponse = await fetch(`/api/v1/vendor/quotations/${json.data.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'sent' }),
        })
        if (!sendResponse.ok) {
          toast.error('Quotation saved as a draft but could not be sent. Retry from its details page.')
          router.push(`/vendor/quotations/${json.data.id}`)
          return
        }
        toast.success('Quotation sent to client!')
      } else {
        toast.success('Quotation saved as draft')
      }

      router.push(`/vendor/quotations/${json.data.id}`)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-muted/50 rounded-xl p-4 text-sm">
        <p className="text-muted-foreground">Quotation for:</p>
        <p className="font-semibold">{inquirySubject}</p>
        <p className="text-muted-foreground">{eventName}</p>
      </div>

      {/* Line items */}
      <div>
        <h2 className="text-sm font-semibold mb-3">Line items</h2>
        <div className="space-y-3">
          <div className="hidden sm:grid grid-cols-[1fr_80px_110px_110px_36px] gap-2 text-xs text-muted-foreground px-1">
            <span>Description</span><span>Qty</span><span>Unit price</span><span>Total</span><span />
          </div>

          {items.map((item, idx) => (
            <div key={item.id} className="grid sm:grid-cols-[1fr_80px_110px_110px_36px] gap-2 items-start">
              <div className="space-y-1">
                <Input
                  placeholder={`Item ${idx + 1} description`}
                  value={item.description}
                  onChange={e => updateItem(item.id, 'description', e.target.value)}
                />
                <Input
                  placeholder="Notes (optional)"
                  value={item.notes ?? ''}
                  onChange={e => updateItem(item.id, 'notes', e.target.value)}
                  className="text-xs h-7"
                />
              </div>
              <Input
                type="number"
                min={1}
                value={item.quantity}
                onChange={e => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                className="w-full"
              />
              <Input
                type="number"
                min={0}
                value={item.unit_price || ''}
                placeholder="0"
                onChange={e => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                className="w-full"
              />
              <div className="flex items-center h-10 px-3 bg-muted rounded-md text-sm font-medium">
                {formatCurrency(item.total, 'INR', true)}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-destructive mt-1"
                onClick={() => removeItem(item.id)}
                disabled={items.length === 1}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>

        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setItems(p => [...p, newItem()])}>
          <Plus className="h-3.5 w-3.5 mr-1.5" />Add item
        </Button>
      </div>

      {/* Totals */}
      <div className="bg-muted/50 rounded-xl p-4 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatCurrency(subtotal, 'INR', true)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <Label className="text-sm text-muted-foreground w-24 shrink-0">Tax (%)</Label>
          <div className="flex items-center gap-2 ml-auto">
            <Input
              type="number"
              min={0}
              max={30}
              value={taxRate}
              onChange={e => setTaxRate(parseFloat(e.target.value) || 0)}
              className="w-20 h-8 text-sm"
            />
            <span className="text-sm w-32 text-right">{formatCurrency(taxAmount, 'INR', true)}</span>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4">
          <Label className="text-sm text-muted-foreground w-24 shrink-0">Discount (₹)</Label>
          <div className="flex items-center gap-2 ml-auto">
            <Input
              type="number"
              min={0}
              value={discount || ''}
              placeholder="0"
              onChange={e => setDiscount(parseFloat(e.target.value) || 0)}
              className="w-20 h-8 text-sm"
            />
            <span className="text-sm w-32 text-right text-emerald-600">-{formatCurrency(discount, 'INR', true)}</span>
          </div>
        </div>
        <div className="flex justify-between text-base font-bold pt-2 border-t">
          <span>Total</span>
          <span className="text-primary">{formatCurrency(total, 'INR', true)}</span>
        </div>
      </div>

      {/* Notes & Terms */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Notes to client</Label>
          <Textarea rows={4} placeholder="Any message for the client..." value={notes} onChange={e => setNotes(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Terms & conditions</Label>
          <Textarea rows={4} value={terms} onChange={e => setTerms(e.target.value)} />
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Label className="text-sm whitespace-nowrap">Valid for</Label>
          <Input
            type="number"
            min={1}
            max={90}
            value={validityDays}
            onChange={e => setValidityDays(parseInt(e.target.value) || 7)}
            className="w-16 h-8"
          />
          <span className="text-sm text-muted-foreground">days</span>
        </div>
        <div className="flex gap-3 ml-auto">
          <Button variant="outline" onClick={() => saveQuotation(false)} disabled={saving || sending}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Save draft
          </Button>
          <Button onClick={() => saveQuotation(true)} disabled={saving || sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Send to client
          </Button>
        </div>
      </div>
    </div>
  )
}
