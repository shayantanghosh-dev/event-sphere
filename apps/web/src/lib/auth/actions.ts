'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { registerAccount, loginAccount, logoutAccount, recoverAccount } from '@/lib/atlas/auth'
import { registerSchema, loginSchema } from '@/lib/validations/auth'
import type { RegisterInput, LoginInput } from '@/lib/validations/auth'

export async function signUp(data: RegisterInput) {
  const parsed = registerSchema.safeParse(data)
  if (!parsed.success) return { error: 'Invalid registration details.' }
  data = parsed.data
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') return registerAccount(data.email, data.password, data.full_name, data.role)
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
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') {
    const result = await loginAccount(data.email, data.password)
    if (result.error || !result.profile) return {error:result.error ?? 'Account unavailable.'}
    const p=result.profile
    redirect(p.role==='admin'?'/admin':!p.onboarding_completed?'/onboarding':p.role==='vendor'?'/vendor/dashboard':'/dashboard')
  }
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
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') { await logoutAccount(); redirect('/login') }
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function signInWithGoogle() {
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') return {error:'Google sign-in is not configured.'}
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
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') return {error:'Email recovery is not enabled in this portfolio demonstration.'}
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
  if (process.env.EVENT_SPHERE_BACKEND === 'atlas') return {error:'Email recovery is not enabled in this portfolio demonstration.'}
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

export async function finishCustomerOnboarding(input: unknown) {
  const { z } = await import('zod')
  const parsed=z.object({city:z.string().max(100),phone:z.string().max(30),eventTypes:z.array(z.string().max(100)).max(20)}).safeParse(input)
  if(!parsed.success)return {error:'Invalid onboarding details'}
  const db=await createClient()
  const {data:{user}}=await db.auth.getUser()
  if(!user)return {error:'Sign in first'}
  const {error}=await db.from('user_profiles').update({city:parsed.data.city||null,phone:parsed.data.phone||null,onboarding_completed:true,onboarding_step:3,preferences:{event_types:parsed.data.eventTypes}}).eq('id',user.id)
  return {error:error?.message}
}

export async function recoverDemoAccount(input:unknown) {
 const {z}=await import('zod')
 const parsed=z.object({email:z.string().email().max(254),code:z.string().length(48),password:z.string().min(8).max(128).regex(/[A-Z]/).regex(/[0-9]/)}).safeParse(input)
 if(process.env.EVENT_SPHERE_BACKEND!=='atlas'||!parsed.success)return {error:'Invalid recovery details.'}
 return recoverAccount(parsed.data.email,parsed.data.code,parsed.data.password)
}
