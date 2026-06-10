# EventNest — Product Requirements Document

**Version:** 1.0  
**Date:** 2026-06-10  
**Status:** Approved for Implementation

---

## 1. Executive Summary

EventNest is a production-ready, scalable SaaS platform for the Indian event industry. It is a complete event ecosystem — not merely a vendor marketplace and not merely an event management tool. It unifies vendor discovery, event planning, communication, quotation management, budget tracking, and AI-assisted decision-making into a single centralized platform.

**Target Market:** India (primary), with architecture capable of expansion to Southeast Asia  
**Currency:** INR (₹)  
**Primary Monetization:** Vendor subscriptions, featured listings, lead generation fees, future booking commissions

---

## 2. Problem Statement

Event planning in India is fragmented. Customers:
- Discover vendors through WhatsApp, Instagram, and word-of-mouth
- Manage quotations via scattered email and message threads
- Track budgets in spreadsheets
- Have no central coordination layer

Vendors:
- Have no professional digital presence platform built for India
- Lose leads through scattered communication
- Cannot manage their business pipeline efficiently

**EventNest solves both sides simultaneously.**

---

## 3. Users and Roles

### 3.1 Customer
Individuals, families, organizations, or institutions planning events.

**Goals:**
- Plan events end-to-end from a single platform
- Discover and compare vendors transparently
- Manage budgets, bookings, and communications in one place
- Reduce planning stress and prevent oversights

**Frustrations:**
- No central coordination — everything is scattered
- Lack of transparent pricing
- No way to compare vendors objectively
- Communication happening in too many places

### 3.2 Vendor
Businesses providing event-related services.

**Goals:**
- Get discovered by relevant customers
- Manage leads and conversions professionally
- Build a trusted digital presence
- Track business performance and growth

**Frustrations:**
- Over-reliance on personal referrals
- No professional tools built for Indian event businesses
- Difficulty managing multiple inquiries simultaneously
- No analytics to understand what works

### 3.3 Administrator
Platform operators managing marketplace health.

**Goals:**
- Maintain quality, safety, and trust
- Grow both customer and vendor sides
- Resolve disputes fairly
- Monitor platform health

---

## 4. Core Architectural Principle: Event-First Design

**Every customer workflow revolves around an Event Workspace.**

1. Customer registers → completes profile
2. Customer creates an Event (name, type, date, location, budget, guest count)
3. An Event Workspace is automatically provisioned
4. ALL subsequent activities — vendor browsing, shortlisting, inquiries, quotations, bookings, budgets, tasks, notes, communications — are anchored to a specific Event

This is non-negotiable. The Event is the atomic unit of the customer experience.

---

## 5. Supported Event Types

**Social Events:** Wedding, Engagement, Birthday, Anniversary, Baby Shower, Housewarming, Graduation  
**Religious Events:** Puja, Naming Ceremony, Thread Ceremony, Religious Gathering  
**Corporate Events:** Conference, Product Launch, Corporate Party, Team Outing, Award Night  
**Educational/Community:** College Festival, Community Gathering, Cultural Program  
**Custom:** Administrator-managed custom event types

---

## 6. Vendor Categories

Dynamic, administrator-managed. Initial categories:

| Category | Examples |
|---|---|
| Venues | Banquet halls, farmhouses, rooftops, resorts |
| Catering | Full catering, live counters, dessert stations |
| Decoration | Floral, theme, lighting, backdrop |
| Photography | Wedding, candid, pre-wedding |
| Videography | Cinematic, documentary, drone |
| Music & DJ | DJ services, live bands, orchestras |
| Makeup & Beauty | Bridal makeup, grooming, hair styling |
| Event Planning | Full planners, day coordinators |
| Transportation | Vintage cars, luxury fleets, shuttle services |
| Rentals | Furniture, tents, equipment |
| Sound & Lighting | PA systems, stage lighting |
| Entertainment | Anchor, host, performers, magicians |
| Florist | Fresh arrangements, centerpieces |
| Invitation Design | Digital and print invitations |
| Security | Event security, crowd management |
| Wedding Design | Mandap design, mehendi, sangeet decor |
| Honeymoon & Travel | Travel packages, hotel bookings |

Vendors can belong to multiple categories. New categories added by administrators take effect immediately.

---

## 7. Feature Requirements

### 7.1 Authentication & Onboarding
- Email + password registration
- Google OAuth
- Role selection during registration (Customer / Vendor)
- Email verification
- Onboarding wizard per role (3-step guided setup)
- Profile completeness indicators

### 7.2 Customer Features
- **Event Management:** Create, edit, archive, delete events
- **Event Workspace:** Per-event command center
- **Vendor Discovery:** Browse, search, filter by city/category/price/rating/capacity/availability/budget
- **Vendor Comparison:** Side-by-side vendor comparison (up to 4)
- **Shortlisting:** Save vendors to event-specific shortlists
- **Favorites:** Cross-event vendor favorites list
- **Inquiry Submission:** Single vendor or broadcast to multiple vendors
- **Quotation Management:** View, compare, negotiate, accept, reject quotations
- **Booking Management:** Track confirmed bookings per event
- **Budget Management:** Define budget, allocate by category, track spending
- **Task Management:** Event-specific task lists with due dates
- **Notes:** Free-form event notes
- **Communication:** Full in-platform messaging with vendors
- **Timeline View:** Visual event planning timeline
- **Spending Analysis:** Budget vs. actual spending charts

### 7.3 Vendor Features
- **Profile Management:** Complete business profile with logo, gallery, description
- **Portfolio:** Upload images, videos, and featured work
- **Service Listings:** Define services with pricing tiers
- **Package Builder:** Create bundled service packages
- **Availability Calendar:** Mark available / unavailable dates
- **Inquiry Dashboard:** Receive, review, respond to inquiries
- **Quotation Builder:** Create detailed quotations with custom line items
- **Booking Management:** Track active, completed, cancelled bookings
- **Communication:** Full in-platform messaging with customers
- **Analytics:** Profile views, inquiry rates, conversion rates, revenue trends
- **Lead Intelligence:** AI-powered lead quality scores
- **Review Management:** View and respond to customer reviews
- **Verification:** Submit business documents for trust badge
- **Subscription Management:** Manage plan, billing, and features

### 7.4 Administrator Features
- **User Management:** View, suspend, ban users
- **Vendor Management:** Approve, reject, suspend vendors
- **Verification Workflow:** Review documents, approve/reject verification
- **Category Management:** Create, edit, reorder, deactivate categories
- **Subscription Plans:** Define plans, features, and pricing
- **Content Moderation:** Review reports, moderate reviews
- **Dispute Resolution:** Handle booking and review disputes
- **Analytics Dashboard:** Platform-wide metrics
- **Platform Configuration:** Feature flags, settings, maintenance mode

### 7.5 Communication System
- Thread-based messaging anchored to inquiry
- Real-time messaging via Supabase Realtime
- Message types: text, image, document, quotation, system notification
- Read receipts and delivery status
- Notification system (in-app + email)
- Conversation history with search

### 7.6 Quotation System
- Customer submits inquiry with event details
- Vendor creates quotation with:
  - Line items (service, quantity, unit price, total)
  - Package references
  - Custom notes
  - Validity period
  - Terms and conditions
  - Attachments
- Customer can accept, reject, or counter-propose
- Accepted quotation triggers booking creation
- PDF generation for quotations

### 7.7 Review System
- Available only after booking completion
- Star rating (1–5) with half-star support
- Written review with character limits
- Media uploads (photos of event)
- Verified booking badge
- Vendor response to reviews
- Helpfulness voting
- Administrator moderation

### 7.8 Subscription System

**Vendor Plans:**

| Feature | Free | Starter | Growth | Pro |
|---|---|---|---|---|
| Active listings | 1 | 3 | 10 | Unlimited |
| Monthly leads | 5 | 20 | 100 | Unlimited |
| Portfolio images | 10 | 50 | 200 | Unlimited |
| Analytics | Basic | Standard | Advanced | Full |
| Featured placement | No | No | Yes | Priority |
| Verification eligible | No | Yes | Yes | Yes |
| AI lead scoring | No | No | Yes | Yes |
| Price (INR/month) | ₹0 | ₹999 | ₹2,999 | ₹7,999 |

### 7.9 AI Features (Optional Enhancement Layer)

**All AI features are opt-in. The platform is fully functional without them.**

| Feature | Description |
|---|---|
| Budget Planner | Suggest spending allocations by event type/guests/location/budget |
| Checklist Generator | Recommend planning tasks and milestones |
| Vendor Recommendation Engine | Calculate vendor compatibility scores |
| Event Health Score | Analyze planning completeness |
| Quote Analysis | Compare quotations against marketplace averages |
| Lead Quality Score | Help vendors prioritize inquiries |
| Planning Suggestions | Context-aware planning tips |
| Timeline Optimizer | Suggest optimal planning timelines |

---

## 8. Non-Functional Requirements

### 8.1 Performance
- Page load: < 2s for 95th percentile (Vercel Edge)
- API response: < 200ms for simple queries, < 1s for complex
- Real-time messaging latency: < 500ms
- Image delivery via CDN with lazy loading

### 8.2 Scalability
- Horizontal scaling via Vercel serverless
- Database connection pooling via Supabase (PgBouncer)
- Read replicas for heavy analytics queries
- Edge caching for public marketplace pages

### 8.3 Security
- OWASP Top 10 compliance
- RLS (Row Level Security) on all Supabase tables
- JWT with short expiry + refresh token rotation
- Rate limiting on all public endpoints
- Input validation (Zod) on all API routes
- File upload validation (type, size, virus scanning)
- Audit logs for all sensitive operations
- CSRF protection on mutations

### 8.4 SEO
- Static generation for vendor/category/city pages
- Dynamic metadata and Open Graph
- JSON-LD schema markup
- XML sitemaps (auto-generated)
- Canonical URLs
- Core Web Vitals optimization

### 8.5 Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigation throughout
- Screen reader support
- Focus management
- Color contrast ratios

### 8.6 Mobile
- Mobile-first responsive design
- Touch-optimized interactions
- Progressive Web App (PWA) capabilities
- Optimized for 4G Indian network conditions

---

## 9. Business Rules

1. A customer cannot submit an inquiry without an active event
2. A vendor cannot receive bookings without a verified account (configurable)
3. Reviews can only be submitted after a booking is marked complete
4. A quotation expires after its defined validity period
5. An accepted quotation cannot be retracted by the vendor
6. Subscription downgrades take effect at the end of the billing period
7. Deleted events are soft-deleted and retained for 90 days
8. Messages cannot be deleted (audit trail requirement)
9. Vendors must have at least one active service to appear in search
10. Administrators can override any business rule on a case-by-case basis

---

## 10. Success Metrics

| Metric | Target (Year 1) |
|---|---|
| Registered customers | 50,000 |
| Active vendors | 5,000 |
| Events created | 75,000 |
| Inquiries submitted | 200,000 |
| Bookings completed | 25,000 |
| Platform GMV | ₹50 Crore |
| Vendor subscription revenue | ₹2 Crore ARR |
| NPS Score | > 50 |
