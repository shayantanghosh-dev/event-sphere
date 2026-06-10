# EventNest — User Flows & Information Architecture

---

## 1. Customer Journey

### 1.1 Registration & Onboarding

```
Landing Page
  → "Plan Your Event" CTA
  → /register?role=customer
  → Fill: name, email, password (or Google OAuth)
  → Email verification (skip-able during dev, required in prod)
  → Onboarding Step 1: "About You" — phone, city
  → Onboarding Step 2: "What are you planning?" — event type, rough date
  → Onboarding Step 3: "Create your first event" — quick event form
  → Redirect to Event Workspace
```

### 1.2 Event Creation Flow

```
Dashboard → "Create New Event" button
  → Event Type Selector (cards with icons)
  → Event Name
  → Event Date (or "Not sure yet")
  → Location (city picker)
  → Guest Count (range slider)
  → Budget (optional, can set later)
  → Create Event →
  → Event Workspace auto-created
  → Redirect to /events/[eventId]/workspace
```

### 1.3 Vendor Discovery Flow

```
From Event Workspace:
  → "Find Vendors" tab
  → Category Selection (or browse all)
  → Filter Panel:
      - City (pre-filled from event)
      - Price Range (slider)
      - Rating (min stars)
      - Availability (event date pre-filled)
      - Guest Capacity
      - Verified only toggle
  → Vendor Grid with cards
  → Vendor Card shows: logo, name, city, categories, price range, rating, verified badge
  → Click card → Vendor Public Profile
  → "Shortlist" button → added to this event's shortlist
  → "Compare" button → add up to 4 for comparison view
  → "Send Inquiry" button → Inquiry Modal
```

### 1.4 Inquiry Submission Flow

```
"Send Inquiry" on vendor card or profile
  → Inquiry Modal:
      Event: [pre-selected from context]
      Vendor: [pre-selected]
      Category: [pre-selected or pick]
      Subject: [auto-filled: "Inquiry for {Event Name}"]
      Message: [text area]
      Event Date: [pre-filled from event]
      Location: [pre-filled from event]
      Guest Count: [pre-filled from event]
      Budget Range: [optional]
      Specific Requirements: [optional]
  → "Send Inquiry" →
  → Conversation thread created
  → Vendor notified (in-app + email)
  → Redirect to /events/[eventId]/inquiries/[inquiryId]
  → Or: from Inquiry page, "Broadcast to multiple vendors"
      → Multi-select vendors from shortlist
      → Single form, sent to all selected
```

### 1.5 Quotation Review & Negotiation Flow

```
Vendor sends quotation
  → Customer receives notification
  → Customer views quotation in conversation thread
  → Quotation shows: line items, totals, validity, terms, notes
  → "View Full Quotation" → PDF view
  → Action buttons:
      [Accept Quotation] → Booking confirmation modal → Booking created
      [Reject Quotation] → Decline reason modal → Thread updated
      [Counter Propose] → Message box to write counter-offer
  → If accepted:
      → Booking created with booking number
      → Vendor availability updated
      → Budget item updated with actual amount
      → Both parties receive booking confirmation
```

### 1.6 Event Workspace Navigation

```
/events/[eventId]/workspace
  
  Left Sidebar:
    ▾ Event Name
    Overview
    ─────────────
    ▸ Find Vendors
    ▸ My Vendors (shortlist + status)
    ▸ Inquiries
    ▸ Messages
    ─────────────
    ▸ Budget
    ▸ Tasks
    ▸ Notes
    ─────────────
    ▸ Timeline
    ▸ Documents
    ─────────────
    AI Assistant (optional toggle)

  Overview Tab:
    - Event header (name, date, location, guests)
    - Progress rings: Vendors Booked / Budget Used / Tasks Done
    - AI Health Score card (dismissible)
    - Quick actions panel
    - Recent activity feed
    - Upcoming tasks widget
    - Budget summary widget
```

---

## 2. Vendor Journey

### 2.1 Vendor Registration & Onboarding

```
Landing Page → "List Your Business"
  → /register?role=vendor
  → Name, email, password (or Google)
  → Email verification
  → Onboarding Step 1: Business basics
      - Business name, city, category (primary)
  → Onboarding Step 2: Your services
      - Add 1+ service (name, pricing)
  → Onboarding Step 3: Upload portfolio
      - At least 3 images (skip-able)
  → Profile published (basic)
  → Redirect to /vendor/dashboard
  → Profile completeness widget guides next steps
```

### 2.2 Vendor Dashboard

```
/vendor/dashboard
  
  Metrics Row:
    - Profile Views (7d, 30d)
    - Inquiries Received (7d, 30d)
    - Quotations Sent
    - Bookings Confirmed
    - Revenue (current month)
    - Response Rate %
  
  Action Queue:
    - New inquiries (unread, prioritized by AI lead score if enabled)
    - Pending quotation responses
    - Upcoming bookings
    - Reviews to respond to
  
  Quick Actions:
    - Update availability
    - Add portfolio item
    - View analytics
    - Upgrade subscription
```

### 2.3 Inquiry Management Flow

```
Vendor receives notification: "New inquiry from {Customer}"
  → /vendor/inquiries
  → Inquiry list (sorted by received date, filterable)
  → Click inquiry →
  → Inquiry detail view:
      - Customer info
      - Event details (date, location, guests, budget)
      - Customer message
      - AI Lead Score card (if Growth/Pro plan)
      - Action buttons:
          [Create Quotation] → Quotation Builder
          [Decline Inquiry] → Decline reason → Thread updated
          [Send Message] → Inline message box
```

### 2.4 Quotation Builder Flow

```
"Create Quotation" →
  /vendor/quotations/new?inquiry_id=...
  
  Step 1: Line Items
    - Add line item rows (description, qty, unit price)
    - Package picker (add from saved packages)
    - Subtotal auto-calculated
    - Tax rate (GST 18% default, configurable)
    - Discount (optional)
    - Total displayed
  
  Step 2: Details
    - Event scope (date, guests, venue type, duration)
    - Notes for customer
    - Terms and conditions
    - Validity period (default 7 days)
  
  Step 3: Attachments
    - Upload supporting docs/images (optional)
  
  Preview → "Send Quotation"
    → Quotation number auto-generated (QT-YYYY-XXXXXX)
    → Sent as message in conversation thread
    → Customer notified
```

---

## 3. Administrator Journey

### 3.1 Admin Dashboard

```
/admin/dashboard
  
  Platform Health:
    - Total users (growth chart)
    - Active vendors
    - Events created today/week
    - Inquiries sent today/week
    - Bookings confirmed
  
  Action Required:
    - Pending verifications
    - Flagged reviews
    - Reported users
    - Subscription disputes
  
  Quick Links:
    - Verification queue
    - Category management
    - Plan management
    - User search
```

### 3.2 Vendor Verification Workflow

```
/admin/verifications
  
  Queue view (pending → in_review → decided)
  
  Click verification request →
    - Vendor profile summary
    - Submitted documents (viewer)
    - Business details
    - Action panel:
        [Approve - Basic Badge]
        [Approve - Premium Badge]
        [Request More Info] → template message
        [Reject] → rejection reason
    - Admin notes field
    - Audit trail of actions
```

---

## 4. Information Architecture

### 4.1 Customer Navigation Structure

```
/ (public marketplace)
/login
/register
/dashboard                          → Customer home
/events                             → Event list
/events/new                         → Create event
/events/[id]/workspace              → Event overview
/events/[id]/vendors                → Vendor discovery (scoped to event)
/events/[id]/shortlist              → Event shortlist
/events/[id]/inquiries              → All inquiries for event
/events/[id]/inquiries/[iid]        → Inquiry + conversation thread
/events/[id]/budget                 → Budget management
/events/[id]/tasks                  → Task list
/events/[id]/notes                  → Event notes
/events/[id]/timeline               → Timeline view
/vendors                            → Browse all vendors (without event context)
/vendors/[slug]                     → Vendor public profile
/favorites                          → Saved vendors
/messages                           → All conversations inbox
/messages/[conversationId]          → Specific conversation
/profile                            → Customer profile settings
/settings                           → Account settings
```

### 4.2 Vendor Navigation Structure

```
/vendor/dashboard                   → Vendor home
/vendor/profile                     → Profile management
/vendor/profile/edit                → Edit profile
/vendor/services                    → Service listings
/vendor/services/new                → Add service
/vendor/packages                    → Bundle packages
/vendor/portfolio                   → Portfolio management
/vendor/availability                → Calendar availability
/vendor/inquiries                   → Lead inbox
/vendor/inquiries/[id]              → Inquiry detail
/vendor/quotations                  → Quotation management
/vendor/quotations/new              → Create quotation
/vendor/quotations/[id]             → Quotation detail + PDF
/vendor/bookings                    → Booking list
/vendor/bookings/[id]               → Booking detail
/vendor/messages                    → Conversations inbox
/vendor/messages/[id]               → Conversation
/vendor/reviews                     → Reviews dashboard
/vendor/analytics                   → Business analytics
/vendor/verification                → Verification status + docs
/vendor/subscription                → Plan management
/vendor/settings                    → Account settings
```

### 4.3 Public Marketplace Routes (SEO)

```
/vendors/[slug]                     → Vendor profile
/categories/[slug]                  → Category landing: "Wedding Photographers in India"
/[city]                             → City hub: "Event vendors in Mumbai"
/[city]/[category]                  → City+category: "Wedding Photographers in Mumbai"
/[city]/[category]/[vendor-slug]    → Deep city-category-vendor page
```

---

## 5. Key UI States

### 5.1 Empty States
- No events created → "Plan your first event" CTA
- No vendors shortlisted → "Browse vendors" CTA
- No inquiries sent → "Send your first inquiry" prompt
- No messages → Onboarding nudge
- Vendor: no inquiries → "Complete your profile" prompt

### 5.2 Loading States
- Skeleton loaders for all list/grid views
- Inline loading spinners for mutations
- Optimistic updates for message sends
- Progressive image loading with blur-up

### 5.3 Error States
- Network error → Retry button
- 404 → Contextual "not found" with suggestions
- Auth required → Redirect to login with return URL
- Permission denied → Clear explanation

### 5.4 Success States
- Inquiry sent → Confirmation with conversation link
- Quotation accepted → Booking confirmation with booking number
- Review submitted → Thank you state
- Verification submitted → Timeline expectation set
