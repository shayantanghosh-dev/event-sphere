import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar, MapPin, Users, Wallet, CheckSquare, MessageSquare,
  Building2, StickyNote, BarChart3, Clock, ArrowRight,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { formatDate, formatCurrency, getEventTypeLabel } from '@/lib/utils'
import { WorkspaceAIHealth } from '@/components/customer/workspace-ai-health'

interface Props {
  params: Promise<{ eventId: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: event } = await supabase.from('events').select('name').eq('id', eventId).single()
  return { title: event?.name ?? 'Event Workspace' }
}

export default async function EventWorkspacePage({ params }: Props) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [
    { data: event },
    { data: workspace },
    { data: tasks },
    { data: budgetItems },
    { data: inquiries },
    { data: shortlists },
  ] = await Promise.all([
    supabase.from('events').select('*').eq('id', eventId).eq('customer_id', user!.id).is('deleted_at', null).single(),
    supabase.from('event_workspaces').select('*').eq('event_id', eventId).single(),
    supabase.from('event_tasks').select('*').eq('event_id', eventId).order('display_order'),
    supabase.from('budget_items').select('*').eq('event_id', eventId),
    supabase
      .from('inquiries')
      .select('*, vendor_profiles(business_name, logo_url, slug)')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('event_vendor_shortlists')
      .select('*, vendor_profiles(business_name, logo_url, avg_rating, city, verification_badge)')
      .eq('event_id', eventId)
      .limit(6),
  ])

  if (!event) notFound()

  // Budget calculations
  const totalBudget = event.budget_total ?? 0
  const estimatedSpend = budgetItems?.reduce((sum, i) => sum + (i.estimated_amount ?? 0), 0) ?? 0
  const actualSpend = budgetItems?.reduce((sum, i) => sum + (i.actual_amount ?? 0), 0) ?? 0
  const budgetUsedPct = totalBudget > 0 ? Math.min((estimatedSpend / totalBudget) * 100, 100) : 0

  // Task stats
  const totalTasks = tasks?.length ?? 0
  const doneTasks = tasks?.filter((t) => t.status === 'done').length ?? 0
  const taskPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

  const pendingTasks = tasks?.filter((t) => t.status !== 'done' && t.status !== 'skipped').slice(0, 4) ?? []

  const workspaceNavItems = [
    { href: `/events/${eventId}/workspace`, label: 'Overview', icon: BarChart3 },
    { href: `/events/${eventId}/vendors`, label: 'Find Vendors', icon: Building2 },
    { href: `/events/${eventId}/shortlist`, label: 'My Vendors', icon: CheckSquare },
    { href: `/events/${eventId}/inquiries`, label: 'Inquiries', icon: MessageSquare },
    { href: `/events/${eventId}/budget`, label: 'Budget', icon: Wallet },
    { href: `/events/${eventId}/tasks`, label: 'Tasks', icon: CheckSquare },
    { href: `/events/${eventId}/notes`, label: 'Notes', icon: StickyNote },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Event header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <Link href="/events" className="hover:text-foreground">Events</Link>
            <span>/</span>
            <span className="text-foreground font-medium">{event.name}</span>
          </div>
          <h1 className="text-2xl font-bold">{event.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
            <span>{getEventTypeLabel(event.type)}</span>
            {event.event_date && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(event.event_date)}
              </span>
            )}
            {event.city && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {event.city}
              </span>
            )}
            {event.guest_count && (
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {event.guest_count} guests
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant={
              event.status === 'planning' ? 'brand'
                : event.status === 'confirmed' ? 'success'
                : event.status === 'completed' ? 'secondary'
                : 'outline'
            }
          >
            {event.status}
          </Badge>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/events/${eventId}/edit`}>Edit Event</Link>
          </Button>
        </div>
      </div>

      {/* Workspace navigation tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 border-b scrollbar-thin">
        {workspaceNavItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted whitespace-nowrap transition-colors"
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </Link>
        ))}
      </div>

      {/* AI Health Score (optional, dismissible) */}
      <WorkspaceAIHealth
        eventId={eventId}
        healthScore={event.ai_health_score}
        totalTasks={totalTasks}
        doneTasks={doneTasks}
        shortlistedVendors={shortlists?.length ?? 0}
        budgetAllocated={estimatedSpend > 0}
      />

      {/* Progress overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Budget progress */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Wallet className="h-4 w-4 text-violet-500" />
                Budget
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href={`/events/${eventId}/budget`}>Manage</Link>
              </Button>
            </div>
            {totalBudget > 0 ? (
              <>
                <div className="text-2xl font-bold mb-1">
                  {formatCurrency(estimatedSpend, 'INR', true)}
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  of {formatCurrency(totalBudget, 'INR', true)} budget planned
                </p>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${budgetUsedPct}%`,
                      background: budgetUsedPct > 90
                        ? 'hsl(0 84.2% 60.2%)'
                        : budgetUsedPct > 70
                        ? 'hsl(43.3 96.4% 56.3%)'
                        : 'hsl(160.1 84.1% 39.4%)',
                    }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{Math.round(budgetUsedPct)}% allocated</p>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                <p>No budget set</p>
                <Button variant="link" size="sm" className="p-0 h-auto text-xs mt-1" asChild>
                  <Link href={`/events/${eventId}/budget`}>Set budget →</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Task progress */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CheckSquare className="h-4 w-4 text-emerald-500" />
                Tasks
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href={`/events/${eventId}/tasks`}>Manage</Link>
              </Button>
            </div>
            {totalTasks > 0 ? (
              <>
                <div className="text-2xl font-bold mb-1">{taskPct}%</div>
                <p className="text-xs text-muted-foreground mb-3">
                  {doneTasks} of {totalTasks} tasks completed
                </p>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${taskPct}%` }}
                  />
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                <p>No tasks yet</p>
                <Button variant="link" size="sm" className="p-0 h-auto text-xs mt-1" asChild>
                  <Link href={`/events/${eventId}/tasks`}>Add tasks →</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Vendor progress */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Building2 className="h-4 w-4 text-blue-500" />
                Vendors
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href={`/events/${eventId}/vendors`}>Browse</Link>
              </Button>
            </div>
            <div className="text-2xl font-bold mb-1">{shortlists?.length ?? 0}</div>
            <p className="text-xs text-muted-foreground mb-3">vendors shortlisted</p>
            <div className="flex gap-1 flex-wrap">
              {shortlists?.slice(0, 3).map((s: any) => (
                <Badge key={s.id} variant="outline" className="text-xs">
                  {s.vendor_profiles?.business_name?.split(' ').slice(0, 2).join(' ')}
                </Badge>
              ))}
              {(shortlists?.length ?? 0) > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{(shortlists?.length ?? 0) - 3}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending tasks */}
      {pendingTasks.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Upcoming Tasks</CardTitle>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href={`/events/${eventId}/tasks`}>
                  View all <ArrowRight className="ml-1 h-3 w-3" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pendingTasks.map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                  <div
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      task.priority === 'urgent' ? 'bg-red-500'
                        : task.priority === 'high' ? 'bg-amber-500'
                        : task.priority === 'medium' ? 'bg-blue-500'
                        : 'bg-muted-foreground'
                    }`}
                  />
                  <span className="text-sm flex-1">{task.title}</span>
                  {task.due_date && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(task.due_date, { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent inquiries */}
      {inquiries && inquiries.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recent Inquiries</CardTitle>
              <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                <Link href={`/events/${eventId}/inquiries`}>
                  View all <ArrowRight className="ml-1 h-3 w-3" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {inquiries.map((inquiry: any) => (
                <Link
                  key={inquiry.id}
                  href={`/events/${eventId}/inquiries/${inquiry.id}`}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium shrink-0">
                    {inquiry.vendor_profiles?.business_name?.[0] ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {inquiry.vendor_profiles?.business_name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{inquiry.subject}</p>
                  </div>
                  <Badge
                    variant={
                      inquiry.status === 'accepted' ? 'success'
                        : inquiry.status === 'rejected' ? 'destructive'
                        : inquiry.status === 'responded' ? 'brand'
                        : 'outline'
                    }
                    className="text-xs shrink-0"
                  >
                    {inquiry.status}
                  </Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions when no inquiries */}
      {(!inquiries || inquiries.length === 0) && (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center">
            <div className="text-4xl mb-3">🔍</div>
            <h3 className="font-medium mb-2">Start finding vendors</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Browse verified vendors and send inquiries to get quotations
            </p>
            <Button asChild>
              <Link href={`/events/${eventId}/vendors`}>
                <Building2 className="h-4 w-4 mr-2" />
                Browse Vendors
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
