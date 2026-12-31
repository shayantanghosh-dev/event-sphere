import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { ActionButton } from '@/components/workflows/action-button'
import { formatCurrency } from '@/lib/utils'
import { z } from 'zod'

export default async function InquiryDetail({params}:{params:Promise<{eventId:string;inquiryId:string}>}) {
 const {eventId,inquiryId}=await params; const db=await createClient()
 const {data:item}=await db.from('inquiries').select('*, vendor_profiles(business_name), conversations(id), quotations(*)').eq('id',inquiryId).eq('event_id',eventId).single()
 if (!item) notFound()
 const conversation=Array.isArray(item.conversations) ? item.conversations[0] : item.conversations
 return <section className="max-w-4xl mx-auto space-y-5"><Link href={`/events/${eventId}/inquiries`} className="text-sm text-primary">Back to inquiries</Link><div className="flex flex-wrap gap-3 items-center"><h1 className="text-2xl font-bold">{item.subject}</h1><Badge>{item.status}</Badge></div><p className="text-muted-foreground">{item.vendor_profiles?.business_name}</p><div className="border rounded-xl bg-card p-5 space-y-4"><p className="whitespace-pre-wrap">{item.message}</p>{conversation && <Link className="text-primary underline" href={`/messages/${conversation.id}`}>Open conversation</Link>}</div>
 <h2 className="text-xl font-semibold">Quotations</h2>{item.quotations.length ? item.quotations.map(q=> {
 const lines=z.array(z.object({description:z.string(),quantity:z.number(),unit_price:z.number(),total:z.number()})).safeParse(q.line_items).data??[]
 const available=['sent','viewed','negotiating'].includes(q.status)&&(!q.valid_until||q.valid_until>=new Date().toISOString().slice(0,10))
 return <article key={q.id} className="border rounded-xl bg-card p-5 space-y-4"><div className="flex justify-between flex-wrap gap-2"><div><h3 className="font-semibold">{q.quote_number}</h3><p className="text-sm text-muted-foreground">Valid until {q.valid_until??'not specified'}</p></div><Badge variant="secondary">{q.status}</Badge></div><div className="divide-y">{lines.map((line,i)=><div className="flex justify-between gap-2 py-2 text-sm" key={i}><span>{line.description} × {line.quantity}</span><span>{formatCurrency(line.total)}</span></div>)}</div><p className="font-semibold text-lg">Total: {formatCurrency(q.total_amount)}</p>{q.notes&&<p className="text-sm whitespace-pre-wrap">{q.notes}</p>}{q.terms&&<p className="text-sm whitespace-pre-wrap text-muted-foreground">{q.terms}</p>}{available && <div className="flex flex-wrap gap-2"><ActionButton url={`/api/v1/quotations/${q.id}/respond`} payload={{action:'accept'}} label="Accept and book"/><ActionButton url={`/api/v1/quotations/${q.id}/respond`} payload={{action:'reject'}} variant="outline" label="Reject"/></div>}</article>
 }):<p className="text-muted-foreground">No quotations received yet.</p>}</section>
}
