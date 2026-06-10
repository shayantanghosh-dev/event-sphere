'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, ChevronLeft, Loader2, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn, EVENT_TYPES, INDIAN_CITIES } from '@/lib/utils'
import { createEventSchema } from '@/lib/validations/event'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type FormValues = z.infer<typeof createEventSchema>

const STEPS = [
  { id: 'type', title: 'What kind of event?', subtitle: 'Choose the type that best describes your event' },
  { id: 'details', title: 'Event details', subtitle: 'When and where is it happening?' },
  { id: 'budget', title: 'Budget & guests', subtitle: 'Help vendors give you accurate quotes' },
]

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir < 0 ? 60 : -60, opacity: 0 }),
}

export function CreateEventWizard() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [loading, setLoading] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: '',
      type: '',
      event_date: '',
      city: '',
      state: '',
      venue_name: '',
      guest_count_estimate: undefined,
      total_budget: undefined,
      description: '',
    },
  })

  const { watch, setValue, register, formState: { errors }, trigger } = form

  const eventType = watch('type')

  async function goNext() {
    const fieldsPerStep: (keyof FormValues)[][] = [
      ['type', 'name'],
      ['event_date', 'city'],
      [],
    ]
    const valid = await trigger(fieldsPerStep[step])
    if (!valid) return

    if (step < STEPS.length - 1) {
      setDirection(1)
      setStep((s) => s + 1)
    } else {
      await handleSubmit()
    }
  }

  function goBack() {
    setDirection(-1)
    setStep((s) => s - 1)
  }

  async function handleSubmit() {
    setLoading(true)
    try {
      const values = form.getValues()
      const res = await fetch('/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const json = await res.json()

      if (!res.ok || !json.success) {
        toast.error(json.error?.message ?? 'Failed to create event')
        return
      }

      toast.success('Event created! Your workspace is ready.')
      router.push(`/events/${json.data.id}/workspace`)
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
      {/* Progress */}
      <div className="px-6 pt-6">
        <div className="flex items-center gap-2 mb-6">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2 flex-1">
              <div className={cn(
                'h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 transition-colors',
                i < step ? 'bg-primary text-primary-foreground' :
                i === step ? 'bg-primary/15 text-primary ring-2 ring-primary' :
                'bg-muted text-muted-foreground'
              )}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn(
                  'h-0.5 flex-1 rounded transition-colors',
                  i < step ? 'bg-primary' : 'bg-border'
                )} />
              )}
            </div>
          ))}
        </div>
        <div className="mb-6">
          <h2 className="text-xl font-semibold">{STEPS[step].title}</h2>
          <p className="text-sm text-muted-foreground mt-1">{STEPS[step].subtitle}</p>
        </div>
      </div>

      <div className="px-6 pb-6 overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {step === 0 && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {EVENT_TYPES.map((et) => (
                    <button
                      key={et.value}
                      type="button"
                      onClick={() => setValue('type', et.value, { shouldValidate: true })}
                      className={cn(
                        'p-4 rounded-xl border-2 text-left transition-all hover:border-primary/50',
                        eventType === et.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border'
                      )}
                    >
                      <div className="text-2xl mb-1">{et.emoji}</div>
                      <div className="text-sm font-medium">{et.label}</div>
                    </button>
                  ))}
                </div>
                {errors.type && (
                  <p className="text-xs text-destructive">{errors.type.message}</p>
                )}

                <div className="space-y-2">
                  <Label htmlFor="name">Event name *</Label>
                  <Input
                    id="name"
                    placeholder={
                      eventType === 'wedding' ? "Priya & Rahul's Wedding" :
                      eventType === 'birthday' ? "Arjun's 30th Birthday" :
                      'Give your event a name'
                    }
                    {...register('name')}
                    error={errors.name?.message}
                  />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="event_date">Event date *</Label>
                  <Input
                    id="event_date"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    {...register('event_date')}
                    error={errors.event_date?.message}
                  />
                </div>

                <div className="space-y-2">
                  <Label>City *</Label>
                  <Select
                    value={watch('city') ?? ''}
                    onValueChange={(v) => setValue('city', v, { shouldValidate: true })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select city" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDIAN_CITIES.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.city && (
                    <p className="text-xs text-destructive">{errors.city.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="venue_name">Venue name (optional)</Label>
                  <Input
                    id="venue_name"
                    placeholder="e.g. The Leela Palace"
                    {...register('venue_name')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (optional)</Label>
                  <textarea
                    id="description"
                    rows={3}
                    placeholder="A brief description of your event..."
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    {...register('description')}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="guest_count_estimate">Expected guests</Label>
                  <Input
                    id="guest_count_estimate"
                    type="number"
                    placeholder="e.g. 200"
                    min={1}
                    {...register('guest_count_estimate', { valueAsNumber: true })}
                    error={errors.guest_count_estimate?.message}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="total_budget">Total budget (₹)</Label>
                  <Input
                    id="total_budget"
                    type="number"
                    placeholder="e.g. 1500000"
                    min={0}
                    {...register('total_budget', { valueAsNumber: true })}
                    error={errors.total_budget?.message}
                  />
                  <p className="text-xs text-muted-foreground">
                    This helps vendors tailor their proposals and helps you track spending
                  </p>
                </div>

                <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-sm">
                  <p className="font-medium text-primary mb-1">What happens next?</p>
                  <ul className="text-muted-foreground space-y-1 text-xs list-disc list-inside">
                    <li>Your event workspace is instantly created</li>
                    <li>Budget categories are auto-allocated based on event type</li>
                    <li>Browse and invite vendors directly from your workspace</li>
                  </ul>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="px-6 pb-6 flex items-center justify-between">
        <Button
          variant="outline"
          onClick={goBack}
          disabled={step === 0}
          className={step === 0 ? 'invisible' : ''}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back
        </Button>

        <Button onClick={goNext} disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : step === STEPS.length - 1 ? (
            <Check className="h-4 w-4 mr-2" />
          ) : (
            <ChevronRight className="h-4 w-4 mr-2" />
          )}
          {step === STEPS.length - 1 ? 'Create Event' : 'Continue'}
        </Button>
      </div>
    </div>
  )
}
