'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Pencil, Trash2, Loader2, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { vendorPackageSchema, type VendorPackageInput } from '@/lib/validations/vendor'
import { formatCurrency } from '@/lib/utils'

interface Package {
  id: string
  name: string
  description: string | null
  price: number
  event_types: string[]
  min_guests: number | null
  max_guests: number | null
  inclusions: string[]
  exclusions: string[]
  terms: string | null
  is_popular: boolean
  display_order: number
}

interface Props {
  packages: Package[]
}

const EVENT_TYPES = ['Wedding', 'Engagement', 'Birthday', 'Corporate', 'Baby Shower', 'Anniversary', 'Reception', 'Mehendi', 'Sangeet', 'Cocktail Party', 'Product Launch', 'Conference']

export function VendorPackagesManager({ packages: initialPackages }: Props) {
  const router = useRouter()
  const [packages, setPackages] = useState(initialPackages)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [inclusions, setInclusions] = useState<string[]>([])
  const [newInclusion, setNewInclusion] = useState('')
  const [exclusions, setExclusions] = useState<string[]>([])
  const [newExclusion, setNewExclusion] = useState('')
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>([])

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<z.input<typeof vendorPackageSchema>, unknown, VendorPackageInput>({
    resolver: zodResolver(vendorPackageSchema),
    defaultValues: { is_popular: false, event_types: [] },
  })

  function openNew() {
    reset({ is_popular: false, event_types: [] })
    setInclusions([])
    setExclusions([])
    setSelectedEventTypes([])
    setEditingId(null)
    setShowForm(true)
  }

  function openEdit(pkg: Package) {
    reset({
      name: pkg.name,
      description: pkg.description ?? '',
      price: pkg.price,
      min_guests: pkg.min_guests ?? undefined,
      max_guests: pkg.max_guests ?? undefined,
      terms: pkg.terms ?? '',
      is_popular: pkg.is_popular,
      event_types: pkg.event_types,
    })
    setInclusions(pkg.inclusions ?? [])
    setExclusions(pkg.exclusions ?? [])
    setSelectedEventTypes(pkg.event_types ?? [])
    setEditingId(pkg.id)
    setShowForm(true)
  }

  function toggleEventType(et: string) {
    setSelectedEventTypes(prev =>
      prev.includes(et) ? prev.filter(e => e !== et) : [...prev, et]
    )
  }

  async function onSubmit(data: VendorPackageInput) {
    setSaving(true)
    try {
      const payload = { ...data, inclusions, exclusions, event_types: selectedEventTypes }
      const url = editingId ? `/api/v1/vendor/packages/${editingId}` : '/api/v1/vendor/packages'
      const method = editingId ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to save package')
        return
      }
      toast.success(editingId ? 'Package updated!' : 'Package added!')
      setShowForm(false)
      router.refresh()
    } catch {
      toast.error('Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  async function deletePackage(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/vendor/packages/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setPackages(prev => prev.filter(p => p.id !== id))
        toast.success('Package deleted')
      } else {
        toast.error('Failed to delete package')
      }
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {packages.length === 0 && (
        <div className="text-center py-16 border-2 border-dashed rounded-2xl">
          <p className="text-muted-foreground text-sm mb-4">No packages yet. Create bundles to simplify customer decisions.</p>
          <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Create your first package</Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {packages.map(pkg => (
          <div key={pkg.id} className="relative bg-card border rounded-xl p-5">
            {pkg.is_popular && (
              <div className="absolute -top-2.5 left-4">
                <Badge className="text-[10px] bg-amber-500 text-white gap-1 px-2"><Star className="h-2.5 w-2.5 fill-current" />Popular</Badge>
              </div>
            )}
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-semibold text-sm">{pkg.name}</h3>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon-sm" onClick={() => openEdit(pkg)}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => deletePackage(pkg.id)}
                  disabled={deletingId === pkg.id}
                >
                  {deletingId === pkg.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            <p className="text-xl font-bold text-primary">{formatCurrency(pkg.price, 'INR', true)}</p>
            {pkg.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{pkg.description}</p>}
            {pkg.inclusions.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {pkg.inclusions.slice(0, 4).map((inc, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">{inc}</Badge>
                ))}
                {pkg.inclusions.length > 4 && <Badge variant="secondary" className="text-xs">+{pkg.inclusions.length - 4} more</Badge>}
              </div>
            )}
            {(pkg.min_guests || pkg.max_guests) && (
              <p className="text-xs text-muted-foreground mt-2">{pkg.min_guests ?? 0}–{pkg.max_guests ?? '∞'} guests</p>
            )}
          </div>
        ))}
      </div>

      {packages.length > 0 && (
        <Button variant="outline" onClick={openNew} className="w-full">
          <Plus className="h-4 w-4 mr-2" />Add another package
        </Button>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Package' : 'Create Package'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Package name *</Label>
              <Input placeholder="e.g. Premium Wedding Package" {...register('name')} error={errors.name?.message} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={3} placeholder="Describe what's in this package..." {...register('description')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Price (₹) *</Label>
                <Input type="number" min={0} {...register('price', { valueAsNumber: true })} error={errors.price?.message} />
              </div>
              <div className="space-y-2 flex items-end pb-0.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('is_popular')} className="rounded" />
                  <span className="text-sm">Mark as popular</span>
                </label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Min guests</Label>
                <Input type="number" min={1} {...register('min_guests', { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>Max guests</Label>
                <Input type="number" min={1} {...register('max_guests', { valueAsNumber: true })} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Event types</Label>
              <div className="flex flex-wrap gap-1.5">
                {EVENT_TYPES.map(et => (
                  <button
                    key={et}
                    type="button"
                    onClick={() => toggleEventType(et)}
                    className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                      selectedEventTypes.includes(et)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    {et}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>What&apos;s included</Label>
              <div className="flex gap-2">
                <Input
                  value={newInclusion}
                  onChange={e => setNewInclusion(e.target.value)}
                  placeholder="e.g. 10 hours of coverage"
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (newInclusion.trim()) { setInclusions(p => [...p, newInclusion.trim()]); setNewInclusion('') } } }}
                  className="flex-1"
                />
                <Button type="button" variant="outline" size="sm" onClick={() => { if (newInclusion.trim()) { setInclusions(p => [...p, newInclusion.trim()]); setNewInclusion('') } }}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {inclusions.map((inc, i) => (
                  <Badge key={i} variant="secondary" className="text-xs gap-1">
                    {inc}
                    <button type="button" onClick={() => setInclusions(p => p.filter((_, j) => j !== i))}>×</button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>What&apos;s not included</Label>
              <div className="flex gap-2">
                <Input
                  value={newExclusion}
                  onChange={e => setNewExclusion(e.target.value)}
                  placeholder="e.g. Travel outside city"
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (newExclusion.trim()) { setExclusions(p => [...p, newExclusion.trim()]); setNewExclusion('') } } }}
                  className="flex-1"
                />
                <Button type="button" variant="outline" size="sm" onClick={() => { if (newExclusion.trim()) { setExclusions(p => [...p, newExclusion.trim()]); setNewExclusion('') } }}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {exclusions.map((exc, i) => (
                  <Badge key={i} variant="outline" className="text-xs gap-1 text-muted-foreground">
                    {exc}
                    <button type="button" onClick={() => setExclusions(p => p.filter((_, j) => j !== i))}>×</button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Terms & conditions</Label>
              <Textarea rows={2} placeholder="Cancellation policy, advance payment, etc." {...register('terms')} />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button type="submit" disabled={saving} className="flex-1">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {editingId ? 'Save changes' : 'Create package'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
