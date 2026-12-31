'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Pencil, Loader2, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'

interface BudgetItem {
  id: string
  name: string
  budget_category_id: string | null
  estimated_amount: number
  actual_amount: number | null
  description: string | null
  booking_id: string | null
  notes: string | null
  status: 'planned' | 'quoted' | 'booked' | 'paid' | 'cancelled'
}

interface Props {
  eventId: string
  totalBudget: number
  items: BudgetItem[]
  categories: { id: string; name: string }[]
}

function emptyForm() {
  return { name: '', budget_category_id: '', estimated_amount: '', actual_amount: '', description: '', notes: '', status: 'planned' as BudgetItem['status'] }
}

export function BudgetManager({ eventId, totalBudget, items: initialItems, categories }: Props) {
  const router = useRouter()
  const [items, setItems] = useState(initialItems)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const totalEstimated = items.filter(i => i.status !== 'cancelled').reduce((s, i) => s + i.estimated_amount, 0)
  const totalActual = items.filter(i => i.status !== 'cancelled').reduce((s, i) => s + (i.actual_amount ?? 0), 0)
  const remaining = totalBudget - totalEstimated
  const pct = totalBudget > 0 ? Math.min((totalEstimated / totalBudget) * 100, 100) : 0

  function openNew() {
    setForm(emptyForm())
    setEditingId(null)
    setShowForm(true)
  }

  function openEdit(item: BudgetItem) {
    setForm({
      name: item.name,
      budget_category_id: item.budget_category_id ?? '',
      estimated_amount: String(item.estimated_amount),
      actual_amount: item.actual_amount != null ? String(item.actual_amount) : '',
      description: item.description ?? '',
      notes: item.notes ?? '',
      status: item.status,
    })
    setEditingId(item.id)
    setShowForm(true)
  }

  async function onSave() {
    if (!form.name.trim() || !form.estimated_amount) {
      toast.error('Title and estimated amount are required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        budget_category_id: form.budget_category_id || null,
        estimated_amount: parseFloat(form.estimated_amount),
        actual_amount: form.actual_amount ? parseFloat(form.actual_amount) : null,
        description: form.description || null,
        notes: form.notes || null,
        status: form.status,
      }

      const url = editingId
        ? `/api/v1/events/${eventId}/budget/${editingId}`
        : `/api/v1/events/${eventId}/budget`
      const method = editingId ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to save')
        return
      }

      if (editingId) {
        setItems(prev => prev.map(i => i.id === editingId ? json.data : i))
        toast.success('Updated!')
      } else {
        setItems(prev => [...prev, json.data])
        toast.success('Added!')
      }
      setShowForm(false)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  async function deleteItem(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/events/${eventId}/budget/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setItems(prev => prev.filter(i => i.id !== id))
        toast.success('Deleted')
      } else {
        toast.error('Failed to delete')
      }
    } finally {
      setDeletingId(null)
    }
  }

  async function togglePaid(item: BudgetItem) {
    const res = await fetch(`/api/v1/events/${eventId}/budget/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: item.status === 'paid' ? item.booking_id ? 'booked' : 'planned' : 'paid' }),
    })
    if (res.ok) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: item.status === 'paid' ? item.booking_id ? 'booked' : 'planned' : 'paid' } : i))
    }
  }

  return (
    <div className="space-y-6">
      {/* Summary */}
      {totalBudget > 0 && (
        <div className="bg-card border rounded-xl p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs text-muted-foreground">Total budget</p>
              <p className="text-lg font-bold">{formatCurrency(totalBudget, 'INR', true)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Planned</p>
              <p className="text-lg font-bold text-amber-600">{formatCurrency(totalEstimated, 'INR', true)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Remaining</p>
              <p className={`text-lg font-bold ${remaining < 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                {formatCurrency(Math.abs(remaining), 'INR', true)}{remaining < 0 ? ' over' : ''}
              </p>
            </div>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, background: pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : '#10b981' }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">{Math.round(pct)}% of budget planned</p>
        </div>
      )}

      {/* Items */}
      {items.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed rounded-2xl">
          <p className="text-sm text-muted-foreground mb-4">No budget items yet. Start tracking your expenses.</p>
          <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add first item</Button>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <div key={item.id} className="bg-card border rounded-xl p-4 flex flex-wrap items-center gap-3">
              <button onClick={() => togglePaid(item)} disabled={item.status === 'cancelled'} aria-label={item.status === 'paid' ? 'Mark unpaid' : 'Mark paid'} className="shrink-0">
                <CheckCircle2 className={`h-5 w-5 ${(item.status === 'paid') ? 'text-emerald-500 fill-emerald-500' : 'text-muted-foreground'}`} />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-sm font-medium ${(item.status === 'paid') ? 'line-through text-muted-foreground' : ''}`}>{item.name}</span>
                  {item.budget_category_id && <Badge variant="secondary" className="text-xs">{categories.find(c => c.id === item.budget_category_id)?.name ?? 'Category'}</Badge>}
                </div>
                {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-semibold">{formatCurrency(item.estimated_amount, 'INR', true)}</p>
                {item.actual_amount != null && (
                  <p className="text-xs text-muted-foreground">actual: {formatCurrency(item.actual_amount, 'INR', true)}</p>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon-sm" aria-label="Edit budget item" onClick={() => openEdit(item)}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive"
                  aria-label="Delete budget item" onClick={() => deleteItem(item.id)}
                  disabled={deletingId === item.id}
                >
                  {deletingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <Button variant="outline" onClick={openNew} className="w-full">
          <Plus className="h-4 w-4 mr-2" />Add item
        </Button>
      )}

      {/* Actual spend summary */}
      {totalActual > 0 && (
        <div className="flex justify-between items-center text-sm border-t pt-4">
          <span className="text-muted-foreground">Total actual spend</span>
          <span className="font-bold">{formatCurrency(totalActual, 'INR', true)}</span>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit item' : 'Add budget item'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label>Title *</Label>
              <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Catering" />
            </div>
            <div>
              <Label>Category</Label>
              <select
                value={form.budget_category_id}
                onChange={e => setForm(p => ({ ...p, budget_category_id: e.target.value }))}
                aria-label="Budget category"
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">No category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Estimated (₹) *</Label>
                <Input type="number" min={0} value={form.estimated_amount} onChange={e => setForm(p => ({ ...p, estimated_amount: e.target.value }))} />
              </div>
              <div>
                <Label>Actual (₹)</Label>
                <Input type="number" min={0} value={form.actual_amount} onChange={e => setForm(p => ({ ...p, actual_amount: e.target.value }))} placeholder="0" />
              </div>
            </div>
            <div>
              <Label>Description / provider</Label>
              <Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="e.g. Royal Catering Co." />
            </div>
            <div>
              <Label>Status</Label>
              <select value={form.status} onChange={e => setForm(p => ({...p, status: e.target.value as BudgetItem['status']}))} className="w-full rounded-md border bg-background p-2">
                {(['planned','quoted','booked','paid','cancelled'] as const).map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button onClick={onSave} disabled={saving} className="flex-1">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {editingId ? 'Save' : 'Add'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
