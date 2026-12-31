import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { VendorProfileClient, type PublicVendorProfile } from '@/components/vendor-profile/vendor-profile-client'

interface PageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ event?: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()

  const { data: vendor } = await supabase
    .from('vendor_profiles')
    .select('business_name, tagline, city, state, cover_image_url, logo_url')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!vendor) return { title: 'Vendor Not Found — EventNest' }

  const location = [vendor.city, vendor.state].filter(Boolean).join(', ')
  const description = vendor.tagline ??
    `${vendor.business_name} — event vendor in ${location}. Book on EventNest.`

  return {
    title: `${vendor.business_name} — ${location} | EventNest`,
    description,
    openGraph: {
      title: vendor.business_name,
      description,
      images: vendor.cover_image_url ? [vendor.cover_image_url] : [],
    },
  }
}

export default async function VendorProfilePage({ params, searchParams }: PageProps) {
  const { slug } = await params
  const { event: eventId } = await searchParams

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_APP_URL}/api/v1/vendors/${slug}`,
    { next: { revalidate: 300 } } // ISR: revalidate every 5 minutes
  )

  if (!res.ok) notFound()

  const { data: vendor } = await res.json() as { data: PublicVendorProfile }

  // JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: vendor.business_name,
    description: vendor.tagline ?? undefined,
    image: vendor.logo_url ?? vendor.cover_image_url ?? undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: vendor.city,
      addressRegion: vendor.state,
      addressCountry: 'IN',
    },
    aggregateRating: vendor.avg_rating > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: vendor.avg_rating,
      reviewCount: vendor.total_reviews,
      bestRating: 5,
      worstRating: 1,
    } : undefined,
    priceRange: vendor.base_price
      ? `₹${vendor.base_price.toLocaleString('en-IN')}+`
      : undefined,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <VendorProfileClient vendor={vendor} eventId={eventId} />
    </>
  )
}
