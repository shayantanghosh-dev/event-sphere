import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus, CalendarDays } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EventCard } from '@/components/customer/event-card'

export const metadata = { title: 'My Events — Event Sphere' }

async function EventsList() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: events } = await supabase
    .from('events')
    .select(`
      id, name, type, event_date, city, state, guest_count,
      budget_total, status, cover_image_url, created_at,
      event_workspaces (
        budget_utilization_pct, tasks_completion_pct, vendors_confirmed_count,
        overall_health_score
      )
    `)
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .order('event_date', { ascending: true })

  if (!events || events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
          <CalendarDays className="h-10 w-10 text-primary/50" />
        </div>
        <h2 className="text-xl font-semibold mb-2">No events yet</h2>
        <p className="text-muted-foreground mb-8 max-w-sm">
          Start planning your dream event. Create your first event and unlock your personal workspace.
        </p>
        <Button asChild size="lg">
          <Link href="/events/new">
            <Plus className="h-5 w-5 mr-2" />
            Create your first event
          </Link>
        </Button>
      </div>
    )
  }

  const upcoming = events.filter(
    (e) => e.status !== 'completed' && e.status !== 'cancelled'
  )
  const past = events.filter(
    (e) => e.status === 'completed' || e.status === 'cancelled'
  )

  return (
    <div className="space-y-8">
      {upcoming.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-4">
            Upcoming ({upcoming.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcoming.map((event) => (
              <EventCard key={event.id} event={{...event, event_workspaces: event.event_workspaces ? [event.event_workspaces].flat() : []}} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-4">
            Past events ({past.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {past.map((event) => (
              <EventCard key={event.id} event={{...event, event_workspaces: event.event_workspaces ? [event.event_workspaces].flat() : []}} isPast />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default function EventsPage() {
  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">My Events</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage and plan all your events</p>
        </div>
        <Button asChild>
          <Link href="/events/new">
            <Plus className="h-4 w-4 mr-2" />
            New Event
          </Link>
        </Button>
      </div>

      <Suspense fallback={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      }>
        <EventsList />
      </Suspense>
    </div>
  )
}
