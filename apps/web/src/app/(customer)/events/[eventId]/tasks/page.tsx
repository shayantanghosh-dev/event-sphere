import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TasksManager } from '@/components/customer/tasks-manager'

export const metadata = { title: 'Tasks — Event Sphere' }

export default async function TasksPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase
    .from('events')
    .select('id, name')
    .eq('id', eventId)
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .single()

  if (!event) notFound()

  const { data: tasks } = await supabase
    .from('event_tasks')
    .select('*')
    .eq('event_id', eventId)
    .order('display_order')

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <p className="text-sm text-muted-foreground mt-1">{event.name}</p>
      </div>
      <TasksManager eventId={eventId} tasks={tasks ?? []} />
    </div>
  )
}
