# EventNest — System Architecture

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────┐   │
│  │  Customer App   │  │   Vendor Portal  │  │   Admin Console  │   │
│  │  (Next.js 15)   │  │  (Next.js 15)   │  │  (Next.js 15)   │   │
│  └────────┬────────┘  └────────┬─────────┘  └────────┬─────────┘  │
└───────────┼────────────────────┼─────────────────────┼─────────────┘
            │                    │                      │
            └────────────────────┼──────────────────────┘
                                 │  HTTPS / WebSocket
┌────────────────────────────────▼────────────────────────────────────┐
│                          VERCEL EDGE                                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │             Next.js App Router (Server Components)           │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │  │
│  │  │ Route Groups │  │  API Routes  │  │  Server Actions  │   │  │
│  │  │  /customer   │  │  /api/v1/*   │  │  (mutations)     │   │  │
│  │  │  /vendor     │  │              │  │                  │   │  │
│  │  │  /admin      │  │              │  │                  │   │  │
│  │  └──────────────┘  └──────────────┘  └──────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
┌────────────────────────────────▼────────────────────────────────────┐
│                        SUPABASE PLATFORM                            │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────┐   │
│  │   PostgreSQL    │  │  Supabase Auth  │  │ Supabase Storage │   │
│  │   (Primary DB)  │  │  (JWT + OAuth)  │  │ (Media/Docs)     │   │
│  └─────────────────┘  └─────────────────┘  └──────────────────┘   │
│  ┌─────────────────┐  ┌─────────────────┐                          │
│  │ Supabase        │  │  Edge Functions  │                          │
│  │ Realtime        │  │  (Deno runtime) │                          │
│  │ (WebSocket)     │  │                  │                          │
│  └─────────────────┘  └─────────────────┘                          │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
┌────────────────────────────────▼────────────────────────────────────┐
│                       EXTERNAL SERVICES                             │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  ┌─────────────┐  │
│  │   Resend    │  │  Razorpay   │  │ Anthropic│  │  Vercel     │  │
│  │  (Email)    │  │  (Payments) │  │ Claude   │  │  Analytics  │  │
│  └─────────────┘  └─────────────┘  └──────────┘  └─────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Monorepo Structure

```
event-sphere/
├── apps/
│   ├── web/                          # Main Next.js 15 application
│   │   ├── app/
│   │   │   ├── (auth)/               # Auth routes (public)
│   │   │   │   ├── login/
│   │   │   │   ├── register/
│   │   │   │   └── verify-email/
│   │   │   ├── (customer)/           # Customer routes (protected)
│   │   │   │   ├── dashboard/
│   │   │   │   ├── events/
│   │   │   │   │   ├── [eventId]/
│   │   │   │   │   │   ├── workspace/
│   │   │   │   │   │   ├── vendors/
│   │   │   │   │   │   ├── budget/
│   │   │   │   │   │   ├── tasks/
│   │   │   │   │   │   ├── inquiries/
│   │   │   │   │   │   └── notes/
│   │   │   │   ├── vendors/          # Vendor discovery
│   │   │   │   ├── favorites/
│   │   │   │   ├── messages/
│   │   │   │   └── profile/
│   │   │   ├── (vendor)/             # Vendor routes (protected)
│   │   │   │   ├── dashboard/
│   │   │   │   ├── profile/
│   │   │   │   ├── services/
│   │   │   │   ├── inquiries/
│   │   │   │   ├── quotations/
│   │   │   │   ├── bookings/
│   │   │   │   ├── analytics/
│   │   │   │   ├── messages/
│   │   │   │   ├── availability/
│   │   │   │   ├── reviews/
│   │   │   │   └── subscription/
│   │   │   ├── (admin)/              # Admin routes (protected)
│   │   │   │   ├── dashboard/
│   │   │   │   ├── users/
│   │   │   │   ├── vendors/
│   │   │   │   ├── verifications/
│   │   │   │   ├── categories/
│   │   │   │   ├── plans/
│   │   │   │   ├── reviews/
│   │   │   │   ├── disputes/
│   │   │   │   └── analytics/
│   │   │   ├── (marketplace)/        # Public SEO pages
│   │   │   │   ├── vendors/
│   │   │   │   │   └── [slug]/       # Vendor public profile
│   │   │   │   ├── [city]/           # City pages
│   │   │   │   │   └── [category]/   # City+category pages
│   │   │   │   └── categories/
│   │   │   │       └── [slug]/       # Category landing pages
│   │   │   ├── api/
│   │   │   │   └── v1/
│   │   │   │       ├── auth/
│   │   │   │       ├── events/
│   │   │   │       ├── vendors/
│   │   │   │       ├── inquiries/
│   │   │   │       ├── messages/
│   │   │   │       ├── quotations/
│   │   │   │       ├── bookings/
│   │   │   │       ├── reviews/
│   │   │   │       ├── payments/
│   │   │   │       ├── ai/
│   │   │   │       └── admin/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx              # Landing page
│   │   │   ├── not-found.tsx
│   │   │   ├── error.tsx
│   │   │   ├── robots.ts
│   │   │   └── sitemap.ts
│   │   ├── components/
│   │   │   ├── ui/                   # Shadcn base components
│   │   │   ├── shared/               # Shared across roles
│   │   │   ├── customer/             # Customer-specific
│   │   │   ├── vendor/               # Vendor-specific
│   │   │   ├── admin/                # Admin-specific
│   │   │   ├── marketplace/          # Public marketplace
│   │   │   └── ai/                   # AI feature components
│   │   ├── lib/
│   │   │   ├── supabase/
│   │   │   │   ├── client.ts
│   │   │   │   ├── server.ts
│   │   │   │   ├── middleware.ts
│   │   │   │   └── admin.ts
│   │   │   ├── auth/
│   │   │   ├── api/
│   │   │   ├── ai/
│   │   │   ├── email/
│   │   │   ├── payments/
│   │   │   ├── storage/
│   │   │   ├── seo/
│   │   │   └── utils/
│   │   ├── hooks/                    # Custom React hooks
│   │   ├── stores/                   # Zustand stores
│   │   ├── types/                    # TypeScript types
│   │   ├── actions/                  # Server Actions
│   │   ├── validations/              # Zod schemas
│   │   ├── middleware.ts
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── tsconfig.json
├── packages/
│   ├── database/                     # DB migrations, types, seeds
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── types/
│   ├── ui/                           # Shared component library
│   ├── config/                       # Shared configs
│   │   ├── eslint/
│   │   ├── typescript/
│   │   └── tailwind/
│   └── utils/                        # Shared utilities
├── infrastructure/
│   ├── supabase/
│   │   ├── functions/                # Edge Functions
│   │   └── config.toml
│   └── vercel/
│       └── vercel.json
├── docs/                             # Architecture docs (this folder)
├── .github/
│   └── workflows/                    # CI/CD pipelines
├── package.json                      # Root workspace
├── pnpm-workspace.yaml
└── turbo.json
```

---

## 3. Authentication Architecture

```
Registration Flow:
  User → /register → Role Selection (Customer/Vendor)
       → Supabase Auth (email or Google)
       → Email Verification
       → Profile Creation (trigger in DB)
       → Onboarding Wizard
       → Dashboard

Session Management:
  - Supabase JWT (access token: 1 hour, refresh: 7 days)
  - Server-side session via @supabase/ssr
  - Middleware-based route protection
  - Role-based route guards

Role Enforcement:
  - DB: RLS policies on every table
  - Middleware: Route group protection
  - API: Server-side role verification on every request
  - UI: Component-level role checks
```

---

## 4. Data Flow Architecture

```
Customer Inquiry Flow:
  Customer → Selects Event
           → Browses/Searches Vendors
           → Submits Inquiry (with event details)
           → Conversation Thread Created
           → Vendor Notified (in-app + email)
           → Vendor Reviews & Responds with Quotation
           → Customer Reviews Quotation
           → Customer Accepts/Rejects/Negotiates
           → [Accept] → Booking Created → Payment (future)
           → [Reject] → Thread archived
           → [Negotiate] → Counter message in thread

Vendor Lead Flow:
  Inquiry Received → Lead Quality Score (AI, optional)
                   → Vendor Reviews Inquiry
                   → Vendor Declines OR Creates Quotation
                   → Quotation sent in thread
                   → Negotiation loop
                   → Booking confirmed
                   → Service delivered
                   → Customer leaves review
```

---

## 5. Real-time Architecture

Supabase Realtime handles:
- New message notifications
- Conversation status updates
- Inquiry status changes
- Online presence indicators
- Booking status changes

```typescript
// Channels structure
supabase.channel(`conversation:${conversationId}`)
supabase.channel(`user:${userId}:notifications`)
supabase.channel(`vendor:${vendorId}:leads`)
```

---

## 6. Storage Architecture

Supabase Storage Buckets:
| Bucket | Access | Contents |
|---|---|---|
| `avatars` | Public | User/vendor profile images |
| `portfolios` | Public | Vendor portfolio media |
| `event-attachments` | Authenticated | Event-related files |
| `message-attachments` | Authenticated | Message media/docs |
| `verification-docs` | Admin-only | Vendor verification documents |
| `quotation-pdfs` | Authenticated | Generated quotation PDFs |

File size limits: Images 5MB, Documents 10MB, Videos 50MB  
Accepted types: JPEG, PNG, WEBP, PDF, DOCX for docs; MP4/MOV for videos

---

## 7. SEO Architecture

```
Static Generation Strategy:
  - /vendors/[slug]          → ISR (1 hour revalidation)
  - /[city]/[category]       → ISR (24 hour revalidation)
  - /categories/[slug]       → ISR (24 hour revalidation)
  - /                        → Static

Dynamic Metadata:
  - Each vendor page: name, category, city, rating, services
  - Each city page: "Event vendors in {city}"
  - Each category page: "{category} for events"
  - Open Graph images generated via Vercel OG

Structured Data (JSON-LD):
  - LocalBusiness schema for vendors
  - Service schema for vendor services
  - Review/AggregateRating for ratings
  - BreadcrumbList for navigation
```

---

## 8. Email Architecture (Resend)

Email templates using React Email:
- Welcome email (customer + vendor)
- Email verification
- New inquiry notification (vendor)
- Quotation received (customer)
- Booking confirmed (both)
- Review reminder (customer)
- Subscription confirmation
- Password reset
- Verification approved/rejected (vendor)
- System notifications digest

---

## 9. AI Architecture

```
AI Service Layer (optional):
  /lib/ai/
  ├── budget-planner.ts      → Claude API: budget allocation
  ├── checklist.ts           → Claude API: checklist generation
  ├── vendor-match.ts        → Claude API: compatibility scoring
  ├── health-score.ts        → Claude API: planning analysis
  ├── quote-analysis.ts      → Claude API: quotation comparison
  └── lead-score.ts          → Claude API: lead quality

All AI calls:
  - Return null gracefully on failure
  - Never block UI rendering
  - Cached for 24 hours (same input)
  - Displayed as "suggestions" with dismiss option
  - Never required for core workflow completion
```

---

## 10. Caching Strategy

```
Layer 1: Vercel Edge Cache
  - Public vendor pages (ISR)
  - Category/city landing pages
  - Homepage

Layer 2: TanStack Query Cache (client)
  - Vendor search results: 5 min
  - Event workspace data: 30 sec (realtime updates)
  - User profile: 5 min
  - Notifications: 30 sec

Layer 3: Server-side (Next.js cache())
  - Category list: 1 hour
  - Popular vendors: 1 hour
  - Platform statistics: 24 hours
```

---

## 11. Deployment Architecture

```
Production:
  Vercel (Frontend + API Routes + Server Actions)
    ├── Region: Mumbai (ap-south-1)
    ├── Edge Middleware: Auth + Rate Limiting
    └── ISR for marketplace pages

  Supabase (Database + Auth + Storage + Realtime)
    ├── Region: ap-south-1 (Mumbai)
    ├── Database: PostgreSQL 16
    ├── Connection Pool: PgBouncer (transaction mode)
    └── Read replicas: 1 (for analytics)

Environments:
  - local:       supabase local + localhost:3000
  - staging:     Vercel preview + Supabase staging branch
  - production:  Vercel production + Supabase production

CI/CD:
  GitHub Actions → Test → Build → Preview Deploy (PR)
                → Test → Build → Production Deploy (main)
```

---

## 12. Rate Limiting Strategy

| Endpoint | Limit |
|---|---|
| Auth endpoints | 10 req/min per IP |
| Search/browse | 60 req/min per user |
| Inquiry submission | 20 req/hour per user |
| Message send | 100 req/min per user |
| AI features | 10 req/min per user |
| File upload | 20 req/hour per user |
| Public API | 100 req/min per IP |

Implemented via Vercel middleware + Upstash Redis (or in-memory for MVP).
