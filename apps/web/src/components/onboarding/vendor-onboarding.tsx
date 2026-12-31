'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Check, ChevronRight, ChevronLeft, Store, MapPin, Tag, IndianRupee } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { INDIAN_CITIES } from '@/lib/utils'

interface VendorOnboardingProps {
  userId: string
  existingVendorId?: string
  categories: Array<{ id: string; name: string; slug: string; icon: string | null }>
}

const step1Schema = z.object({
  business_name: z.string().min(2, 'Business name must be at least 2 characters').max(100),
  tagline: z.string().max(150).optional(),
  description: z.string().min(20, 'Tell us a bit more (min 20 chars)').max(2000),
})

const step2Schema = z.object({
  city: z.string().min(1, 'Please select your city'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Must be 6 digits').optional().or(z.literal('')),
})

const step3Schema = z.object({
  pricing_type: z.enum(['fixed', 'hourly', 'per_event', 'custom', 'package_only']),
  base_price: z.coerce.number().min(0).optional(),
})

const STATES = ['Andhra Pradesh','Assam','Bihar','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal']

const PRICING_OPTIONS = [
  { value: 'custom', label: 'Custom quote', desc: 'Pricing varies by event' },
  { value: 'fixed', label: 'Fixed price', desc: 'Same price for all bookings' },
  { value: 'per_event', label: 'Per event', desc: 'Priced based on event size' },
  { value: 'hourly', label: 'Hourly rate', desc: 'Charged by the hour' },
  { value: 'package_only', label: 'Packages only', desc: 'Bundled service packages' },
]

const slide = {
  enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d < 0 ? 60 : -60, opacity: 0 }),
}

const STEPS = [
  { title: 'About your business', icon: Store },
  { title: 'Your location', icon: MapPin },
  { title: 'Select your categories', icon: Tag },
  { title: 'Your pricing', icon: IndianRupee },
]

export function VendorOnboarding({ userId, existingVendorId, categories }: VendorOnboardingProps) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [loading, setLoading] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [primaryCategory, setPrimaryCategory] = useState<string>('')

  const form1 = useForm<z.infer<typeof step1Schema>>({ resolver: zodResolver(step1Schema) })
  const form2 = useForm<z.infer<typeof step2Schema>>({ resolver: zodResolver(step2Schema) })
  const form3 = useForm<z.input<typeof step3Schema>, unknown, z.output<typeof step3Schema>>({
    resolver: zodResolver(step3Schema),
    defaultValues: { pricing_type: 'custom' },
  })

  function toggleCategory(id: string) {
    setSelectedCategories(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(c => c !== id)
        if (primaryCategory === id) setPrimaryCategory(next[0] ?? '')
        return next
      }
      const next = [...prev, id]
      if (!primaryCategory) setPrimaryCategory(id)
      return next
    })
  }

  async function validateAndNext() {
    let valid = false
    if (step === 0) valid = await form1.trigger()
    else if (step === 1) valid = await form2.trigger()
    else if (step === 2) { valid = selectedCategories.length > 0; if (!valid) toast.error('Select at least one category') }
    else if (step === 3) valid = await form3.trigger()

    if (valid) {
      setDir(1)
      setStep(s => s + 1)
    }
  }

  async function finish() {
    const valid = await form3.trigger()
    if (!valid) return

    const d1 = form1.getValues()
    const d2 = form2.getValues()
    const d3 = form3.getValues()

    setLoading(true)
    try {
      const res = await fetch('/api/v1/vendor/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_name: d1.business_name,
          tagline: d1.tagline,
          description: d1.description,
          city: d2.city,
          state: d2.state,
          pincode: d2.pincode,
          pricing_type: d3.pricing_type,
          base_price: d3.base_price,
          category_ids: selectedCategories,
          primary_category_id: primaryCategory,
        }),
      })

      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to create profile')
        return
      }

      toast.success('Profile created! Welcome to Event Sphere.')
      router.push('/vendor/dashboard')
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const isLastStep = step === STEPS.length - 1

  return (
    <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
      {/* Progress */}
      <div className="h-1.5 bg-muted">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      {/* Step tabs */}
      <div className="flex border-b">
        {STEPS.map((s, i) => (
          <div
            key={i}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors ${
              i === step ? 'text-primary border-b-2 border-primary' : i < step ? 'text-muted-foreground' : 'text-muted-foreground/50'
            }`}
          >
            <s.icon className="h-3.5 w-3.5 hidden sm:block" />
            <span className="hidden sm:inline">{s.title}</span>
            <span className="sm:hidden">{i + 1}</span>
          </div>
        ))}
      </div>

      <div className="px-6 py-8 min-h-[300px]">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {step === 0 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Business name *</Label>
                  <Input placeholder="e.g. Royal Moments Photography" {...form1.register('business_name')} error={form1.formState.errors.business_name?.message} />
                </div>
                <div className="space-y-2">
                  <Label>Tagline <span className="text-muted-foreground text-xs">(optional)</span></Label>
                  <Input placeholder="e.g. Capturing your most precious moments" {...form1.register('tagline')} />
                </div>
                <div className="space-y-2">
                  <Label>About your business *</Label>
                  <Textarea
                    rows={4}
                    placeholder="Describe your services, experience, and what makes you special..."
                    {...form1.register('description')}
                    error={form1.formState.errors.description?.message}
                  />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>City *</Label>
                    <Select value={form2.watch('city')} onValueChange={v => form2.setValue('city', v, { shouldValidate: true })}>
                      <SelectTrigger><SelectValue placeholder="Select city" /></SelectTrigger>
                      <SelectContent>
                        {INDIAN_CITIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form2.formState.errors.city && <p className="text-xs text-destructive">{form2.formState.errors.city.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>State *</Label>
                    <Select value={form2.watch('state')} onValueChange={v => form2.setValue('state', v, { shouldValidate: true })}>
                      <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                      <SelectContent>
                        {STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form2.formState.errors.state && <p className="text-xs text-destructive">{form2.formState.errors.state.message}</p>}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>PIN code <span className="text-muted-foreground text-xs">(optional)</span></Label>
                  <Input placeholder="e.g. 400001" maxLength={6} {...form2.register('pincode')} error={form2.formState.errors.pincode?.message} />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground mb-3">Select all that apply. The first one you select becomes your primary category.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto pr-1">
                  {categories.map(cat => {
                    const selected = selectedCategories.includes(cat.id)
                    const isPrimary = primaryCategory === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`relative p-3 rounded-xl border-2 text-xs font-medium text-left transition-all ${
                          selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                        }`}
                      >
                        <div className="text-lg mb-1">{cat.icon ?? '🏢'}</div>
                        <div>{cat.name}</div>
                        {isPrimary && <div className="text-[9px] text-primary mt-0.5">PRIMARY</div>}
                        {selected && !isPrimary && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setPrimaryCategory(cat.id) }}
                            className="text-[9px] text-muted-foreground mt-0.5 underline"
                          >
                            Set primary
                          </button>
                        )}
                      </button>
                    )
                  })}
                </div>
                {selectedCategories.length > 0 && (
                  <p className="text-xs text-primary">{selectedCategories.length} categor{selectedCategories.length === 1 ? 'y' : 'ies'} selected</p>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-3">
                  {PRICING_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => form3.setValue('pricing_type', opt.value as 'fixed' | 'hourly' | 'per_event' | 'custom' | 'package_only')}
                      className={`w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        form3.watch('pricing_type') === opt.value ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                      }`}
                    >
                      <div className={`mt-0.5 h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        form3.watch('pricing_type') === opt.value ? 'border-primary' : 'border-muted-foreground'
                      }`}>
                        {form3.watch('pricing_type') === opt.value && <div className="h-2 w-2 rounded-full bg-primary" />}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{opt.label}</div>
                        <div className="text-xs text-muted-foreground">{opt.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
                {form3.watch('pricing_type') !== 'custom' && form3.watch('pricing_type') !== 'package_only' && (
                  <div className="space-y-2">
                    <Label>Starting price (₹) <span className="text-muted-foreground text-xs">(optional)</span></Label>
                    <Input type="number" placeholder="e.g. 25000" {...form3.register('base_price')} />
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="px-6 pb-6 flex items-center justify-between border-t pt-4">
        <Button variant="ghost" onClick={() => { setDir(-1); setStep(s => s - 1) }} className={step === 0 ? 'invisible' : ''}>
          <ChevronLeft className="h-4 w-4 mr-1" />Back
        </Button>
        {isLastStep ? (
          <Button onClick={finish} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
            Create my profile
          </Button>
        ) : (
          <Button onClick={validateAndNext}>
            Continue <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        )}
      </div>
    </div>
  )
}
