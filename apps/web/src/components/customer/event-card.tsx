'use client'

import Link from 'next/link'
import { CalendarDays, MapPin, Users, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDate, getEventTypeLabel, formatCurrency, cn } from '@/lib/utils'

interface EventCardProps {
  event: {
    id: string
    name: string
    type: string
    event_date: string | null
    city: string | null
    state: string | null
    guest_count: number | null
    budget_total: number | null
    status: string
    cover_image_url: string | null
    event_workspaces?: ({
      budget_utilization_pct?: number | null
      tasks_completion_pct?: number | null
      vendors_confirmed?: number | null
      vendors_confirmed_count?: number | null
      overall_health_score?: number | null
      tasks_completed?: number | null
      tasks_total?: number | null
    } | Array<{ budget_utilization_pct?: number | null; tasks_completion_pct?: number | null; vendors_confirmed_count?: number | null; overall_health_score?: number | null }>) | null
  }
  isPast?: boolean
}

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'destructive' | 'secondary' }> = {
  draft: { label: 'Draft', variant: 'secondary' },
  planning: { label: 'Planning', variant: 'default' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  completed: { label: 'Completed', variant: 'secondary' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
}

export function EventCard({ event, isPast }: EventCardProps) {
  const workspace = Array.isArray(event.event_workspaces) ? event.event_workspaces[0] : event.event_workspaces
  const statusConfig = STATUS_CONFIG[event.status] ?? STATUS_CONFIG.draft
  const healthScore = workspace?.overall_health_score ?? 0

  const healthColor =
    healthScore >= 80
      ? 'text-emerald-600 bg-emerald-50'
      : healthScore >= 60
        ? 'text-amber-600 bg-amber-50'
        : 'text-red-600 bg-red-50'

  return (
    <Link href={`/events/${event.id}/workspace`}>
      <div className={cn(
        'rounded-2xl border bg-card overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200',
        isPast && 'opacity-70'
      )}>
        {/* Cover */}
        <div className="relative h-28 bg-gradient-to-br from-primary/20 to-primary/5">
          {event.cover_image_url ? (
            <img
              src={event.cover_image_url}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-4xl opacity-30">
                {event.type === 'wedding' ? '💍' :
                 event.type === 'birthday' ? '🎂' :
                 event.type === 'corporate' ? '💼' : '🎉'}
              </span>
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-1.5">
            <Badge variant={statusConfig.variant} className="text-xs shadow">
              {statusConfig.label}
            </Badge>
          </div>
          {workspace && healthScore > 0 && !isPast && (
            <div className={cn('absolute top-3 right-3 text-xs font-semibold px-2 py-0.5 rounded-full shadow', healthColor)}>
              {healthScore}% ready
            </div>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-semibold truncate">{event.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{getEventTypeLabel(event.type)}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            {event.event_date && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                <span>{formatDate(event.event_date)}</span>
              </div>
            )}
            {event.city && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{event.city}{event.state ? `, ${event.state}` : ''}</span>
              </div>
            )}
            {event.guest_count && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>{event.guest_count.toLocaleString()} guests</span>
              </div>
            )}
          </div>

          {workspace && !isPast && (
            <div className="pt-2 border-t grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs font-semibold">{workspace.tasks_completion_pct ?? 0}%</div>
                <div className="text-[10px] text-muted-foreground">Tasks</div>
              </div>
              <div>
                <div className="text-xs font-semibold">{workspace.budget_utilization_pct ?? 0}%</div>
                <div className="text-[10px] text-muted-foreground">Budget</div>
              </div>
              <div>
                <div className="text-xs font-semibold">{workspace.vendors_confirmed_count ?? 0}</div>
                <div className="text-[10px] text-muted-foreground">Vendors</div>
              </div>
            </div>
          )}

          {event.budget_total && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
              <TrendingUp className="h-3 w-3" />
              <span>Budget: {formatCurrency(event.budget_total, 'INR', true)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
