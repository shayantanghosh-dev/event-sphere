'use client'

import type { Database } from '@/types/database'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  MapPin, Star, CheckCircle2, Phone, Globe, MessageSquare,
  ChevronRight, Package, Briefcase, ImageIcon, Shield
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCurrency, cn } from '@/lib/utils'
import { InquiryModal } from '@/components/vendor-profile/inquiry-modal'

type Tables = Database['public']['Tables'];
export type PublicVendorProfile = Pick<Tables['vendor_profiles']['Row'], 'id' | 'slug' | 'business_name' | 'city' | 'state' | 'logo_url' | 'cover_image_url' | 'tagline' | 'description' | 'avg_rating' | 'total_reviews' | 'total_bookings' | 'base_price' | 'max_price' | 'is_verified' | 'is_featured' | 'service_areas'> & {
  categories: Array<{ id: string; name: string; slug: string; icon: string | null; is_primary: boolean }>;
  services: Array<Pick<Tables['vendor_services']['Row'], 'id' | 'name' | 'description' | 'inclusions' | 'base_price' | 'unit'>>;
  packages: Array<Pick<Tables['vendor_packages']['Row'], 'id' | 'name' | 'description' | 'price' | 'inclusions' | 'is_popular'>>;
  portfolio: Array<Pick<Tables['vendor_portfolio_items']['Row'], 'id' | 'title' | 'media_type' | 'media_url'>>;
};
interface VendorProfileClientProps {
  vendor: PublicVendorProfile
  eventId?: string
}

export function VendorProfileClient({ vendor, eventId }: VendorProfileClientProps) {
  const [showInquiry, setShowInquiry] = useState(false)
  const router = useRouter()

  const primaryCategory = vendor.categories?.find((c) => c.is_primary) ?? vendor.categories?.[0]
  const location = [vendor.city, vendor.state].filter(Boolean).join(', ')

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden mb-6 bg-gradient-to-br from-primary/10 to-primary/5 h-56">
        {vendor.cover_image_url && (
          <img
            src={vendor.cover_image_url}
            alt={vendor.business_name}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

        {/* Badges */}
        <div className="absolute top-4 left-4 flex gap-2">
          {vendor.is_featured && (
            <Badge className="bg-amber-500 text-white border-0 shadow">Featured</Badge>
          )}
          {vendor.is_verified && (
            <Badge className="bg-blue-500 text-white border-0 shadow">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Verified
            </Badge>
          )}
        </div>
      </div>

      {/* Profile header */}
      <div className="flex flex-col sm:flex-row gap-5 items-start mb-8">
        <Avatar className="h-20 w-20 rounded-2xl ring-4 ring-background shadow-lg -mt-12 ml-4 relative z-10 shrink-0">
          <AvatarImage src={vendor.logo_url ?? undefined} />
          <AvatarFallback className="rounded-2xl bg-primary/10 text-primary text-2xl font-bold">
            {vendor.business_name[0]}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{vendor.business_name}</h1>
            {vendor.is_verified && (
              <CheckCircle2 className="h-5 w-5 text-blue-500" />
            )}
          </div>

          {vendor.tagline && (
            <p className="text-muted-foreground mt-1">{vendor.tagline}</p>
          )}

          <div className="flex items-center gap-4 mt-3 flex-wrap">
            {location && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {location}
              </span>
            )}
            {vendor.avg_rating > 0 && (
              <span className="flex items-center gap-1 text-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-medium">{vendor.avg_rating.toFixed(1)}</span>
                <span className="text-muted-foreground">({vendor.total_reviews} reviews)</span>
              </span>
            )}
            {primaryCategory && (
              <Badge variant="secondary">{primaryCategory.name}</Badge>
            )}
          </div>
        </div>

        <div className="flex gap-2 sm:ml-auto shrink-0">
          {eventId ? (
            <Button onClick={() => setShowInquiry(true)}>
              <MessageSquare className="h-4 w-4 mr-2" />
              Send Inquiry
            </Button>
          ) : (
            <Button asChild>
              <Link href={`/register?intent=inquiry&vendor=${vendor.slug}`}>
                <MessageSquare className="h-4 w-4 mr-2" />
                Inquire Now
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Pricing summary */}
      {vendor.base_price && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1">Starting from</div>
            <div className="font-bold text-lg">{formatCurrency(vendor.base_price, 'INR', true)}</div>
          </div>
          {vendor.max_price && (
            <div className="bg-card border rounded-xl p-4">
              <div className="text-xs text-muted-foreground mb-1">Up to</div>
              <div className="font-bold text-lg">{formatCurrency(vendor.max_price, 'INR', true)}</div>
            </div>
          )}
          <div className="bg-card border rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1">Total reviews</div>
            <div className="font-bold text-lg">{vendor.total_reviews}</div>
          </div>
          <div className="bg-card border rounded-xl p-4">
            <div className="text-xs text-muted-foreground mb-1">Bookings</div>
            <div className="font-bold text-lg">{vendor.total_bookings ?? 0}</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {vendor.services?.length > 0 && (
            <TabsTrigger value="services">Services</TabsTrigger>
          )}
          {vendor.packages?.length > 0 && (
            <TabsTrigger value="packages">Packages</TabsTrigger>
          )}
          {vendor.portfolio?.length > 0 && (
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {vendor.description && (
            <div className="bg-card border rounded-xl p-5">
              <h2 className="font-semibold mb-3">About</h2>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {vendor.description}
              </p>
            </div>
          )}

          {vendor.service_areas?.length > 0 && (
            <div className="bg-card border rounded-xl p-5">
              <h2 className="font-semibold mb-3">Service Areas</h2>
              <div className="flex flex-wrap gap-2">
                {vendor.service_areas.map((area: string) => (
                  <Badge key={area} variant="secondary">{area}</Badge>
                ))}
              </div>
            </div>
          )}

          {vendor.is_verified && (
            <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
              <Shield className="h-5 w-5 text-blue-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Verified Vendor</p>
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  This vendor has been marked verified by an administrator.
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        {vendor.services?.length > 0 && (
          <TabsContent value="services" className="space-y-4">
            {vendor.services.map((service) => (
              <div key={service.id} className="bg-card border rounded-xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold">{service.name}</h3>
                    {service.description && (
                      <p className="text-sm text-muted-foreground mt-1">{service.description}</p>
                    )}
                    {service.inclusions?.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {service.inclusions.map((inc: string, i: number) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                            {inc}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {service.base_price && (
                    <div className="text-right shrink-0">
                      <div className="font-bold">{formatCurrency(service.base_price, 'INR', true)}</div>
                      {service.unit && (
                        <div className="text-xs text-muted-foreground">per {service.unit}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </TabsContent>
        )}

        {vendor.packages?.length > 0 && (
          <TabsContent value="packages" className="grid sm:grid-cols-2 gap-4">
            {vendor.packages.map((pkg) => (
              <div
                key={pkg.id}
                className={cn(
                  'bg-card border rounded-xl p-5 relative',
                  pkg.is_popular && 'border-primary ring-1 ring-primary'
                )}
              >
                {pkg.is_popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground shadow">Most Popular</Badge>
                  </div>
                )}
                <h3 className="font-semibold text-lg">{pkg.name}</h3>
                {pkg.description && (
                  <p className="text-sm text-muted-foreground mt-1">{pkg.description}</p>
                )}
                <div className="text-2xl font-bold mt-3">
                  {formatCurrency(pkg.price, 'INR', false)}
                </div>
                {pkg.inclusions?.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {pkg.inclusions.map((inc: string, i: number) => (
                      <li key={i} className="text-sm flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        {inc}
                      </li>
                    ))}
                  </ul>
                )}
                {eventId && (
                  <Button
                    className="w-full mt-5"
                    variant={pkg.is_popular ? 'default' : 'outline'}
                    onClick={() => setShowInquiry(true)}
                  >
                    Ask about this package
                  </Button>
                )}
              </div>
            ))}
          </TabsContent>
        )}

        {vendor.portfolio?.length > 0 && (
          <TabsContent value="portfolio">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {vendor.portfolio.map((item) => (
                <div key={item.id} className="aspect-square rounded-xl overflow-hidden bg-muted relative group">
                  {item.media_type === 'image' ? (
                    <img
                      src={item.media_url}
                      alt={item.title ?? ''}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  {item.title && (
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-white text-xs truncate">{item.title}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>
        )}
      </Tabs>

      {showInquiry && eventId && (
        <InquiryModal
          vendor={vendor}
          eventId={eventId}
          onClose={() => setShowInquiry(false)}
        />
      )}
    </div>
  )
}
