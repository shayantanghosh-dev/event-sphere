import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const updateSchema = z.object({
  title: z.string().max(200).nullable().optional(),
  content: z.string().min(1).max(10000).optional(),
  color: z.enum(['default','yellow','blue','green','pink']).optional(),
  is_pinned: z.boolean().optional(),
})

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; noteId: string }> }) {
  const { id, noteId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: note } = await supabase
    .from('event_notes')
    .select('id, tags, author_id, event_workspaces!inner(events!inner(customer_id))')
    .eq('id', noteId)
    .eq('event_id', id)
    .single()

  if (!note) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const customerIdCheck = (note as any).event_workspaces?.events?.customer_id
  if (note.author_id !== user.id && customerIdCheck !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { color, ...fields } = parsed.data
  const tags = color ? [...note.tags.filter(t => !t.startsWith('color:')), `color:${color}`] : undefined
  const { data, error } = await supabase
    .from('event_notes')
    .update({ ...fields, ...(tags ? { tags } : {}) })
    .eq('id', noteId)
    .eq('event_id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string; noteId: string }> }) {
  const { id, noteId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: note } = await supabase
    .from('event_notes')
    .select('id, author_id')
    .eq('id', noteId)
    .eq('event_id', id)
    .single()

  if (!note || note.author_id !== user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const { error } = await supabase.from('event_notes').delete().eq('id', noteId)
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
