'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Star, MapPin, Heart, CheckCircle2, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { formatCurrency, cn } from '@/lib/utils'

interface VendorCardProps {
  vendor: {
    id: string
    business_name: string
    slug: string
    logo_url: string | null
    cover_image_url: string | null
    city: string
    state: string
    avg_rating: number
    total_reviews: number
    base_price: number | null
    max_price: number | null
    pricing_type: string
    is_verified: boolean
    verification_badge: string
    is_featured: boolean
    tagline: string | null
    categories?: Array<{ name: string; slug: string }>
    ai_match_score?: number
  }
  initialFavorite?: boolean
  eventId?: string
  view?: 'grid' | 'list'
}

export function VendorCard({ vendor, eventId, view = 'grid', initialFavorite = false }: VendorCardProps) {
  const [isFavorited, setIsFavorited] = useState(initialFavorite)

  const priceLabel = vendor.base_price
    ? vendor.pricing_type === 'custom'
      ? `From ${formatCurrency(vendor.base_price, 'INR', true)}`
      : formatCurrency(vendor.base_price, 'INR', true)
    : 'Contact for pricing'

  async function toggleFavorite(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    const saved = !isFavorited
    try {
      const response=await fetch('/api/v1/favorites',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({vendor_id:vendor.id,saved})})
      const data=await response.json()
      if(!response.ok) throw new Error(data.error ?? 'Unable to update favorites')
      setIsFavorited(saved)
      toast.success(saved ? 'Added to favorites' : 'Removed from favorites')
    }catch(error){toast.error(error instanceof Error ? error.message : 'Please sign in to save vendors')}

  }

  if (view === 'list') {
    return (
      <Link href={`/vendors/${vendor.slug}${eventId ? `?event=${eventId}` : ''}`}>
        <div className="flex gap-4 p-4 border rounded-xl hover:shadow-md transition-all duration-200 bg-card group">
          <Avatar className="h-16 w-16 rounded-xl shrink-0">
            <AvatarImage src={vendor.logo_url ?? undefined} alt={vendor.business_name} />
            <AvatarFallback className="rounded-xl bg-primary/10 text-primary font-bold text-lg">
              {vendor.business_name[0]}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold truncate">{vendor.business_name}</h3>
                  {vendor.is_verified && (
                    <CheckCircle2 className="h-4 w-4 text-blue-500 shrink-0" />
                  )}
                  {vendor.is_featured && (
                    <Badge variant="brand" className="text-xs">Featured</Badge>
                  )}
                </div>
                {vendor.tagline && (
                  <p className="text-xs text-muted-foreground line-clamp-1">{vendor.tagline}</p>
                )}
              </div>
              <div className="text-right shrink-0">
                <div className="font-semibold text-sm">{priceLabel}</div>
                {vendor.avg_rating > 0 && (
                  <div className="flex items-center gap-0.5 justify-end mt-0.5">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span className="text-xs">{vendor.avg_rating.toFixed(1)}</span>
                    <span className="text-xs text-muted-foreground">({vendor.total_reviews})</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {vendor.city}
              </span>
              {vendor.categories?.slice(0, 2).map((cat) => (
                <Badge key={cat.slug} variant="secondary" className="text-xs">
                  {cat.name}
                </Badge>
              ))}
              {vendor.ai_match_score !== undefined && (
                <Badge variant="brand" className="text-xs">
                  {vendor.ai_match_score}% match
                </Badge>
              )}
            </div>
          </div>

          {eventId && (
            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" variant="outline" className="text-xs">
                <MessageSquare className="h-3 w-3 mr-1" />
                Inquire
              </Button>
            </div>
          )}
        </div>
      </Link>
    )
  }

  return (
    <div className="group relative rounded-2xl border bg-card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      {/* Cover / Logo */}
      <Link href={`/vendors/${vendor.slug}${eventId ? `?event=${eventId}` : ''}`}>
        <div className="relative h-44 bg-gradient-to-br from-primary/10 to-primary/5 overflow-hidden">
          {vendor.cover_image_url ? (
            <img
              src={vendor.cover_image_url}
              alt={vendor.business_name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-5xl opacity-20">🎉</span>
            </div>
          )}

          {/* Badges overlay */}
          <div className="absolute top-3 left-3 flex gap-1">
            {vendor.is_featured && (
              <Badge variant="brand" className="text-xs shadow">Featured</Badge>
            )}
            {vendor.ai_match_score !== undefined && vendor.ai_match_score >= 80 && (
              <Badge className="text-xs shadow bg-emerald-500 text-white border-0">
                ✨ {vendor.ai_match_score}% match
              </Badge>
            )}
          </div>

          {/* Favorite button */}
          <button
            className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 flex items-center justify-center shadow hover:scale-110 transition-transform"
            onClick={toggleFavorite}
          >
            <Heart
              className={cn(
                'h-4 w-4 transition-colors',
                isFavorited ? 'fill-red-500 text-red-500' : 'text-muted-foreground'
              )}
            />
          </button>

          {/* Logo */}
          <div className="absolute -bottom-5 left-4">
            <Avatar className="h-12 w-12 rounded-xl ring-2 ring-background shadow">
              <AvatarImage src={vendor.logo_url ?? undefined} alt={vendor.business_name} />
              <AvatarFallback className="rounded-xl bg-white text-primary font-bold text-lg">
                {vendor.business_name[0]}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
      </Link>

      <Link href={`/vendors/${vendor.slug}${eventId ? `?event=${eventId}` : ''}`}>
        <div className="p-4 pt-8">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-semibold text-sm truncate">{vendor.business_name}</h3>
                {vendor.is_verified && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                )}
              </div>
              {vendor.tagline && (
                <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                  {vendor.tagline}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              {vendor.city}
            </span>
            {vendor.avg_rating > 0 ? (
              <div className="flex items-center gap-0.5">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-xs font-medium">{vendor.avg_rating.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground">({vendor.total_reviews})</span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">New</span>
            )}
          </div>

          {vendor.categories && vendor.categories.length > 0 && (
            <div className="flex gap-1 mt-2 flex-wrap">
              {vendor.categories.slice(0, 2).map((cat) => (
                <Badge key={cat.slug} variant="secondary" className="text-xs">
                  {cat.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Link>

      <div className="px-4 pb-4 flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{priceLabel}</span>
        {eventId ? (
          <Button size="sm" className="h-8 text-xs">
            <MessageSquare className="h-3 w-3 mr-1.5" />
            Inquire
          </Button>
        ) : (
          <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
            <Link href={`/vendors/${vendor.slug}`}>View Profile</Link>
          </Button>
        )}
      </div>
    </div>
  )
}
