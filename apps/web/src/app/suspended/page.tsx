import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ShieldX } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { signOut } from '@/lib/auth/actions'

export const metadata = { title: 'Account Suspended — EventNest' }

export default async function SuspendedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('suspension_reason')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center">
        <div className="h-20 w-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
          <ShieldX className="h-10 w-10 text-destructive" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Account Suspended</h1>
        <p className="text-muted-foreground mb-4">
          Your EventNest account has been suspended. You cannot access the platform at this time.
        </p>
        {profile?.suspension_reason && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 mb-6 text-sm text-left">
            <p className="font-medium text-destructive mb-1">Reason:</p>
            <p className="text-muted-foreground">{profile.suspension_reason}</p>
          </div>
        )}
        <p className="text-sm text-muted-foreground mb-8">
          If you believe this is a mistake, please contact our support team at{' '}
          <a href="mailto:support@eventnest.in" className="text-primary underline">
            support@eventnest.in
          </a>
          .
        </p>
        <form action={signOut}>
          <Button type="submit" variant="outline" className="w-full">
            Sign out
          </Button>
        </form>
      </div>
    </div>
  )
}
