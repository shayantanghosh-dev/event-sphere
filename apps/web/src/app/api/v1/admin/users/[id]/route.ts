import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const updateSchema = z.object({
  is_suspended: z.boolean().optional(),
  is_active: z.boolean().optional(),
  suspension_reason: z.string().max(500).optional(),
})

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: adminProfile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (adminProfile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } },
      { status: 422 }
    )
  }

  const updateData: import('@/types/database').Database['public']['Tables']['user_profiles']['Update'] = {}
  if (parsed.data.is_suspended !== undefined) updateData.is_suspended = parsed.data.is_suspended
  if (parsed.data.is_active !== undefined) updateData.is_active = parsed.data.is_active
  if (parsed.data.suspension_reason) updateData.suspension_reason = parsed.data.suspension_reason

  const { data, error } = await supabase
    .from('user_profiles')
    .update(updateData)
    .eq('id', id)
    .select('id, full_name, is_suspended, is_active')
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}
