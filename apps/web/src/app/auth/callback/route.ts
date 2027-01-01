import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { roleHome, safeRedirectPath } from '@/lib/auth/routing'

export async function GET(request: Request) {
  const url = new URL(request.url)
  if(process.env.EVENT_SPHERE_BACKEND==='atlas')return NextResponse.redirect(new URL('/login',url.origin))
  const code = url.searchParams.get('code')
  const next = safeRedirectPath(url.searchParams.get('next'), url.origin)
  function go(path: string) { return NextResponse.redirect(new URL(path, url.origin)) }
  if (!code) return go('/login?error=auth_callback')
  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) return go('/login?error=auth_callback')
  if (next === '/reset-password') return go(next)

  const { data: profile } = await supabase.from('user_profiles')
    .select('role, onboarding_completed, is_active, is_suspended, deleted_at')
    .eq('id', data.user.id).single()
  if (!profile || !profile.is_active || profile.is_suspended || profile.deleted_at) return go('/suspended')
  if (profile.role === 'admin') return go('/admin')
  if (!profile.onboarding_completed) return go('/onboarding')
  return go(roleHome(profile.role))
}
