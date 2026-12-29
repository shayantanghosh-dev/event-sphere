import { z } from 'zod'

export const vendorProfileSchema = z.object({
  business_name: z.string().min(2).max(200),
  tagline: z.string().max(200).optional(),
  description: z.string().max(3000).optional(),
  website_url: z.string().url().optional().or(z.literal('')),
  instagram_url: z.string().url().optional().or(z.literal('')),
  facebook_url: z.string().url().optional().or(z.literal('')),
  youtube_url: z.string().url().optional().or(z.literal('')),
  address: z.string().max(500).optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode').optional().or(z.literal('')),
  service_areas: z.array(z.string()).default([]),
  years_in_business: z.coerce.number().min(0).max(100).optional(),
  team_size: z.enum(['solo', '2-5', '6-15', '16-50', '50+']).optional(),
  languages_spoken: z.array(z.string()).default([]),
  pricing_type: z.enum(['fixed', 'hourly', 'per_event', 'custom', 'package_only']),
  base_price: z.coerce.number().min(0).optional(),
  max_price: z.coerce.number().min(0).optional(),
})

export const vendorServiceSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  pricing_type: z.enum(['fixed', 'starting_from', 'custom_quote', 'per_hour', 'per_person', 'per_day']),
  base_price: z.coerce.number().min(0).optional(),
  unit: z.string().max(50).optional(),
  min_guests: z.coerce.number().min(1).optional(),
  max_guests: z.coerce.number().min(1).optional(),
  duration_hours: z.coerce.number().min(0).optional(),
  inclusions: z.array(z.string()).default([]),
  exclusions: z.array(z.string()).default([]),
  category_id: z.string().uuid().optional(),
  is_active: z.boolean().default(true),
})

export const vendorPackageSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  price: z.coerce.number().min(0),
  event_types: z.array(z.string()).default([]),
  min_guests: z.coerce.number().min(1).optional(),
  max_guests: z.coerce.number().min(1).optional(),
  inclusions: z.array(z.string()).default([]),
  exclusions: z.array(z.string()).default([]),
  terms: z.string().max(2000).optional(),
  is_popular: z.boolean().default(false),
})

export const createQuotationSchema = z.object({
  inquiry_id: z.string().uuid(),
  line_items: z.array(
    z.object({
      id: z.string(),
      description: z.string().min(1),
      quantity: z.coerce.number().min(1),
      unit_price: z.coerce.number().min(0),
      total: z.coerce.number().min(0),
      notes: z.string().optional(),
    })
  ).min(1, 'At least one line item is required'),
  tax_rate: z.coerce.number().min(0).max(100).default(18),
  discount_amount: z.coerce.number().min(0).default(0),
  event_date: z.string().optional(),
  event_duration: z.string().max(100).optional(),
  venue_type: z.string().max(100).optional(),
  guest_count: z.coerce.number().min(1).optional(),
  notes: z.string().max(2000).optional(),
  terms: z.string().max(2000).optional(),
  validity_days: z.coerce.number().min(1).max(90).default(7),
  package_id: z.string().uuid().optional(),
})

export const reviewSchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  title: z.string().max(200).optional(),
  content: z.string().min(20, 'Review must be at least 20 characters').max(2000),
  rating_quality: z.coerce.number().min(1).max(5).optional(),
  rating_communication: z.coerce.number().min(1).max(5).optional(),
  rating_value: z.coerce.number().min(1).max(5).optional(),
  rating_punctuality: z.coerce.number().min(1).max(5).optional(),
})

export type VendorProfileInput = z.infer<typeof vendorProfileSchema>
export type VendorServiceInput = z.infer<typeof vendorServiceSchema>
export type VendorPackageInput = z.infer<typeof vendorPackageSchema>
export type CreateQuotationInput = z.infer<typeof createQuotationSchema>
export type ReviewInput = z.infer<typeof reviewSchema>
