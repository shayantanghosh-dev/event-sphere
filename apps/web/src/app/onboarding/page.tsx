import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CustomerOnboarding } from '@/components/onboarding/customer-onboarding'

export const metadata = { title: 'Welcome to Event Sphere' }

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, full_name, onboarding_completed')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')
  if (profile.role === 'admin') redirect('/admin')
  if (profile.onboarding_completed) {
    redirect(profile.role === 'vendor' ? '/vendor/dashboard' : '/dashboard')
  }
  if (profile.role === 'vendor') redirect('/vendor/onboarding')

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-background flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <p className="text-2xl mb-2">🎉</p>
          <h1 className="text-3xl font-bold">Welcome, {profile.full_name?.split(' ')[0]}!</h1>
          <p className="text-muted-foreground mt-2">Let&apos;s set up your account in 60 seconds</p>
        </div>
        <CustomerOnboarding userId={user.id} />
      </div>
    </div>
  )
}
