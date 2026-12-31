'use client'

import { useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface AvailabilityRecord {
  date: string
  status: 'available' | 'blocked' | 'booked' | 'tentative'
  note?: string | null
}

interface Props {
  initialData: AvailabilityRecord[]
}

const STATUS_COLORS = {
  available: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300',
  blocked: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300',
  tentative: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300',
  booked: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300',
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

function formatDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function VendorAvailabilityCalendar({ initialData }: Props) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [availability, setAvailability] = useState<Map<string, AvailabilityRecord>>(
    () => new Map(initialData.map(r => [r.date, r]))
  )
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [activeStatus, setActiveStatus] = useState<'available' | 'blocked' | null>(null)

  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
    setSelectedDates(new Set())
  }

  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
    setSelectedDates(new Set())
  }

  function toggleDate(date: string) {
    const record = availability.get(date)
    if (record?.status === 'booked') return // Cannot modify booked dates

    setSelectedDates(prev => {
      const next = new Set(prev)
      if (next.has(date)) next.delete(date)
      else next.add(date)
      return next
    })
  }

  const applyStatus = useCallback(async (status: 'available' | 'blocked') => {
    if (selectedDates.size === 0) {
      toast.error('Select dates first')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/v1/vendor/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dates: Array.from(selectedDates), status }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        toast.error('Failed to save')
        return
      }
      setAvailability(prev => {
        const next = new Map(prev)
        for (const date of selectedDates) {
          next.set(date, { date, status })
        }
        return next
      })
      setSelectedDates(new Set())
      toast.success(`${selectedDates.size} date(s) marked as ${status}`)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }, [selectedDates])

  async function clearSelected() {
    if (selectedDates.size === 0) return
    setSaving(true)
    try {
      const res = await fetch('/api/v1/vendor/availability', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dates: Array.from(selectedDates) }),
      })
      if (res.ok) {
        setAvailability(prev => {
          const next = new Map(prev)
          for (const date of selectedDates) next.delete(date)
          return next
        })
        setSelectedDates(new Set())
        toast.success('Cleared')
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  const monthName = new Date(year, month).toLocaleString('en-IN', { month: 'long', year: 'numeric' })
  const todayStr = formatDate(today.getFullYear(), today.getMonth(), today.getDate())

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        {(['available', 'blocked', 'booked', 'tentative'] as const).map(s => (
          <div key={s} className="flex items-center gap-1.5">
            <div className={cn('w-3 h-3 rounded border', STATUS_COLORS[s])} />
            <span className="text-muted-foreground capitalize">{s}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded border-2 border-primary" />
          <span className="text-muted-foreground">Selected</span>
        </div>
      </div>

      {/* Calendar */}
      <div className="border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-muted/50">
          <Button variant="ghost" size="icon-sm" aria-label="Previous month" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <h3 className="font-semibold text-sm">{monthName}</h3>
          <Button variant="ghost" size="icon-sm" aria-label="Next month" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>

        <div className="grid grid-cols-7 border-b">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="text-center text-xs text-muted-foreground py-2 font-medium">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="border-r border-b p-1 min-h-[48px]" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1
            const date = formatDate(year, month, day)
            const record = availability.get(date)
            const isSelected = selectedDates.has(date)
            const isToday = date === todayStr
            const isPast = date < todayStr
            const isBooked = record?.status === 'booked'

            return (
              <button
                key={day}
                type="button"
                aria-label={`${date}, ${record?.status ?? "not set"}`}
                aria-pressed={isSelected}
                disabled={isPast || isBooked}
                onClick={() => toggleDate(date)}
                className={cn(
                  'border-r border-b p-1 min-h-[48px] text-left transition-colors relative',
                  isPast ? 'opacity-40 cursor-not-allowed' : 'hover:bg-muted/50 cursor-pointer',
                  isSelected && 'ring-2 ring-inset ring-primary',
                  record && STATUS_COLORS[record.status],
                  !record && !isPast && 'bg-background',
                )}
              >
                <span className={cn('text-xs font-medium', isToday && 'underline')}>{day}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm text-muted-foreground">
          {selectedDates.size > 0 ? `${selectedDates.size} date(s) selected` : 'Click dates to select'}
        </span>
        <div className="flex gap-2 ml-auto flex-wrap">
          {selectedDates.size > 0 && (
            <>
              <Button size="sm" variant="outline" onClick={clearSelected} disabled={saving}>
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                Clear
              </Button>
              <Button size="sm" variant="outline" className="text-rose-600 border-rose-200 hover:bg-rose-50" onClick={() => applyStatus('blocked')} disabled={saving}>
                Mark Blocked
              </Button>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => applyStatus('available')} disabled={saving}>
                Mark Available
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
