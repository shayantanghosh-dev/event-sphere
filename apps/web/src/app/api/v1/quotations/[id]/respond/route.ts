import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({ action: z.enum(['accept', 'reject']), rejection_reason: z.string().max(500).optional() })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!z.string().uuid().safeParse(id).success || !parsed.success) return NextResponse.json({ error: 'Invalid quotation response' }, { status: 422 })
  const { data, error } = await supabase.rpc('respond_to_quotation', { p_id: id, p_action: parsed.data.action })
  if (error) {
    const status = error.code === '42501' ? 404 : error.code === '22023' || error.code === '23505' ? 409 : 500
    return NextResponse.json({ success: false, error: status === 500 ? 'Unable to respond to quotation' : 'Quotation is unavailable or no longer open' }, { status })
  }
  return NextResponse.json({ success: true, data })
}
