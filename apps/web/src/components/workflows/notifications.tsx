import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatRelativeTime } from '@/lib/utils'
export async function Notifications(){const db=await createClient();const {data,error}=await db.from('notifications').select('*').order('created_at',{ascending:false}).limit(100)
return <section className="max-w-4xl mx-auto space-y-4"><h1 className="text-2xl font-bold">Notifications</h1>{error?<p role="alert">Unable to load notifications.</p>:data?.length?data.map(n=><article key={n.id} className="border bg-card p-4 rounded-xl space-y-2"><h2 className="font-semibold">{n.title}</h2><p className="text-sm">{n.body}</p><p className="text-xs text-muted-foreground">{formatRelativeTime(n.created_at)}</p>{n.action_url?.startsWith('/')&&!n.action_url.startsWith('//')&&<Link href={n.action_url} className="text-sm text-primary underline">View details</Link>}</article>):<p className="text-muted-foreground">No notifications yet.</p>}</section>}
