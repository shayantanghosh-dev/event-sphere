import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const taskSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().max(1000).optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'skipped']).default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  due_date: z.string().optional(),
  category: z.string().max(100).optional(),
})

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify event ownership
  const { data: event } = await supabase
    .from('events')
    .select('id')
    .eq('id', id)
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .single()

  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('event_tasks')
    .select('*')
    .eq('event_id', id)
    .order('display_order')

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: event } = await supabase
    .from('events')
    .select('id')
    .eq('id', id)
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .single()

  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json()
  const parsed = taskSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data: workspace } = await supabase
    .from('event_workspaces')
    .select('id')
    .eq('event_id', id)
    .single()
  if (!workspace) return NextResponse.json({ error: 'Event workspace not found' }, { status: 404 })

  const { count } = await supabase
    .from('event_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', id)

  const { data, error } = await supabase
    .from('event_tasks')
    .insert({ workspace_id: workspace.id, event_id: id, ...parsed.data, completed_at: parsed.data.status === 'done' ? new Date().toISOString() : null, display_order: (count ?? 0) + 1 })
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data }, { status: 201 })
}
