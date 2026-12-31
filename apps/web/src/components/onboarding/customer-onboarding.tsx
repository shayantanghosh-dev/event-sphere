'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Check, ChevronRight, ChevronLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { INDIAN_CITIES, EVENT_TYPES } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface CustomerOnboardingProps {
  userId: string
}

const STEPS = [
  { title: 'Where are you based?', subtitle: 'Helps us show vendors near you' },
  { title: 'What kind of events do you plan?', subtitle: 'Select all that apply' },
  { title: 'Your phone number', subtitle: 'For booking confirmations (optional)' },
]

const slide = {
  enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d < 0 ? 60 : -60, opacity: 0 }),
}

export function CustomerOnboarding({ userId }: CustomerOnboardingProps) {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [loading, setLoading] = useState(false)

  const [city, setCity] = useState('')
  const [eventTypes, setEventTypes] = useState<string[]>([])
  const [phone, setPhone] = useState('')

  function toggleEventType(val: string) {
    setEventTypes(prev =>
      prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]
    )
  }

  function goNext() {
    setDir(1)
    setStep(s => s + 1)
  }

  function goBack() {
    setDir(-1)
    setStep(s => s - 1)
  }

  async function finish() {
    setLoading(true)
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({
          city: city || null,
          phone: phone || null,
          onboarding_completed: true,
          onboarding_step: 3,
          preferences: { event_types: eventTypes },
        })
        .eq('id', userId)

      if (error) throw error
      toast.success('All set! Let\'s plan your first event.')
      router.push('/dashboard')
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
      {/* Progress bar */}
      <div className="h-1.5 bg-muted">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      <div className="px-6 py-8">
        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-6">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i <= step ? 'bg-primary flex-1' : 'bg-muted w-8'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="min-h-[240px]"
          >
            <h2 className="text-xl font-bold mb-1">{STEPS[step].title}</h2>
            <p className="text-sm text-muted-foreground mb-6">{STEPS[step].subtitle}</p>

            {step === 0 && (
              <div className="space-y-3">
                <Select value={city} onValueChange={setCity}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Select your city" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_CITIES.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {EVENT_TYPES.map(et => (
                  <button
                    key={et.value}
                    type="button"
                    onClick={() => toggleEventType(et.value)}
                    className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 text-xs font-medium transition-all ${
                      eventTypes.includes(et.value)
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <span className="text-xl">{et.emoji}</span>
                    {et.label}
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="h-12"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  We&apos;ll use this only for important booking notifications. You can always update it later.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-between mt-6 pt-4 border-t">
          <Button
            variant="ghost"
            onClick={step === 0 ? undefined : goBack}
            className={step === 0 ? 'invisible' : ''}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back
          </Button>

          {step < STEPS.length - 1 ? (
            <Button onClick={goNext}>
              Continue
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={finish} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
              Finish setup
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
