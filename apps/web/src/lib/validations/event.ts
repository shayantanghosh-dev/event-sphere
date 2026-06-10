import { z } from 'zod'

export const createEventSchema = z.object({
  name: z.string().min(2, 'Event name must be at least 2 characters').max(200),
  type: z.string().min(1, 'Please select an event type'),
  custom_type: z.string().optional(),
  description: z.string().max(1000).optional(),
  event_date: z.string().optional(),
  event_end_date: z.string().optional(),
  event_time: z.string().optional(),
  venue_name: z.string().max(200).optional(),
  city: z.string().min(1, 'Please select a city'),
  state: z.string().optional(),
  address: z.string().max(500).optional(),
  guest_count: z.coerce.number().min(1).max(100000).optional(),
  budget_total: z.coerce.number().min(0).optional(),
})

export const updateEventSchema = createEventSchema.partial()

export const createInquirySchema = z.object({
  vendor_id: z.string().uuid(),
  event_id: z.string().uuid(),
  category_id: z.string().uuid().optional(),
  subject: z.string().min(5).max(200),
  message: z.string().min(20, 'Message must be at least 20 characters').max(2000),
  event_date: z.string().optional(),
  event_location: z.string().max(200).optional(),
  guest_count: z.coerce.number().min(1).optional(),
  budget_range_min: z.coerce.number().min(0).optional(),
  budget_range_max: z.coerce.number().min(0).optional(),
  requirements: z.string().max(2000).optional(),
})

export const createBudgetItemSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  estimated_amount: z.coerce.number().min(0),
  actual_amount: z.coerce.number().min(0).optional(),
  budget_category_id: z.string().uuid().optional(),
  notes: z.string().max(500).optional(),
})

export const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  due_date: z.string().optional(),
  category: z.string().max(100).optional(),
})

export const createNoteSchema = z.object({
  title: z.string().max(200).optional(),
  content: z.string().min(1, 'Note content is required').max(10000),
  tags: z.array(z.string()).default([]),
})

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
export type CreateInquiryInput = z.infer<typeof createInquirySchema>
export type CreateBudgetItemInput = z.infer<typeof createBudgetItemSchema>
export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type CreateNoteInput = z.infer<typeof createNoteSchema>
