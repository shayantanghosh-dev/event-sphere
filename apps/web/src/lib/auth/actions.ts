'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { registerSchema, loginSchema } from '@/lib/validations/auth'
import type { RegisterInput, LoginInput } from '@/lib/validations/auth'

export async function signUp(data: RegisterInput) {
  const parsed = registerSchema.safeParse(data)
  if (!parsed.success) return { error: 'Invalid registration details.' }
  data = parsed.data
  const supabase = await createClient()

  const { error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        full_name: data.full_name,
        role: data.role,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true, message: 'Check your email to confirm your account.' }
}

export async function signIn(data: LoginInput) {
  const parsed = loginSchema.safeParse(data)
  if (!parsed.success) return { error: 'Invalid credentials.' }
  data = parsed.data
  const supabase = await createClient()

  const { error, data: authData } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  })

  if (error) {
    return { error: error.message }
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, onboarding_completed, is_suspended, is_active, deleted_at')
    .eq('id', authData.user.id)
    .single()

  if (!profile || profile.is_suspended || !profile.is_active || profile.deleted_at) {
    await supabase.auth.signOut()
    return { error: 'Your account has been suspended. Contact support.' }
  }

  if (profile.role === 'admin') redirect('/admin')

  if (!profile.onboarding_completed) {
    redirect('/onboarding')
  }

  if (profile?.role === 'vendor') {
    redirect('/vendor/dashboard')
  }

  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function signInWithGoogle() {
  if (process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED !== 'true') return { error: 'Google sign-in is not configured.' }
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  })

  if (error) {
    return { error: error.message }
  }

  redirect(data.url)
}

export async function resetPassword(email: string) {
  const supabase = await createClient()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

export async function updatePassword(password: string) {
  if (typeof password !== 'string' || password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) return { error: 'Choose at least 8 characters with an uppercase letter and a number.' }
  const supabase = await createClient()

  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function getSession() {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

export async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return profile
}
