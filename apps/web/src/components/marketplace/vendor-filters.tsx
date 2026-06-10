'use client'

import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { INDIAN_CITIES } from '@/lib/utils'
import type { VendorCategory } from '@/types/database'

interface FilterState {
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

interface VendorFiltersProps {
  filters: FilterState
  onUpdate: (key: keyof FilterState, value: string | boolean) => void
  onClear: () => void
  categories: VendorCategory[]
  onClose: () => void
}

export function VendorFilters({ filters, onUpdate, onClear, categories, onClose }: VendorFiltersProps) {
  return (
    <div className="border rounded-2xl p-5 bg-card shadow-sm animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Filters</h3>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClear}>Clear all</Button>
          <Button variant="ghost" size="icon-sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* City */}
        <div className="space-y-2">
          <Label>City</Label>
          <Select value={filters.city} onValueChange={(v) => onUpdate('city', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select city" />
            </SelectTrigger>
            <SelectContent>
              {INDIAN_CITIES.map((city) => (
                <SelectItem key={city} value={city}>{city}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Min Price */}
        <div className="space-y-2">
          <Label>Min Price (₹)</Label>
          <Input
            type="number"
            placeholder="e.g. 50000"
            value={filters.min_price}
            onChange={(e) => onUpdate('min_price', e.target.value)}
          />
        </div>

        {/* Max Price */}
        <div className="space-y-2">
          <Label>Max Price (₹)</Label>
          <Input
            type="number"
            placeholder="e.g. 500000"
            value={filters.max_price}
            onChange={(e) => onUpdate('max_price', e.target.value)}
          />
        </div>

        {/* Min Rating */}
        <div className="space-y-2">
          <Label>Min Rating</Label>
          <Select value={filters.min_rating} onValueChange={(v) => onUpdate('min_rating', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Any rating" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Any rating</SelectItem>
              <SelectItem value="4.5">★★★★★ 4.5+</SelectItem>
              <SelectItem value="4">★★★★ 4.0+</SelectItem>
              <SelectItem value="3.5">★★★½ 3.5+</SelectItem>
              <SelectItem value="3">★★★ 3.0+</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Event Date */}
        <div className="space-y-2">
          <Label>Available on</Label>
          <Input
            type="date"
            value={filters.date}
            onChange={(e) => onUpdate('date', e.target.value)}
          />
        </div>

        {/* Sort */}
        <div className="space-y-2">
          <Label>Sort by</Label>
          <Select value={filters.sort} onValueChange={(v) => onUpdate('sort', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rating">Highest rated</SelectItem>
              <SelectItem value="price_asc">Price: Low to high</SelectItem>
              <SelectItem value="price_desc">Price: High to low</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="popular">Most popular</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Verified only */}
        <div className="space-y-2 col-span-1 sm:col-span-2">
          <Label>Trust & Safety</Label>
          <button
            onClick={() => onUpdate('verified_only', !filters.verified_only)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
              filters.verified_only
                ? 'bg-primary/10 border-primary text-primary'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <div className={`h-4 w-4 rounded border-2 flex items-center justify-center ${
              filters.verified_only ? 'border-primary bg-primary' : 'border-muted-foreground'
            }`}>
              {filters.verified_only && <div className="h-2 w-2 rounded-sm bg-white" />}
            </div>
            ✓ Verified vendors only
          </button>
        </div>
      </div>
    </div>
  )
}
