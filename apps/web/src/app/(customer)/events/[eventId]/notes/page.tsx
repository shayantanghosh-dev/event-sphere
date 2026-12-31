import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NotesManager } from '@/components/customer/notes-manager'

export const metadata = { title: 'Notes — Event Sphere' }

export default async function NotesPage({ params }: { params: Promise<{ eventId: string }> }) {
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

  const { data: workspace } = await supabase
    .from('event_workspaces')
    .select('id')
    .eq('event_id', eventId)
    .single()

  const { data: notes } = workspace ? await supabase
    .from('event_notes')
    .select('*')
    .eq('workspace_id', workspace.id)
    .order('is_pinned', { ascending: false })
    .order('updated_at', { ascending: false }) : { data: [] }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Notes</h1>
        <p className="text-sm text-muted-foreground mt-1">{event.name}</p>
      </div>
      <NotesManager eventId={eventId} notes={notes ?? []} />
    </div>
  )
}
