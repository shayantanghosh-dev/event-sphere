import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { QuotationBuilder } from '@/components/vendor/quotation-builder'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export const metadata = { title: 'New Quotation — EventNest Vendor' }

export default async function NewQuotationPage({ searchParams }: { searchParams: Promise<{ inquiry_id?: string }> }) {
  const { inquiry_id } = await searchParams
  if (!inquiry_id) notFound()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vendorProfile } = await supabase
    .from('vendor_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!vendorProfile) redirect('/vendor/onboarding')

  const { data: inquiry } = await supabase
    .from('inquiries')
    .select('id, subject, events (id, name)')
    .eq('id', inquiry_id)
    .eq('vendor_id', vendorProfile.id)
    .single()

  if (!inquiry) notFound()

  const event = inquiry.events as any

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <Link href={`/vendor/inquiries/${inquiry_id}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" />Back to inquiry
        </Link>
        <h1 className="text-2xl font-bold">Create quotation</h1>
      </div>
      <QuotationBuilder
        inquiryId={inquiry_id}
        inquirySubject={inquiry.subject}
        eventName={event?.name ?? ''}
      />
    </div>
  )
}
