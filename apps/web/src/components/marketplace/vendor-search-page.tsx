'use client'

import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, Grid3X3, List, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { VendorCard } from '@/components/marketplace/vendor-card'
import { VendorFilters } from '@/components/marketplace/vendor-filters'
import { cn } from '@/lib/utils'
import type { VendorCategory } from '@/types/database'

interface Event {
  id: string
  name: string
  city: string
  event_date: string | null
  guest_count: number | null
  budget_total: number | null
  type: string
}

interface VendorSearchPageProps {
  event?: Event
  categories: VendorCategory[]
  initialFilters: Record<string, string | string[] | undefined>
}

interface SearchFilters {
  q: string
  category: string
  city: string
  min_price: string
  max_price: string
  min_rating: string
  date: string
  verified_only: boolean
  sort: string
}

async function searchVendors(filters: SearchFilters & { eventId?: string }) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== false && value !== undefined) {
      params.set(key, String(value))
    }
  })
  const res = await fetch(`/api/v1/vendors?${params}`)
  if (!res.ok) throw new Error('Failed to fetch vendors')
  return res.json() as Promise<{ data: Array<React.ComponentProps<typeof VendorCard>['vendor']>; meta: { total: number } }>
}

export function VendorSearchPage({ event, categories, initialFilters }: VendorSearchPageProps) {
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({
    q: (initialFilters.q as string) ?? '',
    category: (initialFilters.category as string) ?? '',
    city: (initialFilters.city as string) ?? event?.city ?? '',
    min_price: (initialFilters.min_price as string) ?? '',
    max_price: (initialFilters.max_price as string) ?? '',
    min_rating: (initialFilters.min_rating as string) ?? '',
    date: (initialFilters.date as string) ?? event?.event_date ?? '',
    verified_only: initialFilters.verified_only === 'true',
    sort: (initialFilters.sort as string) ?? 'rating',
  })

  const { data, isLoading, isError } = useQuery({
    queryKey: ['vendors', filters],
    queryFn: () => searchVendors(filters),
    staleTime: 2 * 60 * 1000,
  })

  const vendors = data?.data ?? []
  const total = data?.meta?.total ?? 0

  const updateFilter = useCallback((key: keyof SearchFilters, value: string | boolean) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  const clearFilters = () => {
    setFilters({
      q: '', category: '', city: event?.city ?? '', min_price: '', max_price: '',
      min_rating: '', date: event?.event_date ?? '', verified_only: false, sort: 'rating',
    })
  }

  const activeFilterCount = [
    filters.category, filters.min_price, filters.max_price, filters.min_rating,
    filters.verified_only ? 'true' : '',
  ].filter(Boolean).length

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold">{event ? `Find Vendors for ${event.name}` : 'Find event vendors'}</h1>
        <p className="text-sm text-muted-foreground">
          {total > 0 ? `${total} vendors found` : 'Browse vendors'}
          {filters.city && ` in ${filters.city}`}
        </p>
      </div>

      {/* Search + controls bar */}
      <div className="flex gap-3 items-center">
        <div className="flex-1">
          <Input
            type="search"
            aria-label="Search vendors"
            placeholder="Search photographers, caterers, venues..."
            value={filters.q}
            onChange={(e) => updateFilter('q', e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}
          className="shrink-0"
        >
          <SlidersHorizontal className="h-4 w-4 mr-2" />
          Filters
          {activeFilterCount > 0 && (
            <Badge className="ml-2 h-5 w-5 p-0 flex items-center justify-center rounded-full text-xs">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        <div className="flex rounded-lg border overflow-hidden shrink-0">
          <button
            aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}
            className={cn('p-2 transition-colors', view === 'grid' ? 'bg-muted' : 'hover:bg-muted/50')}
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
          <button
            aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}
            className={cn('p-2 transition-colors', view === 'list' ? 'bg-muted' : 'hover:bg-muted/50')}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Category quick-select chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => updateFilter('category', '')}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors',
            !filters.category
              ? 'bg-primary text-primary-foreground border-primary'
              : 'border-border hover:border-primary/50'
          )}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => updateFilter('category', filters.category === cat.slug ? '' : cat.slug)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors',
              filters.category === cat.slug
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-border hover:border-primary/50'
            )}
          >
            {cat.icon && <span>{cat.icon}</span>}
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <VendorFilters
          filters={filters}
          onUpdate={updateFilter}
          onClear={clearFilters}
          categories={categories}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Active filters summary */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          {filters.category && (
            <Badge variant="secondary" className="gap-1">
              {categories.find((c) => c.slug === filters.category)?.name ?? filters.category}
              <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilter('category', '')} />
            </Badge>
          )}
          {filters.verified_only && (
            <Badge variant="secondary" className="gap-1">
              Verified only
              <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilter('verified_only', false)} />
            </Badge>
          )}
          {filters.min_rating && (
            <Badge variant="secondary" className="gap-1">
              ★ {filters.min_rating}+
              <X className="h-3 w-3 cursor-pointer" onClick={() => updateFilter('min_rating', '')} />
            </Badge>
          )}
          <button onClick={clearFilters} className="text-xs text-primary hover:underline">
            Clear all
          </button>
        </div>
      )}

      {/* Results */}
      {isLoading ? (
        <div className={cn('grid gap-4', view === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1')}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-48 w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Failed to load vendors. Please try again.</p>
        </div>
      ) : vendors.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-4">🔍</div>
          <h3 className="font-medium mb-2">No vendors found</h3>
          <p className="text-sm text-muted-foreground">
            Try adjusting your filters or search in a different city
          </p>
          <Button variant="outline" onClick={clearFilters} className="mt-4">
            Clear filters
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            'grid gap-4',
            view === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
          )}
        >
          {vendors.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              eventId={event?.id}
              view={view}
            />
          ))}
        </div>
      )}
    </div>
  )
}
