import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const updateSchema = z.object({
  verification_status: z.enum(['pending', 'verified', 'rejected']).optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  rejection_reason: z.string().max(500).optional(),
})

async function requireAdmin(supabase: any, userId: string): Promise<boolean> {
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

  const updateData: Record<string, unknown> = {}
  if (parsed.data.verification_status !== undefined) {
    updateData.verification_status = parsed.data.verification_status
    if (parsed.data.verification_status === 'verified') {
      updateData.verification_badge = true
      updateData.verified_at = new Date().toISOString()
    } else if (parsed.data.verification_status === 'rejected') {
      updateData.verification_badge = false
    }
  }
  if (parsed.data.is_active !== undefined) updateData.is_active = parsed.data.is_active
  if (parsed.data.is_featured !== undefined) updateData.is_featured = parsed.data.is_featured
  if (parsed.data.rejection_reason) updateData.rejection_reason = parsed.data.rejection_reason

  const { data, error } = await supabase
    .from('vendor_profiles')
    .update(updateData)
    .eq('id', id)
    .select('id, user_id, verification_status, is_active')
    .single()

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 })

  // Notify vendor
  if (parsed.data.verification_status) {
    const notifMap: Record<string, { title: string; body: string; type: string }> = {
      verified: { title: 'Profile verified!', body: 'Your profile has been verified. Clients can now find you.', type: 'profile_verified' },
      rejected: { title: 'Verification rejected', body: parsed.data.rejection_reason ?? 'Your verification was not approved.', type: 'profile_rejected' },
    }
    const notif = notifMap[parsed.data.verification_status]
    if (notif && data.user_id) {
      await supabase.from('notifications').insert({
        user_id: data.user_id,
        type: notif.type,
        title: notif.title,
        body: notif.body,
        resource_type: 'vendor_profile',
        resource_id: id,
        action_url: '/vendor/profile',
      })
    }
  }

  return NextResponse.json({ success: true, data })
}
