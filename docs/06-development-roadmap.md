# EventNest — Development Roadmap

---

## Phase 1: Foundation (Weeks 1–4)

**Goal:** Working authentication, design system, database, and onboarding. No user-facing features yet — just the infrastructure that everything else builds on.

### Deliverables

**1.1 Monorepo Setup**
- [ ] Initialize pnpm workspace with Turborepo
- [ ] Create `apps/web` (Next.js 15 + React 19 + TypeScript)
- [ ] Configure `packages/config` (ESLint, TypeScript, Tailwind shared configs)
- [ ] Set up Husky + lint-staged + Prettier
- [ ] Configure path aliases and absolute imports
- [ ] Set up environment variable management (.env.local, Vercel env)

**1.2 Supabase Setup**
- [ ] Initialize Supabase project (Mumbai region)
- [ ] Configure local Supabase development
- [ ] Write all database migrations (complete schema from doc 03)
- [ ] Set up all RLS policies
- [ ] Create all database functions and triggers
- [ ] Seed initial data (categories, subscription plans, sample content)
- [ ] Set up Storage buckets with policies

**1.3 Authentication**
- [ ] Configure Supabase Auth (email + Google OAuth)
- [ ] Implement Next.js middleware for session management
- [ ] Build registration flow (customer + vendor role selection)
- [ ] Build login page (email + Google)
- [ ] Build email verification flow
- [ ] Build password reset flow
- [ ] Implement protected route guards (per role)
- [ ] Handle auth callback for Google OAuth
- [ ] Set up Resend email templates (welcome, verification)

**1.4 Design System**
- [ ] Install and configure Shadcn UI
- [ ] Configure Tailwind with custom tokens (colors, typography, spacing, shadows)
- [ ] Define brand color palette (dark mode + light mode)
- [ ] Build base component library:
  - Button (variants: primary, secondary, ghost, destructive, outline)
  - Input, Textarea, Select, Checkbox, Radio, Switch, Slider
  - Card, Badge, Avatar, Separator
  - Dialog, Drawer, Sheet, Popover, Tooltip
  - Table, Tabs, Accordion
  - Breadcrumb, Navigation Menu
  - Toast / Sonner notifications
  - Loading spinner, Skeleton
  - Empty state component
  - Error boundary component
- [ ] Configure Framer Motion for page transitions and micro-animations
- [ ] Implement dark mode (system default + manual toggle)

**1.5 Onboarding**
- [ ] Build customer onboarding wizard (3 steps)
- [ ] Build vendor onboarding wizard (3 steps)
- [ ] Profile completeness tracker component
- [ ] Build landing page (static, SEO-optimized)

---

## Phase 2: Marketplace (Weeks 5–8)

**Goal:** Vendors can create profiles. Customers can browse and discover vendors. Public marketplace pages work and are SEO-ready.

### Deliverables

**2.1 Vendor Profile Management**
- [ ] Vendor profile editor (tabbed: Basic, About, Location, Gallery, Portfolio)
- [ ] Logo and cover image upload with cropping
- [ ] Portfolio image/video upload with reordering
- [ ] Service listing management (CRUD)
- [ ] Package builder (CRUD with line item editor)
- [ ] Category selection (multi-select with primary)
- [ ] Profile preview mode
- [ ] Profile completeness widget with guided completion

**2.2 Vendor Availability**
- [ ] Monthly/weekly calendar view
- [ ] Bulk date blocking
- [ ] Single date toggle
- [ ] Recurring unavailability (e.g., every Sunday blocked)
- [ ] Import from Google Calendar (optional, Phase 5)

**2.3 Marketplace Search & Discovery**
- [ ] Vendor search with full-text + filters
- [ ] Filter panel: city, category, price, rating, availability, guests, verified
- [ ] Sort options: rating, price, relevance, newest
- [ ] Infinite scroll or pagination
- [ ] Vendor card design (image, name, city, categories, price, rating, badges)
- [ ] Map view toggle (future, placeholder for now)

**2.4 Vendor Public Profile Page**
- [ ] SEO-optimized vendor profile layout
- [ ] Service listings display
- [ ] Package showcase
- [ ] Portfolio gallery (lightbox)
- [ ] Reviews section (with pagination)
- [ ] Availability calendar (read-only)
- [ ] Contact/Inquiry CTA
- [ ] Breadcrumb navigation
- [ ] JSON-LD schema markup

**2.5 SEO Infrastructure**
- [ ] Dynamic metadata for vendor pages
- [ ] City landing pages (/mumbai, /delhi, etc.)
- [ ] Category landing pages (/categories/wedding-photographers)
- [ ] City + category pages (/mumbai/wedding-photographers)
- [ ] XML sitemap (dynamic, auto-generated)
- [ ] Robots.txt
- [ ] Open Graph images (Vercel OG)
- [ ] Structured data (LocalBusiness, Service, AggregateRating)

**2.6 Vendor Comparison**
- [ ] Vendor comparison bar (sticky, up to 4)
- [ ] Comparison modal/page
- [ ] Side-by-side attribute comparison

---

## Phase 3: Event Workspaces & Communication (Weeks 9–14)

**Goal:** Full event lifecycle from creation to booking confirmation, including all communication infrastructure.

### Deliverables

**3.1 Event Management**
- [ ] Event creation flow (step-by-step wizard)
- [ ] Event list view (customer dashboard)
- [ ] Event workspace layout (sidebar navigation)
- [ ] Event settings / edit
- [ ] Event archiving and deletion

**3.2 Event Workspace — Vendor Management**
- [ ] Shortlist tab (add/remove vendors, per event)
- [ ] Shortlist status tracking (shortlisted → inquired → quoted → booked)
- [ ] Favorites (cross-event) management

**3.3 Inquiry System**
- [ ] Inquiry submission modal (pre-filled from event context)
- [ ] Broadcast inquiry to multiple vendors
- [ ] Inquiry list view per event
- [ ] Inquiry status tracking
- [ ] Vendor inquiry inbox with filtering and sorting

**3.4 Real-time Messaging**
- [ ] Conversation thread UI (Messages app layout)
- [ ] Real-time message delivery (Supabase Realtime)
- [ ] Message types: text, image, document
- [ ] File attachment upload
- [ ] Read receipts
- [ ] Typing indicators
- [ ] Message timestamp grouping
- [ ] Notification dot on nav icon
- [ ] Mark as read on view
- [ ] Mobile-responsive conversation view

**3.5 Quotation System**
- [ ] Quotation builder (vendor side) with line items
- [ ] Package picker in quotation builder
- [ ] Quotation versioning (V1, V2...)
- [ ] Quotation sent as message in conversation
- [ ] Quotation card in conversation thread
- [ ] Full quotation view (PDF-like)
- [ ] PDF generation and download
- [ ] Accept/Reject/Counter actions
- [ ] Quotation expiry handling

**3.6 Booking Management**
- [ ] Auto-booking on quotation acceptance
- [ ] Booking confirmation email (both parties)
- [ ] Booking list (customer and vendor)
- [ ] Booking detail view
- [ ] Booking status updates
- [ ] Cancellation flow with reason

**3.7 Budget Management**
- [ ] Budget overview (estimated vs. actual)
- [ ] Budget item CRUD
- [ ] Category-based budget allocation
- [ ] Spending charts (bar, pie)
- [ ] Link bookings to budget items

**3.8 Task Management**
- [ ] Task list with drag-to-reorder
- [ ] Task create/edit/delete
- [ ] Priority and due date
- [ ] Filter by status, priority, due date
- [ ] Task completion percentage

**3.9 Notes**
- [ ] Rich text notes editor
- [ ] Pin/unpin notes
- [ ] Notes tagging

**3.10 Notifications Infrastructure**
- [ ] In-app notification bell + dropdown
- [ ] Notification types and routing
- [ ] Email notifications via Resend (all key events)
- [ ] User notification preferences

---

## Phase 4: Subscriptions, Verification, Reviews, Admin (Weeks 15–20)

### Deliverables

**4.1 Subscription System**
- [ ] Subscription plan pages (pricing page)
- [ ] Plan comparison table
- [ ] Vendor subscription management page
- [ ] Plan feature enforcement (lead limits, listing limits)
- [ ] Subscription status in vendor dashboard
- [ ] Razorpay integration (payment gateway stub, ready for activation)
- [ ] Upgrade/downgrade flow
- [ ] Subscription expiry handling

**4.2 Vendor Verification**
- [ ] Verification application page (vendor)
- [ ] Document upload for each document type
- [ ] Verification status tracker (pending → in_review → approved/rejected)
- [ ] Admin verification review interface
- [ ] Document viewer for admin
- [ ] Approval/rejection/more-info flow
- [ ] Trust badge display throughout marketplace
- [ ] Verification badge levels (basic, premium, elite)

**4.3 Review System**
- [ ] Post-booking review prompt (email + in-app)
- [ ] Review submission form (rating, sub-ratings, text, media)
- [ ] Reviews display on vendor profile
- [ ] Vendor response to review
- [ ] Helpful vote
- [ ] Review reporting
- [ ] Admin review moderation queue
- [ ] Verified booking badge on reviews

**4.4 Vendor Analytics**
- [ ] Profile views chart
- [ ] Inquiry trend chart
- [ ] Conversion funnel (views → inquiry → quote → booking)
- [ ] Revenue tracking
- [ ] Response rate tracking
- [ ] Comparison to period

**4.5 Administrator Console**
- [ ] Admin dashboard with platform metrics
- [ ] User management (search, filter, suspend, activate)
- [ ] Vendor management (list, approve, feature, suspend)
- [ ] Verification workflow queue
- [ ] Category management (CRUD + reorder)
- [ ] Subscription plan management
- [ ] Review moderation queue
- [ ] Dispute management workflow
- [ ] Audit log viewer
- [ ] Platform-wide analytics

---

## Phase 5: AI Enhancement Layer (Weeks 21–24)

**Goal:** AI features integrated as optional, dismissible enhancements. No core feature breaks if AI is disabled.

### Deliverables

**5.1 AI Budget Planner**
- [ ] Budget suggestion API integration (Claude)
- [ ] Budget suggestion card in workspace
- [ ] One-click apply suggestion
- [ ] Dismiss/ignore option

**5.2 AI Event Checklist**
- [ ] Checklist generation API
- [ ] Suggested tasks integrated into task list
- [ ] Accept/dismiss per task
- [ ] Regeneration option

**5.3 AI Vendor Recommendations**
- [ ] Vendor match scoring per event
- [ ] "Recommended for You" section on vendor discovery
- [ ] Match score badge on vendor cards
- [ ] Match reason tooltip

**5.4 AI Event Health Score**
- [ ] Health score calculation
- [ ] Score display in workspace overview
- [ ] Breakdown by planning area
- [ ] Suggested actions to improve score

**5.5 AI Quote Analysis**
- [ ] Market average comparison
- [ ] Quote analysis card in quotation view
- [ ] Flag unusually high/low pricing
- [ ] Confidence indicator on analysis

**5.6 AI Lead Quality Score (Vendor)**
- [ ] Lead score on inquiry card
- [ ] Score breakdown (budget match, event type match, etc.)
- [ ] Visual priority indicator (hot/warm/cold)

---

## Phase 6: Production Hardening (Weeks 25–28)

### Deliverables

**6.1 Security Hardening**
- [ ] Comprehensive RLS audit
- [ ] Rate limiting on all endpoints
- [ ] File upload validation (type, size, MIME verification)
- [ ] CSRF protection review
- [ ] XSS audit
- [ ] SQL injection review
- [ ] Security headers (CSP, HSTS, X-Frame-Options)
- [ ] Penetration testing checklist

**6.2 Performance Optimization**
- [ ] Bundle analysis and code splitting
- [ ] Image optimization (next/image throughout)
- [ ] Core Web Vitals audit
- [ ] Database query profiling
- [ ] N+1 query elimination
- [ ] API response time optimization

**6.3 Testing**
- [ ] Unit tests for all utility functions
- [ ] Integration tests for critical API routes
- [ ] End-to-end tests for key user flows (Playwright)
  - Customer: register → create event → find vendor → send inquiry → accept quote
  - Vendor: register → create profile → respond to inquiry → send quote
  - Admin: approve vendor → moderate review
- [ ] Load testing (k6)

**6.4 Monitoring & Observability**
- [ ] Vercel Analytics + Web Vitals
- [ ] Error tracking (Sentry)
- [ ] Database query monitoring (Supabase)
- [ ] Uptime monitoring (Better Uptime / UptimeRobot)
- [ ] Alert configuration for critical errors

**6.5 Final SEO Pass**
- [ ] Full Lighthouse audit on all key pages
- [ ] Schema markup validation
- [ ] Sitemap completeness check
- [ ] Google Search Console submission

**6.6 Documentation**
- [ ] API documentation
- [ ] Deployment runbook
- [ ] Environment variable documentation
- [ ] Database migration runbook

---

## Technology Decisions Log

| Decision | Choice | Rationale |
|---|---|---|
| Runtime | Node.js 20 + Next.js 15 | Best-in-class React SSR, Vercel-native |
| Package manager | pnpm | Faster, better monorepo support than npm/yarn |
| Monorepo tool | Turborepo | Fast builds, Vercel integration, cache support |
| Auth | Supabase Auth | Native JWT, RLS integration, Google OAuth built-in |
| Database | PostgreSQL (Supabase) | Reliable, RLS, realtime, Indian region |
| ORM/Query | Supabase JS Client | Direct SQL via supabase-js, type-safe with generated types |
| File Storage | Supabase Storage | CDN, signed URLs, access control |
| Realtime | Supabase Realtime | WebSocket, PostgreSQL-backed pub/sub |
| Email | Resend + React Email | Developer-friendly, good India delivery |
| Payments | Razorpay | #1 Indian payment gateway |
| AI | Anthropic Claude API | Best reasoning for planning/analysis tasks |
| UI Components | Shadcn UI | Unstyled, customizable, accessible, industry standard |
| Animations | Framer Motion | Best React animation library |
| Forms | React Hook Form + Zod | Performance + type-safe validation |
| State | TanStack Query + Zustand | Server state + client state separation |
| Deployment | Vercel | Next.js-native, edge middleware, ISR, OG images |
| CSS | Tailwind CSS 4 | Utility-first, design token support |
