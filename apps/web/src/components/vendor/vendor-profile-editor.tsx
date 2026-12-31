'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { Database } from '@/types/database'
import type { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Save, CheckCircle2, Globe, Camera, Users, Video } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { vendorProfileSchema, type VendorProfileInput } from '@/lib/validations/vendor'
import { INDIAN_CITIES, cn } from '@/lib/utils'

interface Props {
  vendorProfile: Database['public']['Tables']['vendor_profiles']['Row']
  categories: Array<{ id: string; name: string; icon: string | null }>
  currentMappings: Array<{ category_id: string; is_primary: boolean }>
}

const STATES = ['Andhra Pradesh','Assam','Bihar','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal']
const TEAM_SIZES = ['solo', '2-5', '6-15', '16-50', '50+']
const PRICING_TYPES = ['fixed', 'hourly', 'per_event', 'custom', 'package_only']

export function VendorProfileEditor({ vendorProfile, categories, currentMappings }: Props) {
  const [saving, setSaving] = useState(false)
  const [selectedCats, setSelectedCats] = useState<string[]>(currentMappings.map(m => m.category_id))
  const [primaryCat, setPrimaryCat] = useState<string>(currentMappings.find(m => m.is_primary)?.category_id ?? '')
  const [serviceAreas, setServiceAreas] = useState<string[]>(vendorProfile.service_areas ?? [])
  const [newArea, setNewArea] = useState('')
  const [languages, setLanguages] = useState<string[]>(vendorProfile.languages_spoken ?? [])
  const [newLang, setNewLang] = useState('')

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<z.input<typeof vendorProfileSchema>, unknown, VendorProfileInput>({
    resolver: zodResolver(vendorProfileSchema),
    defaultValues: {
      business_name: vendorProfile.business_name,
      tagline: vendorProfile.tagline ?? '',
      description: vendorProfile.description ?? '',
      website_url: vendorProfile.website_url ?? '',
      instagram_url: vendorProfile.instagram_url ?? '',
      facebook_url: vendorProfile.facebook_url ?? '',
      youtube_url: vendorProfile.youtube_url ?? '',
      city: vendorProfile.city,
      state: vendorProfile.state,
      pincode: vendorProfile.pincode ?? '',
      address: vendorProfile.address ?? '',
      pricing_type: vendorProfile.pricing_type,
      base_price: vendorProfile.base_price ?? undefined,
      max_price: vendorProfile.max_price ?? undefined,
      years_in_business: vendorProfile.years_in_business ?? undefined,
      team_size: vendorProfile.team_size ?? undefined,
    },
  })

  function toggleCat(id: string) {
    setSelectedCats(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(c => c !== id)
        if (primaryCat === id) setPrimaryCat(next[0] ?? '')
        return next
      }
      const next = [...prev, id]
      if (!primaryCat) setPrimaryCat(id)
      return next
    })
  }

  function addServiceArea() {
    const val = newArea.trim()
    if (val && !serviceAreas.includes(val)) {
      setServiceAreas(prev => [...prev, val])
    }
    setNewArea('')
  }

  function addLanguage() {
    const val = newLang.trim()
    if (val && !languages.includes(val)) {
      setLanguages(prev => [...prev, val])
    }
    setNewLang('')
  }

  async function onSubmit(data: VendorProfileInput) {
    setSaving(true)
    try {
      const res = await fetch('/api/v1/vendor/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          service_areas: serviceAreas,
          languages_spoken: languages,
          category_ids: selectedCats,
          primary_category_id: primaryCat,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to save changes')
        return
      }
      toast.success('Profile saved!')
    } catch {
      toast.error('Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="location">Location</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
        </TabsList>

        {/* BASIC INFO */}
        <TabsContent value="basic" className="space-y-4">
          <div className="space-y-2">
            <Label>Business name *</Label>
            <Input {...register('business_name')} error={errors.business_name?.message} />
          </div>
          <div className="space-y-2">
            <Label>Tagline</Label>
            <Input placeholder="Your memorable one-liner" {...register('tagline')} />
          </div>
          <div className="space-y-2">
            <Label>About your business *</Label>
            <Textarea rows={5} placeholder="Describe your services and experience..." {...register('description')} error={errors.description?.message} />
          </div>
          <div className="space-y-2">
            <Label>Team size</Label>
            <Select value={watch('team_size')} onValueChange={v => setValue('team_size', v as VendorProfileInput['team_size'])}>
              <SelectTrigger><SelectValue placeholder="Select team size" /></SelectTrigger>
              <SelectContent>
                {TEAM_SIZES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Years in business</Label>
            <Input type="number" min={0} max={100} {...register('years_in_business', { valueAsNumber: true })} />
          </div>
          <div className="border-t pt-4 space-y-3">
            <Label className="text-sm font-semibold">Social & Website</Label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="https://yoursite.com" {...register('website_url')} />
            </div>
            <div className="relative">
              <Camera className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Instagram URL" {...register('instagram_url')} />
            </div>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Facebook URL" {...register('facebook_url')} />
            </div>
            <div className="relative">
              <Video className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="YouTube URL" {...register('youtube_url')} />
            </div>
          </div>
        </TabsContent>

        {/* LOCATION */}
        <TabsContent value="location" className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>City *</Label>
              <Select value={watch('city')} onValueChange={v => setValue('city', v, { shouldValidate: true })}>
                <SelectTrigger><SelectValue placeholder="Select city" /></SelectTrigger>
                <SelectContent>{INDIAN_CITIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
              {errors.city && <p className="text-xs text-destructive">{errors.city.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>State *</Label>
              <Select value={watch('state')} onValueChange={v => setValue('state', v, { shouldValidate: true })}>
                <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                <SelectContent>{STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Full address</Label>
            <Textarea rows={2} placeholder="Street, locality, area..." {...register('address')} />
          </div>
          <div className="space-y-2">
            <Label>PIN code</Label>
            <Input maxLength={6} placeholder="400001" {...register('pincode')} error={errors.pincode?.message} />
          </div>
          <div className="border-t pt-4 space-y-2">
            <Label>Service areas (other cities you travel to)</Label>
            <div className="flex gap-2">
              <Select value="" onValueChange={v => { setNewArea(v); setTimeout(() => { if (v && !serviceAreas.includes(v)) setServiceAreas(p => [...p, v]); setNewArea('') }, 0) }}>
                <SelectTrigger><SelectValue placeholder="Add city" /></SelectTrigger>
                <SelectContent>{INDIAN_CITIES.filter(c => !serviceAreas.includes(c)).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {serviceAreas.map(area => (
                <Badge key={area} variant="secondary" className="gap-1">
                  {area}
                  <button type="button" onClick={() => setServiceAreas(p => p.filter(a => a !== area))} className="ml-1 hover:text-destructive">×</button>
                </Badge>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Languages spoken</Label>
            <div className="flex gap-2">
              <Input value={newLang} onChange={e => setNewLang(e.target.value)} placeholder="e.g. Hindi" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLanguage() }}} className="flex-1" />
              <Button type="button" variant="outline" onClick={addLanguage}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {languages.map(lang => (
                <Badge key={lang} variant="secondary" className="gap-1">
                  {lang}
                  <button type="button" onClick={() => setLanguages(p => p.filter(l => l !== lang))} className="ml-1 hover:text-destructive">×</button>
                </Badge>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* CATEGORIES */}
        <TabsContent value="categories" className="space-y-3">
          <p className="text-sm text-muted-foreground">Select all categories that describe your business. Click &quot;Set primary&quot; to choose your main category.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {categories.map(cat => {
              const sel = selectedCats.includes(cat.id)
              const isPrimary = primaryCat === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCat(cat.id)}
                  className={cn('relative p-3 rounded-xl border-2 text-xs font-medium text-left transition-all',
                    sel ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                  )}
                >
                  <div className="text-base mb-1">{cat.icon ?? '🏢'}</div>
                  <div>{cat.name}</div>
                  {isPrimary && <div className="text-[9px] text-primary mt-0.5 font-bold">PRIMARY</div>}
                  {sel && !isPrimary && (
                    <button type="button" onClick={e => { e.stopPropagation(); setPrimaryCat(cat.id) }} className="text-[9px] text-muted-foreground mt-0.5 underline">Set primary</button>
                  )}
                </button>
              )
            })}
          </div>
        </TabsContent>

        {/* PRICING */}
        <TabsContent value="pricing" className="space-y-4">
          <div className="space-y-2">
            <Label>Pricing type *</Label>
            <Select value={watch('pricing_type')} onValueChange={v => setValue('pricing_type', v as VendorProfileInput['pricing_type'], { shouldValidate: true })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PRICING_TYPES.map(pt => <SelectItem key={pt} value={pt}>{pt.replace('_', ' ')}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Starting price (₹)</Label>
              <Input type="number" min={0} placeholder="e.g. 25000" {...register('base_price', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>Maximum price (₹)</Label>
              <Input type="number" min={0} placeholder="e.g. 200000" {...register('max_price', { valueAsNumber: true })} />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="mt-8 flex justify-end">
        <Button type="submit" disabled={saving} size="lg">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          Save changes
        </Button>
      </div>
    </form>
  )
}
