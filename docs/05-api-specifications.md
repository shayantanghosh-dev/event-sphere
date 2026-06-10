# EventNest — API Specifications

All API routes are Next.js App Router API handlers at `/api/v1/*`.

**Base URL:** `https://eventnest.in/api/v1`  
**Authentication:** Bearer token (Supabase JWT) in Authorization header  
**Content-Type:** `application/json`  
**Versioning:** URL path versioning (`/v1/`)

---

## 1. Auth Endpoints

```
POST   /auth/register          Register new user
POST   /auth/login             Email/password login
POST   /auth/logout            Invalidate session
POST   /auth/refresh           Refresh access token
POST   /auth/forgot-password   Request password reset
POST   /auth/reset-password    Confirm password reset
POST   /auth/verify-email      Verify email token
GET    /auth/me                Get current user profile
PUT    /auth/me                Update current user profile
POST   /auth/google            Initiate Google OAuth
```

---

## 2. Events Endpoints

```
GET    /events                          List customer's events
POST   /events                          Create event
GET    /events/:id                      Get event details
PUT    /events/:id                      Update event
DELETE /events/:id                      Soft-delete event
GET    /events/:id/workspace            Get workspace overview
GET    /events/:id/shortlist            Get vendor shortlist
POST   /events/:id/shortlist            Add vendor to shortlist
DELETE /events/:id/shortlist/:vendorId  Remove from shortlist
GET    /events/:id/budget               Get budget items
POST   /events/:id/budget               Create budget item
PUT    /events/:id/budget/:itemId       Update budget item
DELETE /events/:id/budget/:itemId       Delete budget item
GET    /events/:id/tasks                Get tasks
POST   /events/:id/tasks                Create task
PUT    /events/:id/tasks/:taskId        Update task
DELETE /events/:id/tasks/:taskId        Delete task
GET    /events/:id/notes                Get notes
POST   /events/:id/notes                Create note
PUT    /events/:id/notes/:noteId        Update note
DELETE /events/:id/notes/:noteId        Delete note
```

---

## 3. Vendors Endpoints (Public Marketplace)

```
GET    /vendors                         Search & browse vendors
GET    /vendors/:slug                   Get vendor public profile
GET    /vendors/:id/services            Get vendor services
GET    /vendors/:id/packages            Get vendor packages
GET    /vendors/:id/portfolio           Get vendor portfolio
GET    /vendors/:id/availability        Get vendor availability
GET    /vendors/:id/reviews             Get vendor reviews
GET    /vendors/compare?ids=...         Compare multiple vendors

Query params for GET /vendors:
  - city: string
  - category: string (slug)
  - min_price: number
  - max_price: number
  - min_rating: number
  - date: YYYY-MM-DD (availability check)
  - min_guests: number
  - max_guests: number
  - verified_only: boolean
  - featured_only: boolean
  - sort: 'rating' | 'price_asc' | 'price_desc' | 'newest' | 'popular'
  - page: number
  - limit: number (max 50)
```

---

## 4. Vendor Management Endpoints (Vendor Role)

```
GET    /vendor/profile                  Get own vendor profile
PUT    /vendor/profile                  Update vendor profile
POST   /vendor/profile/logo             Upload logo
POST   /vendor/profile/cover            Upload cover image

GET    /vendor/services                 List services
POST   /vendor/services                 Create service
PUT    /vendor/services/:id             Update service
DELETE /vendor/services/:id             Delete service

GET    /vendor/packages                 List packages
POST   /vendor/packages                 Create package
PUT    /vendor/packages/:id             Update package
DELETE /vendor/packages/:id             Delete package

GET    /vendor/portfolio                List portfolio items
POST   /vendor/portfolio                Add portfolio item
PUT    /vendor/portfolio/:id            Update item
DELETE /vendor/portfolio/:id            Delete item
POST   /vendor/portfolio/:id/reorder    Reorder items

GET    /vendor/availability             Get availability
POST   /vendor/availability             Set availability dates
DELETE /vendor/availability/:date       Remove specific date

GET    /vendor/analytics                Analytics data
  - Query: period=7d|30d|90d|1y

GET    /vendor/verification             Get verification status
POST   /vendor/verification             Submit verification documents
```

---

## 5. Inquiries & Communication

```
GET    /inquiries                       List inquiries (scoped by role)
POST   /inquiries                       Create inquiry
GET    /inquiries/:id                   Get inquiry details
PUT    /inquiries/:id/status            Update inquiry status

POST   /inquiries/broadcast             Broadcast to multiple vendors
  Body: { event_id, vendor_ids[], subject, message, event_details }

GET    /conversations                   List conversations
GET    /conversations/:id               Get conversation with messages
POST   /conversations/:id/messages      Send message
PUT    /conversations/:id/read          Mark as read
PATCH  /conversations/:id/archive       Archive conversation

POST   /messages/:id/attachment         Upload message attachment
```

---

## 6. Quotations

```
GET    /quotations                      List quotations (scoped by role)
POST   /quotations                      Create quotation
GET    /quotations/:id                  Get quotation details
PUT    /quotations/:id                  Update quotation (draft only)
POST   /quotations/:id/send             Send quotation to customer
POST   /quotations/:id/accept           Accept quotation (customer)
POST   /quotations/:id/reject           Reject quotation (customer)
POST   /quotations/:id/counter          Submit counter (customer message)
GET    /quotations/:id/pdf              Download PDF
```

---

## 7. Bookings

```
GET    /bookings                        List bookings (scoped by role)
GET    /bookings/:id                    Get booking details
PUT    /bookings/:id/complete           Mark booking complete
PUT    /bookings/:id/cancel             Cancel booking
```

---

## 8. Reviews

```
GET    /reviews                         List reviews (public or own)
POST   /reviews                         Submit review (post-booking)
PUT    /reviews/:id                     Edit own review
GET    /reviews/:id                     Get review details
POST   /reviews/:id/respond             Vendor response to review
POST   /reviews/:id/helpful             Mark review as helpful
POST   /reviews/:id/report              Report review
```

---

## 9. Notifications

```
GET    /notifications                   List notifications
PUT    /notifications/read-all          Mark all as read
PUT    /notifications/:id/read          Mark single as read
DELETE /notifications/:id               Delete notification
GET    /notifications/preferences       Get notification preferences
PUT    /notifications/preferences       Update notification preferences
```

---

## 10. AI Features

```
POST   /ai/budget-suggestions           Suggest budget allocation
  Body: { event_id }
  Returns: { suggestions: [{category, min, max, recommended, rationale}] }

POST   /ai/checklist                    Generate event checklist
  Body: { event_id }
  Returns: { tasks: [{title, description, priority, due_offset_days, category}] }

POST   /ai/vendor-recommendations       Recommend vendors for event
  Body: { event_id, category_id?, limit? }
  Returns: { vendors: [{id, match_score, match_reasons[]}] }

GET    /ai/event-health/:eventId        Analyze event planning health
  Returns: { score, areas: [{area, status, suggestions[]}] }

POST   /ai/quote-analysis               Analyze quotation vs. market
  Body: { quotation_id }
  Returns: { analysis: {verdict, market_avg, score, flags[]} }

POST   /ai/lead-score/:inquiryId        Score inquiry quality (vendor)
  Returns: { score, factors: [{factor, impact, value}] }
```

---

## 11. Admin Endpoints

```
GET    /admin/users                     List users (paginated, filterable)
GET    /admin/users/:id                 Get user details
PUT    /admin/users/:id/suspend         Suspend user
PUT    /admin/users/:id/activate        Reactivate user

GET    /admin/vendors                   List vendors
PUT    /admin/vendors/:id/feature       Toggle featured status

GET    /admin/verifications             List pending verifications
PUT    /admin/verifications/:id/approve Approve verification
PUT    /admin/verifications/:id/reject  Reject verification
PUT    /admin/verifications/:id/request-info Request more information

GET    /admin/categories                List categories
POST   /admin/categories                Create category
PUT    /admin/categories/:id            Update category
DELETE /admin/categories/:id            Deactivate category
POST   /admin/categories/reorder        Reorder categories

GET    /admin/plans                     List subscription plans
POST   /admin/plans                     Create plan
PUT    /admin/plans/:id                 Update plan

GET    /admin/reviews                   List reviews (with moderation status)
PUT    /admin/reviews/:id/unpublish     Unpublish review
PUT    /admin/reviews/:id/publish       Republish review

GET    /admin/analytics                 Platform analytics
GET    /admin/audit-logs                Audit log query
```

---

## 12. SEO / Public Endpoints

```
GET    /public/cities                   List cities with vendor counts
GET    /public/categories               List active categories
GET    /public/stats                    Platform statistics (for landing page)
GET    /public/vendors/featured         Featured vendors
GET    /sitemap                         XML sitemap data
```

---

## 13. Standard Response Format

```typescript
// Success
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "total_pages": 8
  }
}

// Error
{
  "success": false,
  "error": {
    "code": "VENDOR_NOT_FOUND",
    "message": "The requested vendor could not be found.",
    "details": {}
  }
}
```

---

## 14. Error Codes

| Code | HTTP Status | Description |
|---|---|---|
| UNAUTHORIZED | 401 | Not authenticated |
| FORBIDDEN | 403 | Authenticated but not authorized |
| NOT_FOUND | 404 | Resource not found |
| VALIDATION_ERROR | 422 | Input validation failed |
| RATE_LIMITED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |
| EVENT_REQUIRED | 400 | Action requires an active event |
| BOOKING_CONFLICT | 409 | Vendor already booked for this date |
| SUBSCRIPTION_REQUIRED | 402 | Feature requires subscription upgrade |
| INQUIRY_LIMIT_EXCEEDED | 429 | Inquiry limit for current period reached |
| REVIEW_NOT_ELIGIBLE | 403 | No completed booking for this vendor |
