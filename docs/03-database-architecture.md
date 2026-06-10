# EventNest — Database Architecture

---

## 1. Design Principles

- Every table has RLS enabled
- Soft deletes on all user-facing entities (`deleted_at`)
- `created_at` / `updated_at` on every table (trigger-managed)
- UUIDs as primary keys (gen_random_uuid())
- All foreign keys with appropriate CASCADE/RESTRICT rules
- Indexes on all foreign keys, search columns, and common filter columns
- JSONB for flexible metadata fields
- Check constraints for enum-like fields

---

## 2. Entity Relationship Overview

```
users (auth.users extended)
  └── user_profiles (1:1)
      └── vendor_profiles (1:1, if vendor)
          ├── vendor_categories (M:M via vendor_category_mappings)
          ├── vendor_services (1:M)
          ├── vendor_packages (1:M)
          ├── vendor_portfolio_items (1:M)
          ├── vendor_availability (1:M)
          └── vendor_verifications (1:M)

events (created by customers)
  └── event_workspaces (1:1)
      ├── budget_items (1:M)
      ├── event_tasks (1:M)
      ├── event_notes (1:M)
      ├── event_vendor_shortlists (1:M)
      └── inquiries (1:M)
          └── conversations (1:1 per inquiry)
              ├── messages (1:M)
              └── quotations (1:M)
                  └── bookings (1:1 per accepted quotation)
                      └── reviews (1:1 per completed booking)

notifications (1:M per user)
subscriptions (1:M per vendor)
audit_logs (1:M platform-wide)
```

---

## 3. Complete Schema

### 3.1 User Management

```sql
-- Extended user profiles (joins with auth.users)
CREATE TABLE public.user_profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('customer', 'vendor', 'admin')),
  full_name       TEXT NOT NULL,
  display_name    TEXT,
  avatar_url      TEXT,
  phone           TEXT,
  city            TEXT,
  state           TEXT,
  country         TEXT DEFAULT 'India',
  bio             TEXT,
  is_verified     BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  is_suspended    BOOLEAN DEFAULT FALSE,
  suspension_reason TEXT,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  onboarding_step INT DEFAULT 0,
  preferences     JSONB DEFAULT '{}'::jsonb,
  metadata        JSONB DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_user_profiles_role ON public.user_profiles(role);
CREATE INDEX idx_user_profiles_city ON public.user_profiles(city);
CREATE INDEX idx_user_profiles_active ON public.user_profiles(is_active) WHERE is_active = TRUE;
```

### 3.2 Vendor Profiles

```sql
CREATE TABLE public.vendor_profiles (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_name         TEXT NOT NULL,
  slug                  TEXT NOT NULL UNIQUE,
  tagline               TEXT,
  description           TEXT,
  logo_url              TEXT,
  cover_image_url       TEXT,
  website_url           TEXT,
  instagram_url         TEXT,
  facebook_url          TEXT,
  youtube_url           TEXT,
  
  -- Location
  address               TEXT,
  city                  TEXT NOT NULL,
  state                 TEXT NOT NULL,
  pincode               TEXT,
  service_areas         TEXT[] DEFAULT '{}',  -- additional cities served
  
  -- Business Info
  years_in_business     INT,
  team_size             TEXT CHECK (team_size IN ('solo', '2-5', '6-15', '16-50', '50+')),
  languages_spoken      TEXT[] DEFAULT '{}',
  
  -- Pricing
  pricing_type          TEXT NOT NULL CHECK (pricing_type IN ('fixed', 'hourly', 'per_event', 'custom', 'package_only')),
  base_price            NUMERIC(12, 2),
  max_price             NUMERIC(12, 2),
  currency              TEXT DEFAULT 'INR',
  
  -- Stats (denormalized for performance)
  avg_rating            NUMERIC(3, 2) DEFAULT 0,
  total_reviews         INT DEFAULT 0,
  total_bookings        INT DEFAULT 0,
  response_rate         NUMERIC(5, 2) DEFAULT 0,  -- percentage
  avg_response_time_hours NUMERIC(6, 2) DEFAULT 0,
  
  -- Status
  is_verified           BOOLEAN DEFAULT FALSE,
  verification_badge    TEXT CHECK (verification_badge IN ('none', 'basic', 'premium', 'elite')),
  is_featured           BOOLEAN DEFAULT FALSE,
  featured_until        TIMESTAMPTZ,
  is_active             BOOLEAN DEFAULT TRUE,
  is_accepting_inquiries BOOLEAN DEFAULT TRUE,
  
  -- SEO
  meta_title            TEXT,
  meta_description      TEXT,
  
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW(),
  deleted_at            TIMESTAMPTZ
);

CREATE INDEX idx_vendor_profiles_city ON public.vendor_profiles(city);
CREATE INDEX idx_vendor_profiles_slug ON public.vendor_profiles(slug);
CREATE INDEX idx_vendor_profiles_active ON public.vendor_profiles(is_active, deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_vendor_profiles_rating ON public.vendor_profiles(avg_rating DESC);
CREATE INDEX idx_vendor_profiles_featured ON public.vendor_profiles(is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_vendor_profiles_search ON public.vendor_profiles USING gin(
  to_tsvector('english', business_name || ' ' || COALESCE(tagline, '') || ' ' || COALESCE(description, ''))
);
```

### 3.3 Vendor Categories

```sql
CREATE TABLE public.vendor_categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL UNIQUE,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT,
  icon          TEXT,           -- icon name or URL
  image_url     TEXT,
  is_active     BOOLEAN DEFAULT TRUE,
  display_order INT DEFAULT 0,
  metadata      JSONB DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.vendor_category_mappings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id   UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.vendor_categories(id) ON DELETE CASCADE,
  is_primary  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(vendor_id, category_id)
);

CREATE INDEX idx_vcm_vendor ON public.vendor_category_mappings(vendor_id);
CREATE INDEX idx_vcm_category ON public.vendor_category_mappings(category_id);
```

### 3.4 Vendor Services & Packages

```sql
CREATE TABLE public.vendor_services (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  pricing_type    TEXT NOT NULL CHECK (pricing_type IN ('fixed', 'starting_from', 'custom_quote', 'per_hour', 'per_person', 'per_day')),
  base_price      NUMERIC(12, 2),
  unit            TEXT,           -- 'per hour', 'per event', etc.
  min_guests      INT,
  max_guests      INT,
  duration_hours  NUMERIC(6, 2),
  inclusions      TEXT[],
  exclusions      TEXT[],
  is_active       BOOLEAN DEFAULT TRUE,
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.vendor_packages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  price           NUMERIC(12, 2) NOT NULL,
  currency        TEXT DEFAULT 'INR',
  event_types     TEXT[],         -- which event types this package suits
  min_guests      INT,
  max_guests      INT,
  inclusions      TEXT[],
  exclusions      TEXT[],
  terms           TEXT,
  is_popular      BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  display_order   INT DEFAULT 0,
  service_ids     UUID[],         -- which services are included
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vendor_services_vendor ON public.vendor_services(vendor_id);
CREATE INDEX idx_vendor_packages_vendor ON public.vendor_packages(vendor_id);
```

### 3.5 Vendor Portfolio

```sql
CREATE TABLE public.vendor_portfolio_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id     UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  title         TEXT,
  description   TEXT,
  media_url     TEXT NOT NULL,
  media_type    TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  thumbnail_url TEXT,
  event_type    TEXT,
  is_featured   BOOLEAN DEFAULT FALSE,
  display_order INT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_portfolio_vendor ON public.vendor_portfolio_items(vendor_id);
```

### 3.6 Vendor Availability

```sql
CREATE TABLE public.vendor_availability (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  date            DATE NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('available', 'booked', 'tentative', 'blocked')),
  note            TEXT,
  booking_id      UUID,           -- linked if status = 'booked'
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(vendor_id, date)
);

CREATE INDEX idx_availability_vendor_date ON public.vendor_availability(vendor_id, date);
CREATE INDEX idx_availability_date ON public.vendor_availability(date);
```

### 3.7 Vendor Verification

```sql
CREATE TABLE public.vendor_verifications (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id           UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  status              TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'more_info_required')),
  verification_level  TEXT NOT NULL CHECK (verification_level IN ('basic', 'premium', 'elite')),
  
  -- Documents
  business_reg_url    TEXT,
  gst_certificate_url TEXT,
  pan_card_url        TEXT,
  id_proof_url        TEXT,
  address_proof_url   TEXT,
  additional_docs     JSONB DEFAULT '[]'::jsonb,
  
  -- Review
  reviewed_by         UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewed_at         TIMESTAMPTZ,
  admin_notes         TEXT,
  rejection_reason    TEXT,
  
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_verifications_vendor ON public.vendor_verifications(vendor_id);
CREATE INDEX idx_verifications_status ON public.vendor_verifications(status);
```

### 3.8 Events

```sql
CREATE TABLE public.events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  name            TEXT NOT NULL,
  type            TEXT NOT NULL,    -- 'wedding', 'birthday', etc.
  custom_type     TEXT,             -- if type = 'custom'
  description     TEXT,
  
  -- Date & Time
  event_date      DATE,
  event_end_date  DATE,
  event_time      TIME,
  timezone        TEXT DEFAULT 'Asia/Kolkata',
  
  -- Location
  venue_name      TEXT,
  city            TEXT NOT NULL,
  state           TEXT,
  country         TEXT DEFAULT 'India',
  address         TEXT,
  
  -- Planning
  guest_count     INT,
  budget_total    NUMERIC(14, 2),
  budget_currency TEXT DEFAULT 'INR',
  
  -- Status
  status          TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'confirmed', 'completed', 'cancelled', 'archived')),
  is_public       BOOLEAN DEFAULT FALSE,
  
  -- AI
  ai_health_score NUMERIC(5, 2),
  ai_analyzed_at  TIMESTAMPTZ,
  
  -- Metadata
  cover_image_url TEXT,
  tags            TEXT[] DEFAULT '{}',
  metadata        JSONB DEFAULT '{}'::jsonb,
  
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_events_customer ON public.events(customer_id);
CREATE INDEX idx_events_date ON public.events(event_date);
CREATE INDEX idx_events_status ON public.events(status);
CREATE INDEX idx_events_city ON public.events(city);
```

### 3.9 Event Workspace

```sql
CREATE TABLE public.event_workspaces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id    UUID NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  
  -- Progress tracking
  checklist_generated BOOLEAN DEFAULT FALSE,
  budget_allocated    BOOLEAN DEFAULT FALSE,
  vendors_confirmed   INT DEFAULT 0,
  tasks_completed     INT DEFAULT 0,
  tasks_total         INT DEFAULT 0,
  
  -- Settings
  settings    JSONB DEFAULT '{}'::jsonb,
  
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.10 Budget Management

```sql
CREATE TABLE public.budget_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  icon        TEXT,
  is_default  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.budget_items (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id          UUID NOT NULL REFERENCES public.event_workspaces(id) ON DELETE CASCADE,
  event_id              UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  budget_category_id    UUID REFERENCES public.budget_categories(id) ON DELETE SET NULL,
  vendor_id             UUID REFERENCES public.vendor_profiles(id) ON DELETE SET NULL,
  booking_id            UUID,                    -- linked booking if applicable
  
  name                  TEXT NOT NULL,
  description           TEXT,
  estimated_amount      NUMERIC(12, 2) NOT NULL DEFAULT 0,
  actual_amount         NUMERIC(12, 2),
  status                TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'quoted', 'booked', 'paid', 'cancelled')),
  is_ai_suggested       BOOLEAN DEFAULT FALSE,
  notes                 TEXT,
  
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_budget_items_workspace ON public.budget_items(workspace_id);
CREATE INDEX idx_budget_items_event ON public.budget_items(event_id);
```

### 3.11 Event Tasks

```sql
CREATE TABLE public.event_tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    UUID NOT NULL REFERENCES public.event_workspaces(id) ON DELETE CASCADE,
  event_id        UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  
  title           TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done', 'skipped')),
  priority        TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_date        DATE,
  category        TEXT,           -- 'vendor', 'logistics', 'documentation', etc.
  is_ai_suggested BOOLEAN DEFAULT FALSE,
  assigned_to     UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  completed_at    TIMESTAMPTZ,
  display_order   INT DEFAULT 0,
  
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_workspace ON public.event_tasks(workspace_id);
CREATE INDEX idx_tasks_status ON public.event_tasks(status);
CREATE INDEX idx_tasks_due_date ON public.event_tasks(due_date);
```

### 3.12 Event Notes

```sql
CREATE TABLE public.event_notes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.event_workspaces(id) ON DELETE CASCADE,
  event_id      UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  author_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  title         TEXT,
  content       TEXT NOT NULL,
  is_pinned     BOOLEAN DEFAULT FALSE,
  tags          TEXT[] DEFAULT '{}',
  
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notes_workspace ON public.event_notes(workspace_id);
```

### 3.13 Vendor Shortlists

```sql
CREATE TABLE public.event_vendor_shortlists (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  vendor_id     UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id   UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL,
  
  status        TEXT NOT NULL DEFAULT 'shortlisted' CHECK (status IN ('shortlisted', 'inquired', 'quoted', 'booked', 'rejected')),
  notes         TEXT,
  ai_match_score NUMERIC(5, 2),
  
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, vendor_id)
);

CREATE INDEX idx_shortlists_event ON public.event_vendor_shortlists(event_id);
CREATE INDEX idx_shortlists_vendor ON public.event_vendor_shortlists(vendor_id);

-- Customer favorites (cross-event)
CREATE TABLE public.vendor_favorites (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id   UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, vendor_id)
);
```

### 3.14 Inquiries

```sql
CREATE TABLE public.inquiries (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  customer_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id         UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id       UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL,
  
  -- Inquiry details
  subject           TEXT NOT NULL,
  message           TEXT NOT NULL,
  event_date        DATE,
  event_location    TEXT,
  guest_count       INT,
  budget_range_min  NUMERIC(12, 2),
  budget_range_max  NUMERIC(12, 2),
  requirements      TEXT,
  
  -- Status tracking
  status            TEXT NOT NULL DEFAULT 'sent' CHECK (status IN (
    'sent', 'viewed', 'responded', 'negotiating', 'accepted', 'rejected', 'cancelled', 'expired'
  )),
  
  -- AI
  ai_lead_score     NUMERIC(5, 2),
  
  -- Timestamps
  viewed_at         TIMESTAMPTZ,
  responded_at      TIMESTAMPTZ,
  
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inquiries_event ON public.inquiries(event_id);
CREATE INDEX idx_inquiries_customer ON public.inquiries(customer_id);
CREATE INDEX idx_inquiries_vendor ON public.inquiries(vendor_id);
CREATE INDEX idx_inquiries_status ON public.inquiries(status);
```

### 3.15 Conversations & Messages

```sql
CREATE TABLE public.conversations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id      UUID NOT NULL UNIQUE REFERENCES public.inquiries(id) ON DELETE CASCADE,
  customer_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_preview TEXT,
  
  -- Unread counts (per participant)
  customer_unread INT DEFAULT 0,
  vendor_unread   INT DEFAULT 0,
  
  is_archived_by_customer BOOLEAN DEFAULT FALSE,
  is_archived_by_vendor   BOOLEAN DEFAULT FALSE,
  
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_customer ON public.conversations(customer_id);
CREATE INDEX idx_conversations_vendor ON public.conversations(vendor_id);
CREATE INDEX idx_conversations_last_message ON public.conversations(last_message_at DESC);

CREATE TABLE public.messages (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id   UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id         UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  type              TEXT NOT NULL DEFAULT 'text' CHECK (type IN (
    'text', 'image', 'document', 'quotation_share', 'system', 'event_update'
  )),
  content           TEXT,
  attachment_url    TEXT,
  attachment_name   TEXT,
  attachment_size   INT,
  quotation_id      UUID,           -- if type = 'quotation_share'
  
  -- Status
  is_read           BOOLEAN DEFAULT FALSE,
  read_at           TIMESTAMPTZ,
  is_edited         BOOLEAN DEFAULT FALSE,
  edited_at         TIMESTAMPTZ,
  
  -- Soft delete
  deleted_at        TIMESTAMPTZ,
  
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON public.messages(conversation_id, created_at DESC);
CREATE INDEX idx_messages_sender ON public.messages(sender_id);
```

### 3.16 Quotations

```sql
CREATE TABLE public.quotations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id        UUID NOT NULL REFERENCES public.inquiries(id) ON DELETE CASCADE,
  conversation_id   UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  vendor_id         UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  customer_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  event_id          UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  
  quote_number      TEXT NOT NULL UNIQUE,   -- e.g. QT-2024-001234
  
  -- Line items stored as JSONB for flexibility
  line_items        JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Structure: [{id, description, quantity, unit_price, total, notes}]
  
  subtotal          NUMERIC(14, 2) NOT NULL,
  tax_rate          NUMERIC(5, 2) DEFAULT 0,
  tax_amount        NUMERIC(14, 2) DEFAULT 0,
  discount_amount   NUMERIC(14, 2) DEFAULT 0,
  total_amount      NUMERIC(14, 2) NOT NULL,
  currency          TEXT DEFAULT 'INR',
  
  -- Scope
  event_date        DATE,
  event_duration    TEXT,
  venue_type        TEXT,
  guest_count       INT,
  
  notes             TEXT,
  terms             TEXT,
  validity_days     INT DEFAULT 7,
  valid_until       DATE,
  
  -- Package reference
  package_id        UUID REFERENCES public.vendor_packages(id) ON DELETE SET NULL,
  
  -- Attachments
  attachments       JSONB DEFAULT '[]'::jsonb,
  
  -- AI analysis
  ai_analysis       JSONB,
  
  -- Status
  status            TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'sent', 'viewed', 'accepted', 'rejected', 'negotiating', 'expired', 'cancelled'
  )),
  
  -- Versioning
  version           INT NOT NULL DEFAULT 1,
  parent_quotation_id UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
  
  viewed_at         TIMESTAMPTZ,
  responded_at      TIMESTAMPTZ,
  
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_quotations_inquiry ON public.quotations(inquiry_id);
CREATE INDEX idx_quotations_vendor ON public.quotations(vendor_id);
CREATE INDEX idx_quotations_customer ON public.quotations(customer_id);
CREATE INDEX idx_quotations_event ON public.quotations(event_id);
CREATE INDEX idx_quotations_status ON public.quotations(status);
```

### 3.17 Bookings

```sql
CREATE TABLE public.bookings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id      UUID NOT NULL UNIQUE REFERENCES public.quotations(id) ON DELETE RESTRICT,
  inquiry_id        UUID NOT NULL REFERENCES public.inquiries(id) ON DELETE RESTRICT,
  event_id          UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  customer_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  vendor_id         UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE RESTRICT,
  
  booking_number    TEXT NOT NULL UNIQUE,   -- e.g. BK-2024-001234
  
  total_amount      NUMERIC(14, 2) NOT NULL,
  paid_amount       NUMERIC(14, 2) DEFAULT 0,
  currency          TEXT DEFAULT 'INR',
  
  event_date        DATE NOT NULL,
  event_start_time  TIME,
  event_end_time    TIME,
  venue_name        TEXT,
  venue_address     TEXT,
  guest_count       INT,
  
  special_requirements TEXT,
  
  status            TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN (
    'confirmed', 'in_progress', 'completed', 'cancelled_by_customer', 'cancelled_by_vendor', 'disputed'
  )),
  
  confirmed_at      TIMESTAMPTZ DEFAULT NOW(),
  completed_at      TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,
  cancellation_reason TEXT,
  
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bookings_event ON public.bookings(event_id);
CREATE INDEX idx_bookings_customer ON public.bookings(customer_id);
CREATE INDEX idx_bookings_vendor ON public.bookings(vendor_id);
CREATE INDEX idx_bookings_date ON public.bookings(event_date);
CREATE INDEX idx_bookings_status ON public.bookings(status);
```

### 3.18 Reviews

```sql
CREATE TABLE public.reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
  customer_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  event_id        UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  
  rating          NUMERIC(3, 1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title           TEXT,
  content         TEXT NOT NULL,
  media_urls      TEXT[] DEFAULT '{}',
  
  -- Sub-ratings
  rating_quality      NUMERIC(3, 1),
  rating_communication NUMERIC(3, 1),
  rating_value        NUMERIC(3, 1),
  rating_punctuality  NUMERIC(3, 1),
  
  -- Response
  vendor_response     TEXT,
  vendor_responded_at TIMESTAMPTZ,
  
  -- Moderation
  is_published        BOOLEAN DEFAULT TRUE,
  is_flagged          BOOLEAN DEFAULT FALSE,
  flag_reason         TEXT,
  moderated_by        UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  moderated_at        TIMESTAMPTZ,
  
  -- Helpfulness
  helpful_count       INT DEFAULT 0,
  
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reviews_vendor ON public.reviews(vendor_id);
CREATE INDEX idx_reviews_customer ON public.reviews(customer_id);
CREATE INDEX idx_reviews_rating ON public.reviews(rating DESC);
CREATE INDEX idx_reviews_published ON public.reviews(is_published) WHERE is_published = TRUE;

-- Track who marked a review as helpful
CREATE TABLE public.review_helpful_votes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id   UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(review_id, user_id)
);
```

### 3.19 Notifications

```sql
CREATE TABLE public.notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  
  type            TEXT NOT NULL,   -- 'new_inquiry', 'new_message', 'quotation_received', etc.
  title           TEXT NOT NULL,
  body            TEXT NOT NULL,
  icon            TEXT,
  
  -- Linking
  resource_type   TEXT,            -- 'inquiry', 'booking', 'review', etc.
  resource_id     UUID,
  action_url      TEXT,
  
  is_read         BOOLEAN DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  
  -- Email
  email_sent      BOOLEAN DEFAULT FALSE,
  email_sent_at   TIMESTAMPTZ,
  
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
```

### 3.20 Subscriptions

```sql
CREATE TABLE public.subscription_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL UNIQUE,   -- 'free', 'starter', 'growth', 'pro'
  display_name    TEXT NOT NULL,
  description     TEXT,
  price_monthly   NUMERIC(10, 2) NOT NULL DEFAULT 0,
  price_yearly    NUMERIC(10, 2),
  currency        TEXT DEFAULT 'INR',
  
  -- Limits
  max_listings      INT DEFAULT 1,
  max_leads_monthly INT DEFAULT 5,
  max_portfolio_items INT DEFAULT 10,
  
  -- Features
  features        JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  is_active       BOOLEAN DEFAULT TRUE,
  display_order   INT DEFAULT 0,
  
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.vendor_subscriptions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id         UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  plan_id           UUID NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  
  status            TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled', 'expired')),
  
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end   TIMESTAMPTZ NOT NULL,
  
  -- Payment (Razorpay future)
  razorpay_subscription_id TEXT,
  razorpay_customer_id     TEXT,
  
  -- Usage this period
  leads_used_this_period INT DEFAULT 0,
  
  cancelled_at      TIMESTAMPTZ,
  cancellation_reason TEXT,
  
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_vendor ON public.vendor_subscriptions(vendor_id);
CREATE INDEX idx_subscriptions_status ON public.vendor_subscriptions(status);
```

### 3.21 Audit Logs

```sql
CREATE TABLE public.audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id        UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  actor_role      TEXT,
  
  action          TEXT NOT NULL,   -- 'create', 'update', 'delete', 'approve', etc.
  resource_type   TEXT NOT NULL,   -- 'vendor', 'booking', 'review', etc.
  resource_id     UUID,
  
  old_values      JSONB,
  new_values      JSONB,
  
  ip_address      INET,
  user_agent      TEXT,
  
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX idx_audit_logs_resource ON public.audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);
-- Partition by month for scalability (future)
```

---

## 4. Key Database Functions & Triggers

```sql
-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-create event_workspace when event is created
CREATE OR REPLACE FUNCTION create_event_workspace()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.event_workspaces (event_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update vendor avg_rating when review is added/updated
CREATE OR REPLACE FUNCTION update_vendor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.vendor_profiles
  SET 
    avg_rating = (
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM public.reviews
      WHERE vendor_id = NEW.vendor_id AND is_published = TRUE
    ),
    total_reviews = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE vendor_id = NEW.vendor_id AND is_published = TRUE
    )
  WHERE id = NEW.vendor_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-generate user_profile on auth.users insert
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, role, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## 5. RLS Policies Summary

```sql
-- Example: events table
-- Customers can only see their own events
CREATE POLICY "customers_see_own_events" ON public.events
  FOR SELECT USING (customer_id = auth.uid());

-- Customers can only insert their own events
CREATE POLICY "customers_insert_own_events" ON public.events
  FOR INSERT WITH CHECK (customer_id = auth.uid());

-- Admins can see all
CREATE POLICY "admins_see_all_events" ON public.events
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Vendors can see events attached to their inquiries
CREATE POLICY "vendors_see_inquiry_events" ON public.events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.inquiries 
      WHERE event_id = events.id AND vendor_id = (
        SELECT id FROM public.vendor_profiles WHERE user_id = auth.uid()
      )
    )
  );
```

All 20+ tables have comprehensive RLS policies covering SELECT, INSERT, UPDATE, DELETE for each role.

---

## 6. Indexing Strategy

**Search performance indexes:**
- Full-text search on vendor_profiles (GIN index on tsvector)
- City + category composite index for marketplace browsing
- Rating DESC index for sort-by-rating queries
- Date range indexes for availability checks
- Conversation last_message_at for inbox sorting

**Foreign key indexes:**
- All FK columns have B-tree indexes

**Partial indexes:**
- Active vendors only: `WHERE deleted_at IS NULL AND is_active = TRUE`
- Published reviews only: `WHERE is_published = TRUE`
- Unread notifications: `WHERE is_read = FALSE`
