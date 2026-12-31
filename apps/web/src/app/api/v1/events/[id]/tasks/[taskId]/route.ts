import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const updateSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  description: z.string().max(1000).optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'skipped']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  due_date: z.string().nullable().optional(),
  category: z.string().max(100).optional(),
})

async function ownsTask(supabase: Awaited<ReturnType<typeof createClient>>, eventId: string, taskId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('event_tasks')
    .select('id, events!inner(customer_id)')
    .eq('id', taskId)
    .eq('event_id', eventId)
    .eq('events.customer_id', userId)
    .is('events.deleted_at', null)
    .single()
  return !!data
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  const { id, taskId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await ownsTask(supabase, id, taskId, user.id))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const updateData = {
    ...parsed.data,
    ...(parsed.data.status !== undefined
      ? { completed_at: parsed.data.status === 'done' ? new Date().toISOString() : null }
      : {}),
  }

  const { data, error } = await supabase
    .from('event_tasks')
    .update(updateData)
    .eq('id', taskId)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string; taskId: string }> }) {
  const { id, taskId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await ownsTask(supabase, id, taskId, user.id))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const { error } = await supabase.from('event_tasks').delete().eq('id', taskId)
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
