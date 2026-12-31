import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { VendorOnboarding } from '@/components/onboarding/vendor-onboarding'

export const metadata = { title: 'Set Up Your Vendor Profile — Event Sphere' }

export default async function VendorOnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, full_name, onboarding_completed')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'vendor') redirect('/dashboard')

  // Check if vendor profile already exists
  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id, slug')
    .eq('user_id', user.id)
    .single()

  // If onboarding is done AND vendor profile exists, go to dashboard
  if (profile.onboarding_completed && vendorProfile) {
    redirect('/vendor/dashboard')
  }

  const { data: categories } = await supabase
    .from('vendor_categories')
    .select('id, name, slug, icon')
    .eq('is_active', true)
    .order('display_order')

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <p className="text-2xl mb-2">🚀</p>
          <h1 className="text-3xl font-bold">Set up your business profile</h1>
          <p className="text-muted-foreground mt-2">
            You&apos;ll start receiving inquiries once your profile is live
          </p>
        </div>
        <VendorOnboarding
          userId={user.id}
          existingVendorId={vendorProfile?.id}
          categories={categories ?? []}
        />
      </div>
    </div>
  )
}
