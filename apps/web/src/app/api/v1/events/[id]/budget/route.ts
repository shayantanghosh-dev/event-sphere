import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const budgetItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  budget_category_id: z.string().uuid().nullable().optional(),
  estimated_amount: z.number().finite().min(0).max(999999999),
  actual_amount: z.number().finite().min(0).max(999999999).nullable().optional(),
  description: z.string().max(200).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  status: z.enum(['planned','quoted','booked','paid','cancelled']).default('planned'),
}).strict()

async function getWorkspaceId(supabase: Awaited<ReturnType<typeof createClient>>, eventId: string, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('event_workspaces')
    .select('id, events!inner(customer_id)')
    .eq('event_id', eventId)
    .eq('events.customer_id', userId)
    .single()
  return data?.id ?? null
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const workspaceId = await getWorkspaceId(supabase, id, user.id)
  if (!workspaceId) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('budget_items')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at')

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const workspaceId = await getWorkspaceId(supabase, id, user.id)
  if (!workspaceId) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await request.json().catch(() => null)
  const parsed = budgetItemSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data, error } = await supabase
    .from('budget_items')
    .insert({ workspace_id: workspaceId, event_id: id, ...parsed.data })
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data }, { status: 201 })
}
