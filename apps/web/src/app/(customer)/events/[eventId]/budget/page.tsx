import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BudgetManager } from '@/components/customer/budget-manager'

export const metadata = { title: 'Budget — EventNest' }

export default async function BudgetPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase
    .from('events')
    .select('id, name, budget_total')
    .eq('id', eventId)
    .eq('customer_id', user.id)
    .is('deleted_at', null)
    .single()

  if (!event) notFound()

  const { data: items } = await supabase
    .from('budget_items')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at')

  const { data: categories } = await supabase.from('budget_categories').select('id, name').order('name')

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Budget</h1>
        <p className="text-sm text-muted-foreground mt-1">{event.name}</p>
      </div>
      <BudgetManager eventId={eventId} totalBudget={event.budget_total ?? 0} items={items ?? []} categories={categories ?? []} />
    </div>
  )
}
