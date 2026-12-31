'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Pencil, Trash2, Loader2, ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { vendorServiceSchema, type VendorServiceInput } from '@/lib/validations/vendor'
import { formatCurrency, cn } from '@/lib/utils'

interface Service {
  id: string
  name: string
  description: string | null
  pricing_type: VendorServiceInput['pricing_type']
  base_price: number | null
  unit: string | null
  min_guests: number | null
  max_guests: number | null
  inclusions: string[]
  exclusions: string[]
  is_active: boolean
  display_order: number
  category_id: string | null
}

interface Props {
  vendorId: string
  services: Service[]
  categories: Array<{ id: string; name: string }>
}

const PRICING_TYPES = [
  { value: 'fixed', label: 'Fixed price' },
  { value: 'starting_from', label: 'Starting from' },
  { value: 'custom_quote', label: 'Custom quote' },
  { value: 'per_hour', label: 'Per hour' },
  { value: 'per_person', label: 'Per person' },
  { value: 'per_day', label: 'Per day' },
]

export function VendorServicesManager({ vendorId, services: initialServices, categories }: Props) {
  const router = useRouter()
  const [services, setServices] = useState(initialServices)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [inclusions, setInclusions] = useState<string[]>([])
  const [newInclusion, setNewInclusion] = useState('')
  const [exclusions, setExclusions] = useState<string[]>([])
  const [newExclusion, setNewExclusion] = useState('')

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<z.input<typeof vendorServiceSchema>, unknown, VendorServiceInput>({
    resolver: zodResolver(vendorServiceSchema),
    defaultValues: { pricing_type: 'custom_quote', is_active: true },
  })

  function openNew() {
    reset({ pricing_type: 'custom_quote', is_active: true })
    setInclusions([])
    setExclusions([])
    setEditingId(null)
    setShowForm(true)
  }

  function openEdit(service: Service) {
    reset({
      name: service.name,
      description: service.description ?? '',
      pricing_type: service.pricing_type,
      base_price: service.base_price ?? undefined,
      unit: service.unit ?? '',
      min_guests: service.min_guests ?? undefined,
      max_guests: service.max_guests ?? undefined,
      category_id: service.category_id ?? undefined,
      is_active: service.is_active,
    })
    setInclusions(service.inclusions ?? [])
    setExclusions(service.exclusions ?? [])
    setEditingId(service.id)
    setShowForm(true)
  }

  async function onSubmit(data: VendorServiceInput) {
    setSaving(true)
    try {
      const payload = { ...data, inclusions, exclusions }
      const url = editingId
        ? `/api/v1/vendor/services/${editingId}`
        : '/api/v1/vendor/services'
      const method = editingId ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to save service')
        return
      }

      toast.success(editingId ? 'Service updated!' : 'Service added!')
      setShowForm(false)
      router.refresh()
    } catch {
      toast.error('Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteService(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/vendor/services/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setServices(prev => prev.filter(s => s.id !== id))
        toast.success('Service deleted')
      } else {
        toast.error('Failed to delete service')
      }
    } finally {
      setDeletingId(null)
    }
  }

  const showPrice = !['custom_quote'].includes(watch('pricing_type') ?? '')

  return (
    <div className="space-y-4">
      {services.length === 0 && (
        <div className="text-center py-16 border-2 border-dashed rounded-2xl">
          <p className="text-muted-foreground text-sm mb-4">No services yet. Add what you offer to attract customers.</p>
          <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Add your first service</Button>
        </div>
      )}

      {services.map(service => (
        <div key={service.id} className="bg-card border rounded-xl p-4 flex items-start gap-4">
          <GripVertical className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0 cursor-grab" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-sm">{service.name}</h3>
              {!service.is_active && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
              {service.base_price && (
                <span className="text-sm font-medium text-primary ml-auto">
                  {formatCurrency(service.base_price, 'INR', true)}
                  {service.unit ? `/${service.unit}` : ''}
                </span>
              )}
            </div>
            {service.description && (
              <p className="text-xs text-muted-foreground line-clamp-2">{service.description}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {PRICING_TYPES.find(pt => pt.value === service.pricing_type)?.label}
              {service.min_guests || service.max_guests ? ` · ${service.min_guests ?? 0}–${service.max_guests ?? '∞'} guests` : ''}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(service)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive hover:text-destructive"
              onClick={() => deleteService(service.id)}
              disabled={deletingId === service.id}
            >
              {deletingId === service.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      ))}

      {services.length > 0 && (
        <Button variant="outline" onClick={openNew} className="w-full">
          <Plus className="h-4 w-4 mr-2" />Add another service
        </Button>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Service' : 'Add Service'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Service name *</Label>
              <Input placeholder="e.g. Wedding Photography Package" {...register('name')} error={errors.name?.message} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={3} placeholder="Describe this service..." {...register('description')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Pricing type *</Label>
                <Select value={watch('pricing_type')} onValueChange={v => setValue('pricing_type', v as VendorServiceInput['pricing_type'])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRICING_TYPES.map(pt => <SelectItem key={pt.value} value={pt.value}>{pt.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={watch('category_id') ?? ''} onValueChange={v => setValue('category_id', v)}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {showPrice && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Price (₹)</Label>
                  <Input type="number" min={0} {...register('base_price', { valueAsNumber: true })} />
                </div>
                <div className="space-y-2">
                  <Label>Unit <span className="text-muted-foreground text-xs">(e.g. hour, day)</span></Label>
                  <Input placeholder="e.g. day" {...register('unit')} />
                </div>
              </div>
            )}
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

            {/* Inclusions */}
            <div className="space-y-2">
              <Label>What&apos;s included</Label>
              <div className="flex gap-2">
                <Input value={newInclusion} onChange={e => setNewInclusion(e.target.value)} placeholder="e.g. 8 hours of coverage" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (newInclusion.trim()) { setInclusions(p => [...p, newInclusion.trim()]); setNewInclusion('') }}}} className="flex-1" />
                <Button type="button" variant="outline" size="sm" onClick={() => { if (newInclusion.trim()) { setInclusions(p => [...p, newInclusion.trim()]); setNewInclusion('') }}}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {inclusions.map((inc, i) => <Badge key={i} variant="secondary" className="text-xs gap-1">{inc}<button type="button" onClick={() => setInclusions(p => p.filter((_, j) => j !== i))}>×</button></Badge>)}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button type="submit" disabled={saving} className="flex-1">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {editingId ? 'Save changes' : 'Add service'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
