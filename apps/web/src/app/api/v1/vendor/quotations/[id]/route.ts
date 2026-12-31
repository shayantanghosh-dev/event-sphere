import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const statusUpdateSchema = z.object({
  status: z.enum(['sent', 'withdrawn']),
})

async function getVendorId(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', userId)
    .single()
  return data?.id ?? null
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('quotations')
    .select(`
      *,
      inquiries (id, subject, events (id, name, type, event_date)),
      vendor_profiles (id, business_name, logo_url, city, state)
    `)
    .eq('id', id)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Access check
  const vendorId = await getVendorId(supabase, user.id)
  const isVendor = vendorId && data.vendor_id === vendorId
  const isCustomer = data.customer_id === user.id

  if (!isVendor && !isCustomer) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({ success: true, data })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const parsed = statusUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ error: 'Invalid quotation status' }, { status: 422 })
  const { data, error } = await supabase.rpc('transition_vendor_quotation', { p_id: id, p_action: parsed.data.status === 'sent' ? 'send' : 'withdraw' })
  if (error) return NextResponse.json({ success: false, error: 'Unable to update quotation status' }, { status: error.code === '42501' ? 404 : error.code === '22023' ? 409 : 500 })
  return NextResponse.json({ success: true, data })
}
