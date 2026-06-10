import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createEventSchema } from '@/lib/validations/event'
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
      id, name, type, event_date, city, state, guest_count_estimate,
      total_budget, status, cover_image_url, created_at,
      event_workspaces (
        budget_utilization_pct, tasks_completion_pct,
        vendors_confirmed_count, overall_health_score
      )
    `, { count: 'exact' })
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .order('event_date', { ascending: true })
    .range(offset, offset + limit - 1)

  if (status) query = query.eq('status', status)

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
      guest_count_estimate: d.guest_count_estimate || null,
      total_budget: d.total_budget || null,
      description: d.description || null,
      status: 'planning',
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  // Seed budget categories if budget provided
  if (d.total_budget && d.total_budget > 0) {
    const allocation = getInitialBudgetAllocation(d.total_budget, d.type)

    const { data: categories } = await supabase
      .from('budget_categories')
      .select('id, name')

    if (categories) {
      const items = categories
        .filter((cat) => allocation[cat.name] !== undefined)
        .map((cat) => ({
          event_id: event.id,
          category_id: cat.id,
          name: cat.name,
          budgeted_amount: allocation[cat.name],
          actual_amount: 0,
        }))

      if (items.length > 0) {
        await supabase.from('budget_items').insert(items)
      }
    }
  }

  // The event_workspace is auto-created by the DB trigger on event insert
  // Fetch the created workspace id to include in response
  const { data: workspace } = await supabase
    .from('event_workspaces')
    .select('id')
    .eq('event_id', event.id)
    .single()

  return NextResponse.json(
    { success: true, data: { ...event, workspace_id: workspace?.id } },
    { status: 201 }
  )
}
