import type { Metadata } from 'next'
import Link from 'next/link'
import { Plus, Calendar, ArrowRight, TrendingUp } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency, getEventTypeLabel } from '@/lib/utils'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function CustomerDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: events }, { data: profile }, { data: recentMessages }] = await Promise.all([
    supabase
      .from('events')
      .select('*')
      .eq('customer_id', user!.id)
      .is('deleted_at', null)
      .neq('status', 'archived')
      .order('event_date', { ascending: true, nullsFirst: false })
      .limit(6),
    supabase.from('user_profiles').select('*').eq('id', user!.id).single(),
    supabase
      .from('conversations')
      .select('*, inquiries(*, vendor_profiles(business_name, logo_url, slug))')
      .eq('customer_id', user!.id)
      .order('last_message_at', { ascending: false })
      .limit(5),
  ])

  const upcomingEvents = events?.filter((e) => e.event_date && new Date(e.event_date) >= new Date()) ?? []
  const totalBudget = events?.reduce((sum, e) => sum + (e.budget_total ?? 0), 0) ?? 0

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Good morning, {profile?.data?.full_name?.split(' ')[0] ?? 'there'}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            {upcomingEvents.length > 0
              ? `You have ${upcomingEvents.length} upcoming event${upcomingEvents.length > 1 ? 's' : ''}`
              : 'Start planning your next event'}
          </p>
        </div>
        <Button asChild>
          <Link href="/events/new">
            <Plus className="h-4 w-4 mr-2" />
            New Event
          </Link>
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Events',
            value: events?.length ?? 0,
            icon: Calendar,
            color: 'text-blue-500',
            bg: 'bg-blue-50 dark:bg-blue-950/30',
          },
          {
            label: 'Upcoming',
            value: upcomingEvents.length,
            icon: TrendingUp,
            color: 'text-emerald-500',
            bg: 'bg-emerald-50 dark:bg-emerald-950/30',
          },
          {
            label: 'Total Budget',
            value: formatCurrency(totalBudget, 'INR', true),
            icon: () => <span className="text-lg">₹</span>,
            color: 'text-violet-500',
            bg: 'bg-violet-50 dark:bg-violet-950/30',
          },
          {
            label: 'Active Conversations',
            value: recentMessages?.length ?? 0,
            icon: () => <span className="text-lg">💬</span>,
            color: 'text-amber-500',
            bg: 'bg-amber-50 dark:bg-amber-950/30',
          },
        ].map((stat) => (
          <Card key={stat.label} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${stat.bg} ${stat.color} mb-3`}>
                <stat.icon className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Events */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Your Events</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/events">
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {events && events.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((event) => (
              <Link key={event.id} href={`/events/${event.id}/workspace`}>
                <Card className="card-hover cursor-pointer h-full">
                  {event.cover_image_url ? (
                    <div
                      className="h-32 bg-cover bg-center rounded-t-xl"
                      style={{ backgroundImage: `url(${event.cover_image_url})` }}
                    />
                  ) : (
                    <div className="h-32 brand-gradient rounded-t-xl flex items-center justify-center">
                      <span className="text-4xl">
                        {event.type === 'wedding' ? '💍'
                          : event.type === 'birthday' ? '🎂'
                          : event.type === 'conference' ? '🎤'
                          : '🎉'}
                      </span>
                    </div>
                  )}
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold line-clamp-1">{event.name}</h3>
                      <Badge
                        variant={
                          event.status === 'planning' ? 'brand'
                            : event.status === 'confirmed' ? 'success'
                            : event.status === 'completed' ? 'secondary'
                            : 'outline'
                        }
                        className="ml-2 shrink-0 text-xs"
                      >
                        {event.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {getEventTypeLabel(event.type)} · {event.city}
                    </p>
                    {event.event_date && (
                      <p className="text-xs font-medium text-primary">
                        📅 {formatDate(event.event_date)}
                      </p>
                    )}
                    {event.budget_total && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Budget: {formatCurrency(event.budget_total, 'INR', true)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}

            {/* Create new event card */}
            <Link href="/events/new">
              <Card className="card-hover cursor-pointer h-full border-dashed">
                <CardContent className="p-4 h-full flex flex-col items-center justify-center text-center min-h-[200px]">
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Plus className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="font-medium text-sm">Plan a new event</p>
                  <p className="text-xs text-muted-foreground mt-1">Get started in 2 minutes</p>
                </CardContent>
              </Card>
            </Link>
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center">
              <div className="text-5xl mb-4">🎉</div>
              <h3 className="font-semibold text-lg mb-2">Plan your first event</h3>
              <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
                Create an event workspace and start discovering vendors, managing your budget, and
                coordinating everything from one place.
              </p>
              <Button asChild>
                <Link href="/events/new">
                  <Plus className="h-4 w-4 mr-2" />
                  Create your first event
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recent messages */}
      {recentMessages && recentMessages.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg">Recent Messages</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/messages">
                View all <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="space-y-2">
            {recentMessages.map((conv: any) => (
              <Link key={conv.id} href={`/messages/${conv.id}`}>
                <div className="flex items-center gap-3 p-3 rounded-xl border hover:bg-muted/50 transition-colors">
                  <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-sm shrink-0">
                    {conv.inquiries?.vendor_profiles?.business_name?.[0] ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {conv.inquiries?.vendor_profiles?.business_name ?? 'Unknown Vendor'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {conv.last_message_preview ?? 'No messages yet'}
                    </p>
                  </div>
                  {conv.customer_unread > 0 && (
                    <Badge variant="default" className="h-5 w-5 p-0 flex items-center justify-center rounded-full text-xs">
                      {conv.customer_unread}
                    </Badge>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
