import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  category: z.string().max(100).optional(),
  estimated_amount: z.coerce.number().min(0).optional(),
  actual_amount: z.coerce.number().min(0).optional(),
  vendor_name: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
  status: z.enum(['planned','paid','cancelled','quoted','booked']).optional(),
})

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify ownership via workspace
  const { data: item } = await supabase
    .from('budget_items')
    .select('id, workspace_id, event_workspaces!inner(events!inner(customer_id))')
    .eq('id', itemId)
    .eq('event_id', id)
    .single()

  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const eventCustomerId = item.event_workspaces?.events?.customer_id
  if (eventCustomerId !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data, error } = await supabase
    .from('budget_items')
    .update(parsed.data)
    .eq('id', itemId)
    .select()
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: item } = await supabase
    .from('budget_items')
    .select('id, event_workspaces!inner(events!inner(customer_id))')
    .eq('id', itemId)
    .eq('event_id', id)
    .single()

  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const eventCustomerId = item.event_workspaces?.events?.customer_id
  if (eventCustomerId !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { error } = await supabase.from('budget_items').delete().eq('id', itemId)
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
