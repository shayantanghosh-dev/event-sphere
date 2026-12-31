import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MessagesInbox } from '@/components/messages/messages-inbox'
export default async function Page(){const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect('/login');return <div className="h-[calc(100vh-57px)] flex flex-col"><MessagesInbox currentUserId={user.id} currentUser={null} basePath="/vendor/messages"/></div>}
