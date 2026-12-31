import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
export default async function InquiriesPage({params}:{params:Promise<{eventId:string}>}) {
  const {eventId}=await params; const db=await createClient()
  const {data:event}=await db.from('events').select('name').eq('id',eventId).single()
  if (!event) notFound()
  const {data:items,error}=await db.from('inquiries').select('id,subject,status,vendor_profiles(business_name)').eq('event_id',eventId).order('created_at',{ascending:false})
  return <section className="max-w-4xl mx-auto space-y-5"><Link className="text-sm text-primary" href={`/events/${eventId}/workspace`}>Back to workspace</Link><h1 className="text-2xl font-bold">Inquiries · {event.name}</h1>
    {error ? <p role="alert">Unable to load inquiries.</p> : items?.length ? items.map(item=><Link key={item.id} href={`/events/${eventId}/inquiries/${item.id}`} className="block border rounded-xl p-5 bg-card hover:bg-muted/30"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">{item.subject}</h2><Badge variant="secondary">{item.status}</Badge></div><p className="text-sm text-muted-foreground">{item.vendor_profiles?.business_name}</p></Link>) : <p className="text-muted-foreground">No inquiries yet. Browse vendors to start a conversation.</p>}
  </section>
}
