import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
export default async function QuotationsPage() {
 const db=await createClient()
 const {data:quotes,error}=await db.from('quotations').select('id,quote_number,status,total_amount,valid_until,inquiries(subject)').order('created_at',{ascending:false})
 return <section className="max-w-4xl mx-auto p-6 space-y-4"><h1 className="text-2xl font-bold">Quotations</h1><p className="text-muted-foreground">Create quotations from accepted vendor inquiries.</p><Link href="/vendor/inquiries" className="text-primary underline">Browse inquiries</Link>{error?<p role="alert">Unable to load quotes.</p>:quotes?.length?quotes.map(q=><Link className="block rounded-xl border bg-card p-5 hover:bg-muted/30" key={q.id} href={`/vendor/quotations/${q.id}`}><div className="flex justify-between gap-2 flex-wrap"><h2 className="font-semibold">{q.quote_number}</h2><Badge variant="secondary">{q.status}</Badge></div><p className="text-sm text-muted-foreground">{q.inquiries?.subject}</p><p className="font-medium mt-2">{formatCurrency(q.total_amount)}</p></Link>):<p className="text-muted-foreground">No quotations yet.</p>}</section>
}
