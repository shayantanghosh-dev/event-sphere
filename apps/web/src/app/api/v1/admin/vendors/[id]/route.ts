import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const updateSchema = z.object({
  is_verified: z.boolean().optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
})

async function requireAdmin(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', userId)
    .single()
  return data?.role === 'admin'
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await requireAdmin(supabase, user.id))) {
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

  const updateData = {
    ...parsed.data,
    verification_badge: parsed.data.is_verified === undefined ? undefined : parsed.data.is_verified ? 'basic' as const : 'none' as const,
  }

  const { data, error } = await supabase
    .from('vendor_profiles')
    .update(updateData)
    .eq('id', id)
    .select('id, user_id, is_verified, is_active')
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // Verification state is persisted in the vendor profile, not a separate fabricated status.
  return NextResponse.json({ success: true, data })
}
