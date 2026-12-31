import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MessagesInbox } from '@/components/messages/messages-inbox'

interface PageProps {
  params: Promise<{ conversationId: string }>
}

export const metadata = { title: 'Messages — Event Sphere' }

export default async function ConversationPage({ params }: PageProps) {
  const { conversationId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('id, full_name, avatar_url')
    .eq('id', user.id)
    .single()

  return (
    <div className="h-[calc(100vh-57px)] flex flex-col">
      <MessagesInbox
        currentUserId={user.id}
        currentUser={profile}
        activeConversationId={conversationId}
      />
    </div>
  )
}
