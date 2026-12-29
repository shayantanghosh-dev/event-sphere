import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createEventSchema } from '@/lib/validations/event'
import { z } from 'zod'
import { getInitialBudgetAllocation } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20', 10), 50)
  const offset = (page - 1) * limit

  let query = supabase
    .from('events')
    .select(`
      id, name, type, event_date, city, state, guest_count,
      budget_total, status, cover_image_url, created_at,
      event_workspaces (
        budget_utilization_pct, tasks_completion_pct,
        vendors_confirmed_count, overall_health_score
      )
    `, { count: 'exact' })
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .order('event_date', { ascending: true })
    .range(offset, offset + limit - 1)

  if (status) {
    const validated = z.enum(['planning', 'confirmed', 'completed', 'cancelled', 'archived']).safeParse(status)
    if (!validated.success) return NextResponse.json({ error: 'Invalid event status' }, { status: 400 })
    query = query.eq('status', validated.data)
  }

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    data,
    meta: { page, limit, total: count ?? 0, total_pages: Math.ceil((count ?? 0) / limit) },
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = createEventSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const d = parsed.data

  const { data: event, error } = await supabase
    .from('events')
    .insert({
      customer_id: user.id,
      name: d.name,
      type: d.type,
      event_date: d.event_date || null,
      city: d.city,
      state: d.state || null,
      venue_name: d.venue_name || null,
      guest_count: d.guest_count || null,
      budget_total: d.budget_total || null,
      description: d.description || null,
      status: 'planning',
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  // Seed budget categories if budget provided
  if (d.budget_total && d.budget_total > 0) {
    // Fetch workspace_id (auto-created by trigger)
    const { data: workspace } = await supabase
      .from('event_workspaces')
      .select('id')
      .eq('event_id', event.id)
      .single()

    if (workspace) {
      const allocation = getInitialBudgetAllocation(d.budget_total, d.type)

      const { data: categories } = await supabase
        .from('budget_categories')
        .select('id, name')

      if (categories) {
        const items = categories
          .filter((cat) => allocation[cat.name] !== undefined)
          .map((cat) => ({
            workspace_id: workspace.id,
            event_id: event.id,
            budget_category_id: cat.id,
            name: cat.name,
            estimated_amount: allocation[cat.name],
            actual_amount: 0,
          }))

        if (items.length > 0) {
          await supabase.from('budget_items').insert(items)

          await supabase
            .from('event_workspaces')
            .update({ budget_allocated: true })
            .eq('id', workspace.id)
        }
      }
    }
  }

  // Fetch workspace id (auto-created by trigger)
  const { data: finalWorkspace } = await supabase
    .from('event_workspaces')
    .select('id')
    .eq('event_id', event.id)
    .single()

  return NextResponse.json(
    { success: true, data: { ...event, workspace_id: finalWorkspace?.id } },
    { status: 201 }
  )
}
