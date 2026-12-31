import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CreateEventWizard } from '@/components/customer/create-event-wizard'

export const metadata = { title: 'Create Event — Event Sphere' }

export default async function NewEventPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">Create your event</h1>
          <p className="text-muted-foreground mt-2">
            Tell us about your event and we&apos;ll set up your workspace
          </p>
        </div>
        <CreateEventWizard />
      </div>
    </div>
  )
}
