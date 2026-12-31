import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const respondSchema = z.object({
  action: z.enum(['accept', 'reject']),
  rejection_reason: z.string().max(500).optional(),
})

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = respondSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const { data, error } = await supabase.rpc('respond_to_quotation', {
    p_quotation_id: id, p_action: parsed.data.action,
  })
  if (error) {
    const status = error.code === 'P0002' ? 404 : error.code === '42501' ? 403 : error.code === '23514' ? 409 : 500
    return NextResponse.json({ success: false, error: status === 500 ? 'Unable to respond to quotation' : error.message }, { status })
  }
  return NextResponse.json({ success: true, data })
}
