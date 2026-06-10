-- ============================================================
-- EventNest Initial Schema Migration
-- Version: 00001
-- Description: Complete initial schema for EventNest platform
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ============================================================
-- SECTION 1: USER PROFILES
-- ============================================================

CREATE TABLE public.user_profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role                  TEXT NOT NULL CHECK (role IN ('customer', 'vendor', 'admin')),
  full_name             TEXT NOT NULL,
  display_name          TEXT,
  avatar_url            TEXT,
  phone                 TEXT,
  city                  TEXT,
  state                 TEXT,
  country               TEXT DEFAULT 'India',
  bio                   TEXT,
  is_verified           BOOLEAN DEFAULT FALSE,
  is_active             BOOLEAN DEFAULT TRUE,
  is_suspended          BOOLEAN DEFAULT FALSE,
  suspension_reason     TEXT,
  onboarding_completed  BOOLEAN DEFAULT FALSE,
  onboarding_step       INT DEFAULT 0,
  preferences           JSONB DEFAULT '{}'::jsonb,
  metadata              JSONB DEFAULT '{}'::jsonb,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW(),
  deleted_at            TIMESTAMPTZ
);

CREATE INDEX idx_user_profiles_role ON public.user_profiles(role);
CREATE INDEX idx_user_profiles_city ON public.user_profiles(city);
CREATE INDEX idx_user_profiles_active ON public.user_profiles(is_active) WHERE is_active = TRUE;

-- ============================================================
-- SECTION 2: VENDOR CATEGORIES
-- ============================================================

CREATE TABLE public.vendor_categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL UNIQUE,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT,
  icon          TEXT,
  image_url     TEXT,
  is_active     BOOLEAN DEFAULT TRUE,
  display_order INT DEFAULT 0,
  metadata      JSONB DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vendor_categories_slug ON public.vendor_categories(slug);
CREATE INDEX idx_vendor_categories_active ON public.vendor_categories(is_active, display_order) WHERE is_active = TRUE;

-- ============================================================
-- SECTION 3: VENDOR PROFILES
-- ============================================================

CREATE TABLE public.vendor_profiles (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   UUID NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_name             TEXT NOT NULL,
  slug                      TEXT NOT NULL UNIQUE,
  tagline                   TEXT,
  description               TEXT,
  logo_url                  TEXT,
  cover_image_url           TEXT,
  website_url               TEXT,
  instagram_url             TEXT,
  facebook_url              TEXT,
  youtube_url               TEXT,
  address                   TEXT,
  city                      TEXT NOT NULL,
  state                     TEXT NOT NULL,
  pincode                   TEXT,
  service_areas             TEXT[] DEFAULT '{}',
  years_in_business         INT,
  team_size                 TEXT CHECK (team_size IN ('solo', '2-5', '6-15', '16-50', '50+')),
  languages_spoken          TEXT[] DEFAULT '{}',
  pricing_type              TEXT NOT NULL DEFAULT 'custom' CHECK (pricing_type IN ('fixed', 'hourly', 'per_event', 'custom', 'package_only')),
  base_price                NUMERIC(12, 2),
  max_price                 NUMERIC(12, 2),
  currency                  TEXT DEFAULT 'INR',
  avg_rating                NUMERIC(3, 2) DEFAULT 0,
  total_reviews             INT DEFAULT 0,
  total_bookings            INT DEFAULT 0,
  response_rate             NUMERIC(5, 2) DEFAULT 0,
  avg_response_time_hours   NUMERIC(6, 2) DEFAULT 0,
  is_verified               BOOLEAN DEFAULT FALSE,
  verification_badge        TEXT DEFAULT 'none' CHECK (verification_badge IN ('none', 'basic', 'premium', 'elite')),
  is_featured               BOOLEAN DEFAULT FALSE,
  featured_until            TIMESTAMPTZ,
  is_active                 BOOLEAN DEFAULT TRUE,
  is_accepting_inquiries    BOOLEAN DEFAULT TRUE,
  meta_title                TEXT,
  meta_description          TEXT,
  created_at                TIMESTAMPTZ DEFAULT NOW(),
  updated_at                TIMESTAMPTZ DEFAULT NOW(),
  deleted_at                TIMESTAMPTZ
);

CREATE INDEX idx_vendor_profiles_city ON public.vendor_profiles(city);
CREATE INDEX idx_vendor_profiles_slug ON public.vendor_profiles(slug);
CREATE INDEX idx_vendor_profiles_active ON public.vendor_profiles(is_active, deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_vendor_profiles_rating ON public.vendor_profiles(avg_rating DESC);
CREATE INDEX idx_vendor_profiles_featured ON public.vendor_profiles(is_featured, featured_until) WHERE is_featured = TRUE;
CREATE INDEX idx_vendor_profiles_user ON public.vendor_profiles(user_id);
CREATE INDEX idx_vendor_profiles_fts ON public.vendor_profiles USING gin(
  to_tsvector('english',
    COALESCE(business_name, '') || ' ' ||
    COALESCE(tagline, '') || ' ' ||
    COALESCE(description, '') || ' ' ||
    COALESCE(city, '')
  )
);

-- ============================================================
-- SECTION 4: VENDOR CATEGORY MAPPINGS
-- ============================================================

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

-- ============================================================
-- SECTION 5: VENDOR SERVICES
-- ============================================================

CREATE TABLE public.vendor_services (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  pricing_type    TEXT NOT NULL DEFAULT 'custom_quote' CHECK (pricing_type IN ('fixed', 'starting_from', 'custom_quote', 'per_hour', 'per_person', 'per_day')),
  base_price      NUMERIC(12, 2),
  unit            TEXT,
  min_guests      INT,
  max_guests      INT,
  duration_hours  NUMERIC(6, 2),
  inclusions      TEXT[] DEFAULT '{}',
  exclusions      TEXT[] DEFAULT '{}',
  is_active       BOOLEAN DEFAULT TRUE,
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vendor_services_vendor ON public.vendor_services(vendor_id);
CREATE INDEX idx_vendor_services_active ON public.vendor_services(vendor_id, is_active) WHERE is_active = TRUE;

-- ============================================================
-- SECTION 6: VENDOR PACKAGES
-- ============================================================

CREATE TABLE public.vendor_packages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  price           NUMERIC(12, 2) NOT NULL,
  currency        TEXT DEFAULT 'INR',
  event_types     TEXT[] DEFAULT '{}',
  min_guests      INT,
  max_guests      INT,
  inclusions      TEXT[] DEFAULT '{}',
  exclusions      TEXT[] DEFAULT '{}',
  terms           TEXT,
  is_popular      BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  display_order   INT DEFAULT 0,
  service_ids     UUID[] DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vendor_packages_vendor ON public.vendor_packages(vendor_id);

-- ============================================================
-- SECTION 7: VENDOR PORTFOLIO
-- ============================================================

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
CREATE INDEX idx_portfolio_featured ON public.vendor_portfolio_items(vendor_id, is_featured) WHERE is_featured = TRUE;

-- ============================================================
-- SECTION 8: VENDOR AVAILABILITY
-- ============================================================

CREATE TABLE public.vendor_availability (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id   UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('available', 'booked', 'tentative', 'blocked')),
  note        TEXT,
  booking_id  UUID,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(vendor_id, date)
);

CREATE INDEX idx_availability_vendor_date ON public.vendor_availability(vendor_id, date);
CREATE INDEX idx_availability_date_status ON public.vendor_availability(date, status);

-- ============================================================
-- SECTION 9: VENDOR VERIFICATIONS
-- ============================================================

CREATE TABLE public.vendor_verifications (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id             UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  status                TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'more_info_required')),
  verification_level    TEXT NOT NULL DEFAULT 'basic' CHECK (verification_level IN ('basic', 'premium', 'elite')),
  business_reg_url      TEXT,
  gst_certificate_url   TEXT,
  pan_card_url          TEXT,
  id_proof_url          TEXT,
  address_proof_url     TEXT,
  additional_docs       JSONB DEFAULT '[]'::jsonb,
  reviewed_by           UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewed_at           TIMESTAMPTZ,
  admin_notes           TEXT,
  rejection_reason      TEXT,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_verifications_vendor ON public.vendor_verifications(vendor_id);
CREATE INDEX idx_verifications_status ON public.vendor_verifications(status);

-- ============================================================
-- SECTION 10: EVENTS
-- ============================================================

CREATE TABLE public.events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL,
  custom_type     TEXT,
  description     TEXT,
  event_date      DATE,
  event_end_date  DATE,
  event_time      TIME,
  timezone        TEXT DEFAULT 'Asia/Kolkata',
  venue_name      TEXT,
  city            TEXT NOT NULL,
  state           TEXT,
  country         TEXT DEFAULT 'India',
  address         TEXT,
  guest_count     INT,
  budget_total    NUMERIC(14, 2),
  budget_currency TEXT DEFAULT 'INR',
  status          TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'confirmed', 'completed', 'cancelled', 'archived')),
  is_public       BOOLEAN DEFAULT FALSE,
  ai_health_score NUMERIC(5, 2),
  ai_analyzed_at  TIMESTAMPTZ,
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
CREATE INDEX idx_events_active ON public.events(customer_id, deleted_at) WHERE deleted_at IS NULL;

-- ============================================================
-- SECTION 11: EVENT WORKSPACES
-- ============================================================

CREATE TABLE public.event_workspaces (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id              UUID NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  checklist_generated   BOOLEAN DEFAULT FALSE,
  budget_allocated      BOOLEAN DEFAULT FALSE,
  vendors_confirmed     INT DEFAULT 0,
  tasks_completed       INT DEFAULT 0,
  tasks_total           INT DEFAULT 0,
  settings              JSONB DEFAULT '{}'::jsonb,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SECTION 12: BUDGET
-- ============================================================

CREATE TABLE public.budget_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  icon        TEXT,
  is_default  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.budget_items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id        UUID NOT NULL REFERENCES public.event_workspaces(id) ON DELETE CASCADE,
  event_id            UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  budget_category_id  UUID REFERENCES public.budget_categories(id) ON DELETE SET NULL,
  vendor_id           UUID REFERENCES public.vendor_profiles(id) ON DELETE SET NULL,
  booking_id          UUID,
  name                TEXT NOT NULL,
  description         TEXT,
  estimated_amount    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  actual_amount       NUMERIC(12, 2),
  status              TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'quoted', 'booked', 'paid', 'cancelled')),
  is_ai_suggested     BOOLEAN DEFAULT FALSE,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_budget_items_workspace ON public.budget_items(workspace_id);
CREATE INDEX idx_budget_items_event ON public.budget_items(event_id);

-- ============================================================
-- SECTION 13: EVENT TASKS
-- ============================================================

CREATE TABLE public.event_tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    UUID NOT NULL REFERENCES public.event_workspaces(id) ON DELETE CASCADE,
  event_id        UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done', 'skipped')),
  priority        TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_date        DATE,
  category        TEXT,
  is_ai_suggested BOOLEAN DEFAULT FALSE,
  assigned_to     UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  completed_at    TIMESTAMPTZ,
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_workspace ON public.event_tasks(workspace_id);
CREATE INDEX idx_tasks_status ON public.event_tasks(event_id, status);
CREATE INDEX idx_tasks_due_date ON public.event_tasks(due_date);

-- ============================================================
-- SECTION 14: EVENT NOTES
-- ============================================================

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

-- ============================================================
-- SECTION 15: VENDOR SHORTLISTS & FAVORITES
-- ============================================================

CREATE TABLE public.event_vendor_shortlists (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id        UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  vendor_id       UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id     UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL,
  status          TEXT NOT NULL DEFAULT 'shortlisted' CHECK (status IN ('shortlisted', 'inquired', 'quoted', 'booked', 'rejected')),
  notes           TEXT,
  ai_match_score  NUMERIC(5, 2),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, vendor_id)
);

CREATE INDEX idx_shortlists_event ON public.event_vendor_shortlists(event_id);
CREATE INDEX idx_shortlists_vendor ON public.event_vendor_shortlists(vendor_id);

CREATE TABLE public.vendor_favorites (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id   UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, vendor_id)
);

CREATE INDEX idx_favorites_customer ON public.vendor_favorites(customer_id);

-- ============================================================
-- SECTION 16: INQUIRIES
-- ============================================================

CREATE TABLE public.inquiries (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  customer_id       UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id         UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  category_id       UUID REFERENCES public.vendor_categories(id) ON DELETE SET NULL,
  subject           TEXT NOT NULL,
  message           TEXT NOT NULL,
  event_date        DATE,
  event_location    TEXT,
  guest_count       INT,
  budget_range_min  NUMERIC(12, 2),
  budget_range_max  NUMERIC(12, 2),
  requirements      TEXT,
  status            TEXT NOT NULL DEFAULT 'sent' CHECK (status IN (
    'sent', 'viewed', 'responded', 'negotiating', 'accepted', 'rejected', 'cancelled', 'expired'
  )),
  ai_lead_score     NUMERIC(5, 2),
  viewed_at         TIMESTAMPTZ,
  responded_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inquiries_event ON public.inquiries(event_id);
CREATE INDEX idx_inquiries_customer ON public.inquiries(customer_id);
CREATE INDEX idx_inquiries_vendor ON public.inquiries(vendor_id);
CREATE INDEX idx_inquiries_status ON public.inquiries(status);
CREATE INDEX idx_inquiries_created ON public.inquiries(created_at DESC);

-- ============================================================
-- SECTION 17: CONVERSATIONS & MESSAGES
-- ============================================================

CREATE TABLE public.conversations (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id                UUID NOT NULL UNIQUE REFERENCES public.inquiries(id) ON DELETE CASCADE,
  customer_id               UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id                 UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  last_message_at           TIMESTAMPTZ DEFAULT NOW(),
  last_message_preview      TEXT,
  customer_unread           INT DEFAULT 0,
  vendor_unread             INT DEFAULT 0,
  is_archived_by_customer   BOOLEAN DEFAULT FALSE,
  is_archived_by_vendor     BOOLEAN DEFAULT FALSE,
  created_at                TIMESTAMPTZ DEFAULT NOW(),
  updated_at                TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_customer ON public.conversations(customer_id, last_message_at DESC);
CREATE INDEX idx_conversations_vendor ON public.conversations(vendor_id, last_message_at DESC);

CREATE TABLE public.messages (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id   UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id         UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  type              TEXT NOT NULL DEFAULT 'text' CHECK (type IN ('text', 'image', 'document', 'quotation_share', 'system', 'event_update')),
  content           TEXT,
  attachment_url    TEXT,
  attachment_name   TEXT,
  attachment_size   INT,
  quotation_id      UUID,
  is_read           BOOLEAN DEFAULT FALSE,
  read_at           TIMESTAMPTZ,
  is_edited         BOOLEAN DEFAULT FALSE,
  edited_at         TIMESTAMPTZ,
  deleted_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON public.messages(conversation_id, created_at DESC);
CREATE INDEX idx_messages_sender ON public.messages(sender_id);
CREATE INDEX idx_messages_unread ON public.messages(conversation_id, is_read) WHERE is_read = FALSE;

-- ============================================================
-- SECTION 18: QUOTATIONS
-- ============================================================

CREATE TABLE public.quotations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id            UUID NOT NULL REFERENCES public.inquiries(id) ON DELETE CASCADE,
  conversation_id       UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  vendor_id             UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  customer_id           UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  event_id              UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  quote_number          TEXT NOT NULL UNIQUE,
  line_items            JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal              NUMERIC(14, 2) NOT NULL DEFAULT 0,
  tax_rate              NUMERIC(5, 2) DEFAULT 0,
  tax_amount            NUMERIC(14, 2) DEFAULT 0,
  discount_amount       NUMERIC(14, 2) DEFAULT 0,
  total_amount          NUMERIC(14, 2) NOT NULL DEFAULT 0,
  currency              TEXT DEFAULT 'INR',
  event_date            DATE,
  event_duration        TEXT,
  venue_type            TEXT,
  guest_count           INT,
  notes                 TEXT,
  terms                 TEXT,
  validity_days         INT DEFAULT 7,
  valid_until           DATE,
  package_id            UUID REFERENCES public.vendor_packages(id) ON DELETE SET NULL,
  attachments           JSONB DEFAULT '[]'::jsonb,
  ai_analysis           JSONB,
  status                TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'sent', 'viewed', 'accepted', 'rejected', 'negotiating', 'expired', 'cancelled'
  )),
  version               INT NOT NULL DEFAULT 1,
  parent_quotation_id   UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
  viewed_at             TIMESTAMPTZ,
  responded_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_quotations_inquiry ON public.quotations(inquiry_id);
CREATE INDEX idx_quotations_vendor ON public.quotations(vendor_id);
CREATE INDEX idx_quotations_customer ON public.quotations(customer_id);
CREATE INDEX idx_quotations_event ON public.quotations(event_id);
CREATE INDEX idx_quotations_status ON public.quotations(status);

-- ============================================================
-- SECTION 19: BOOKINGS
-- ============================================================

CREATE TABLE public.bookings (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id          UUID NOT NULL UNIQUE REFERENCES public.quotations(id) ON DELETE RESTRICT,
  inquiry_id            UUID NOT NULL REFERENCES public.inquiries(id) ON DELETE RESTRICT,
  event_id              UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  customer_id           UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  vendor_id             UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE RESTRICT,
  booking_number        TEXT NOT NULL UNIQUE,
  total_amount          NUMERIC(14, 2) NOT NULL,
  paid_amount           NUMERIC(14, 2) DEFAULT 0,
  currency              TEXT DEFAULT 'INR',
  event_date            DATE NOT NULL,
  event_start_time      TIME,
  event_end_time        TIME,
  venue_name            TEXT,
  venue_address         TEXT,
  guest_count           INT,
  special_requirements  TEXT,
  status                TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN (
    'confirmed', 'in_progress', 'completed', 'cancelled_by_customer', 'cancelled_by_vendor', 'disputed'
  )),
  confirmed_at          TIMESTAMPTZ DEFAULT NOW(),
  completed_at          TIMESTAMPTZ,
  cancelled_at          TIMESTAMPTZ,
  cancellation_reason   TEXT,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bookings_event ON public.bookings(event_id);
CREATE INDEX idx_bookings_customer ON public.bookings(customer_id);
CREATE INDEX idx_bookings_vendor ON public.bookings(vendor_id);
CREATE INDEX idx_bookings_date ON public.bookings(event_date);
CREATE INDEX idx_bookings_status ON public.bookings(status);

-- ============================================================
-- SECTION 20: REVIEWS
-- ============================================================

CREATE TABLE public.reviews (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id            UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
  customer_id           UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  vendor_id             UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  event_id              UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  rating                NUMERIC(3, 1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title                 TEXT,
  content               TEXT NOT NULL,
  media_urls            TEXT[] DEFAULT '{}',
  rating_quality        NUMERIC(3, 1),
  rating_communication  NUMERIC(3, 1),
  rating_value          NUMERIC(3, 1),
  rating_punctuality    NUMERIC(3, 1),
  vendor_response       TEXT,
  vendor_responded_at   TIMESTAMPTZ,
  is_published          BOOLEAN DEFAULT TRUE,
  is_flagged            BOOLEAN DEFAULT FALSE,
  flag_reason           TEXT,
  moderated_by          UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  moderated_at          TIMESTAMPTZ,
  helpful_count         INT DEFAULT 0,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reviews_vendor ON public.reviews(vendor_id, is_published) WHERE is_published = TRUE;
CREATE INDEX idx_reviews_customer ON public.reviews(customer_id);
CREATE INDEX idx_reviews_rating ON public.reviews(vendor_id, rating DESC) WHERE is_published = TRUE;

CREATE TABLE public.review_helpful_votes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id   UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(review_id, user_id)
);

-- ============================================================
-- SECTION 21: NOTIFICATIONS
-- ============================================================

CREATE TABLE public.notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  type            TEXT NOT NULL,
  title           TEXT NOT NULL,
  body            TEXT NOT NULL,
  icon            TEXT,
  resource_type   TEXT,
  resource_id     UUID,
  action_url      TEXT,
  is_read         BOOLEAN DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  email_sent      BOOLEAN DEFAULT FALSE,
  email_sent_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id) WHERE is_read = FALSE;

-- ============================================================
-- SECTION 22: SUBSCRIPTIONS
-- ============================================================

CREATE TABLE public.subscription_plans (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  TEXT NOT NULL UNIQUE,
  display_name          TEXT NOT NULL,
  description           TEXT,
  price_monthly         NUMERIC(10, 2) NOT NULL DEFAULT 0,
  price_yearly          NUMERIC(10, 2),
  currency              TEXT DEFAULT 'INR',
  max_listings          INT DEFAULT 1,
  max_leads_monthly     INT DEFAULT 5,
  max_portfolio_items   INT DEFAULT 10,
  features              JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active             BOOLEAN DEFAULT TRUE,
  display_order         INT DEFAULT 0,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.vendor_subscriptions (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id                 UUID NOT NULL REFERENCES public.vendor_profiles(id) ON DELETE CASCADE,
  plan_id                   UUID NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  status                    TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled', 'expired')),
  current_period_start      TIMESTAMPTZ NOT NULL,
  current_period_end        TIMESTAMPTZ NOT NULL,
  razorpay_subscription_id  TEXT,
  razorpay_customer_id      TEXT,
  leads_used_this_period    INT DEFAULT 0,
  cancelled_at              TIMESTAMPTZ,
  cancellation_reason       TEXT,
  created_at                TIMESTAMPTZ DEFAULT NOW(),
  updated_at                TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_vendor ON public.vendor_subscriptions(vendor_id);
CREATE INDEX idx_subscriptions_status ON public.vendor_subscriptions(status);

-- ============================================================
-- SECTION 23: AUDIT LOGS
-- ============================================================

CREATE TABLE public.audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id        UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  actor_role      TEXT,
  action          TEXT NOT NULL,
  resource_type   TEXT NOT NULL,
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

-- ============================================================
-- SECTION 24: FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables that have it
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'user_profiles', 'vendor_profiles', 'vendor_categories', 'vendor_services',
    'vendor_packages', 'vendor_portfolio_items', 'vendor_availability',
    'vendor_verifications', 'vendor_category_mappings', 'events', 'event_workspaces',
    'budget_items', 'event_tasks', 'event_notes', 'event_vendor_shortlists',
    'inquiries', 'conversations', 'messages', 'quotations', 'bookings',
    'reviews', 'subscription_plans', 'vendor_subscriptions'
  ])
  LOOP
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
      t
    );
  END LOOP;
END;
$$;

-- Auto-create event_workspace when event is created
CREATE OR REPLACE FUNCTION create_event_workspace()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.event_workspaces (event_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_workspace_on_event
  AFTER INSERT ON public.events
  FOR EACH ROW EXECUTE FUNCTION create_event_workspace();

-- Auto-update vendor avg_rating when review changes
CREATE OR REPLACE FUNCTION update_vendor_rating()
RETURNS TRIGGER AS $$
DECLARE
  v_vendor_id UUID;
BEGIN
  v_vendor_id := COALESCE(NEW.vendor_id, OLD.vendor_id);
  UPDATE public.vendor_profiles
  SET
    avg_rating = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM public.reviews
      WHERE vendor_id = v_vendor_id AND is_published = TRUE
    ), 0),
    total_reviews = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE vendor_id = v_vendor_id AND is_published = TRUE
    )
  WHERE id = v_vendor_id;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_vendor_stats_on_review
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION update_vendor_rating();

-- Auto-create user_profile on auth signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, role, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-generate quote number
CREATE OR REPLACE FUNCTION generate_quote_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quote_number IS NULL OR NEW.quote_number = '' THEN
    NEW.quote_number := 'QT-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
                        LPAD(nextval('quote_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS quote_number_seq START 1;

CREATE TRIGGER set_quote_number
  BEFORE INSERT ON public.quotations
  FOR EACH ROW EXECUTE FUNCTION generate_quote_number();

-- Auto-generate booking number
CREATE OR REPLACE FUNCTION generate_booking_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.booking_number IS NULL OR NEW.booking_number = '' THEN
    NEW.booking_number := 'BK-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
                          LPAD(nextval('booking_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS booking_number_seq START 1;

CREATE TRIGGER set_booking_number
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION generate_booking_number();

-- Update conversation metadata on new message
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS TRIGGER AS $$
DECLARE
  v_conv conversations%ROWTYPE;
BEGIN
  SELECT * INTO v_conv FROM conversations WHERE id = NEW.conversation_id;

  UPDATE public.conversations
  SET
    last_message_at = NEW.created_at,
    last_message_preview = LEFT(NEW.content, 100),
    customer_unread = CASE
      WHEN NEW.sender_id = v_conv.vendor_id THEN customer_unread + 1
      ELSE customer_unread
    END,
    vendor_unread = CASE
      WHEN NEW.sender_id = v_conv.customer_id THEN vendor_unread + 1
      ELSE vendor_unread
    END
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversation_metadata
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION update_conversation_on_message();

-- ============================================================
-- SECTION 25: ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_category_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_vendor_shortlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_helpful_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_categories ENABLE ROW LEVEL SECURITY;

-- Helper function: is user admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Helper function: get vendor_profile id for current user
CREATE OR REPLACE FUNCTION public.my_vendor_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT id FROM public.vendor_profiles
    WHERE user_id = auth.uid() AND deleted_at IS NULL
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- user_profiles policies
CREATE POLICY "users_view_own_profile" ON public.user_profiles FOR SELECT
  USING (id = auth.uid() OR is_admin());

CREATE POLICY "users_update_own_profile" ON public.user_profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "admins_manage_profiles" ON public.user_profiles FOR ALL
  USING (is_admin());

-- vendor_profiles: public read for active, vendors manage own
CREATE POLICY "public_read_active_vendors" ON public.vendor_profiles FOR SELECT
  USING (is_active = TRUE AND deleted_at IS NULL);

CREATE POLICY "vendors_manage_own_profile" ON public.vendor_profiles FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "admins_manage_vendors" ON public.vendor_profiles FOR ALL
  USING (is_admin());

-- vendor_categories: public read
CREATE POLICY "public_read_categories" ON public.vendor_categories FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "admins_manage_categories" ON public.vendor_categories FOR ALL
  USING (is_admin());

-- vendor_category_mappings: public read, vendors manage own
CREATE POLICY "public_read_vcm" ON public.vendor_category_mappings FOR SELECT USING (TRUE);

CREATE POLICY "vendors_manage_own_vcm" ON public.vendor_category_mappings FOR ALL
  USING (vendor_id = my_vendor_id())
  WITH CHECK (vendor_id = my_vendor_id());

-- vendor_services: public read, vendors manage own
CREATE POLICY "public_read_services" ON public.vendor_services FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "vendors_manage_own_services" ON public.vendor_services FOR ALL
  USING (vendor_id = my_vendor_id())
  WITH CHECK (vendor_id = my_vendor_id());

-- vendor_packages: public read, vendors manage own
CREATE POLICY "public_read_packages" ON public.vendor_packages FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "vendors_manage_own_packages" ON public.vendor_packages FOR ALL
  USING (vendor_id = my_vendor_id())
  WITH CHECK (vendor_id = my_vendor_id());

-- vendor_portfolio_items: public read, vendors manage own
CREATE POLICY "public_read_portfolio" ON public.vendor_portfolio_items FOR SELECT USING (TRUE);

CREATE POLICY "vendors_manage_own_portfolio" ON public.vendor_portfolio_items FOR ALL
  USING (vendor_id = my_vendor_id())
  WITH CHECK (vendor_id = my_vendor_id());

-- vendor_availability: public read, vendors manage own
CREATE POLICY "public_read_availability" ON public.vendor_availability FOR SELECT USING (TRUE);

CREATE POLICY "vendors_manage_own_availability" ON public.vendor_availability FOR ALL
  USING (vendor_id = my_vendor_id())
  WITH CHECK (vendor_id = my_vendor_id());

-- vendor_verifications: vendors see own, admins see all
CREATE POLICY "vendors_see_own_verification" ON public.vendor_verifications FOR SELECT
  USING (vendor_id = my_vendor_id() OR is_admin());

CREATE POLICY "vendors_submit_verification" ON public.vendor_verifications FOR INSERT
  WITH CHECK (vendor_id = my_vendor_id());

CREATE POLICY "admins_manage_verifications" ON public.vendor_verifications FOR ALL
  USING (is_admin());

-- events: customers see own, vendors see events linked to their inquiries
CREATE POLICY "customers_manage_own_events" ON public.events FOR ALL
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "vendors_see_inquiry_events" ON public.events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.inquiries i
      WHERE i.event_id = id AND i.vendor_id = my_vendor_id()
    )
  );

CREATE POLICY "admins_manage_events" ON public.events FOR ALL USING (is_admin());

-- event_workspaces: follow event access
CREATE POLICY "workspace_access_follows_event" ON public.event_workspaces FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND (
        e.customer_id = auth.uid() OR is_admin()
      )
    )
  );

-- budget_items: customer owns event
CREATE POLICY "budget_items_via_event" ON public.budget_items FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
    OR is_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
  );

-- event_tasks: customer owns event
CREATE POLICY "tasks_via_event" ON public.event_tasks FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
    OR is_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
  );

-- event_notes: customer owns event
CREATE POLICY "notes_via_event" ON public.event_notes FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
    OR is_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
  );

-- event_vendor_shortlists: customer owns event
CREATE POLICY "shortlists_via_event" ON public.event_vendor_shortlists FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
    OR is_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.customer_id = auth.uid())
  );

-- vendor_favorites
CREATE POLICY "favorites_own" ON public.vendor_favorites FOR ALL
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

-- inquiries
CREATE POLICY "customers_manage_own_inquiries" ON public.inquiries FOR ALL
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "vendors_see_own_inquiries" ON public.inquiries FOR SELECT
  USING (vendor_id = my_vendor_id());

CREATE POLICY "vendors_update_inquiry_status" ON public.inquiries FOR UPDATE
  USING (vendor_id = my_vendor_id());

CREATE POLICY "admins_manage_inquiries" ON public.inquiries FOR ALL USING (is_admin());

-- conversations
CREATE POLICY "conversation_participants" ON public.conversations FOR ALL
  USING (customer_id = auth.uid() OR vendor_id = auth.uid() OR is_admin());

-- messages
CREATE POLICY "message_participants" ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND (c.customer_id = auth.uid() OR c.vendor_id = auth.uid())
    ) OR is_admin()
  );

CREATE POLICY "send_own_messages" ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND (c.customer_id = auth.uid() OR c.vendor_id = auth.uid())
    )
  );

-- quotations
CREATE POLICY "quotation_participants" ON public.quotations FOR SELECT
  USING (
    customer_id = auth.uid() OR vendor_id = my_vendor_id() OR is_admin()
  );

CREATE POLICY "vendors_create_quotations" ON public.quotations FOR INSERT
  WITH CHECK (vendor_id = my_vendor_id());

CREATE POLICY "vendors_update_own_quotations" ON public.quotations FOR UPDATE
  USING (vendor_id = my_vendor_id());

CREATE POLICY "customers_update_quotation_status" ON public.quotations FOR UPDATE
  USING (customer_id = auth.uid());

-- bookings
CREATE POLICY "booking_participants" ON public.bookings FOR SELECT
  USING (
    customer_id = auth.uid() OR vendor_id = my_vendor_id() OR is_admin()
  );

CREATE POLICY "booking_status_updates" ON public.bookings FOR UPDATE
  USING (
    customer_id = auth.uid() OR vendor_id = my_vendor_id() OR is_admin()
  );

-- reviews
CREATE POLICY "public_read_reviews" ON public.reviews FOR SELECT
  USING (is_published = TRUE OR customer_id = auth.uid() OR is_admin());

CREATE POLICY "customers_submit_reviews" ON public.reviews FOR INSERT
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "customers_update_own_reviews" ON public.reviews FOR UPDATE
  USING (customer_id = auth.uid() AND created_at > NOW() - INTERVAL '24 hours');

CREATE POLICY "vendors_respond_to_reviews" ON public.reviews FOR UPDATE
  USING (vendor_id = my_vendor_id());

CREATE POLICY "admins_moderate_reviews" ON public.reviews FOR ALL USING (is_admin());

-- review_helpful_votes
CREATE POLICY "vote_own" ON public.review_helpful_votes FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- notifications
CREATE POLICY "users_own_notifications" ON public.notifications FOR ALL
  USING (user_id = auth.uid() OR is_admin());

-- subscription_plans: public read
CREATE POLICY "public_read_plans" ON public.subscription_plans FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "admins_manage_plans" ON public.subscription_plans FOR ALL USING (is_admin());

-- vendor_subscriptions
CREATE POLICY "vendors_see_own_subscription" ON public.vendor_subscriptions FOR SELECT
  USING (vendor_id = my_vendor_id() OR is_admin());

CREATE POLICY "admins_manage_subscriptions" ON public.vendor_subscriptions FOR ALL
  USING (is_admin());

-- audit_logs: admins only
CREATE POLICY "admins_read_audit_logs" ON public.audit_logs FOR SELECT
  USING (is_admin());

-- budget_categories: public read
CREATE POLICY "public_read_budget_categories" ON public.budget_categories FOR SELECT USING (TRUE);
CREATE POLICY "admins_manage_budget_categories" ON public.budget_categories FOR ALL USING (is_admin());

-- ============================================================
-- SECTION 26: SEED DATA
-- ============================================================

-- Vendor Categories
INSERT INTO public.vendor_categories (name, slug, description, icon, display_order) VALUES
  ('Venues', 'venues', 'Banquet halls, farmhouses, resorts, rooftops', 'MapPin', 1),
  ('Catering', 'catering', 'Full catering, live counters, dessert stations', 'UtensilsCrossed', 2),
  ('Photography', 'photography', 'Wedding, candid, pre-wedding photography', 'Camera', 3),
  ('Videography', 'videography', 'Cinematic films, documentary, drone footage', 'Video', 4),
  ('Decoration', 'decoration', 'Floral, theme, lighting, backdrop decoration', 'Flower2', 5),
  ('Music & DJ', 'music-dj', 'DJ services, live bands, orchestras', 'Music', 6),
  ('Makeup & Beauty', 'makeup-beauty', 'Bridal makeup, grooming, hair styling', 'Sparkles', 7),
  ('Event Planning', 'event-planning', 'Full event planners, day coordinators', 'ClipboardList', 8),
  ('Transportation', 'transportation', 'Vintage cars, luxury fleets, shuttle services', 'Car', 9),
  ('Rentals', 'rentals', 'Furniture, tents, equipment rental', 'Package', 10),
  ('Sound & Lighting', 'sound-lighting', 'PA systems, stage lighting, AV equipment', 'Speaker', 11),
  ('Entertainment', 'entertainment', 'Anchors, hosts, performers, magicians', 'Star', 12),
  ('Florist', 'florist', 'Fresh arrangements, centerpieces, bouquets', 'Flower', 13),
  ('Invitation Design', 'invitation-design', 'Digital and print invitations, stationery', 'Mail', 14),
  ('Security', 'security', 'Event security, crowd management', 'Shield', 15),
  ('Wedding Design', 'wedding-design', 'Mandap design, mehendi, sangeet decoration', 'Heart', 16),
  ('Honeymoon & Travel', 'honeymoon-travel', 'Travel packages, hotel bookings', 'Plane', 17);

-- Subscription Plans
INSERT INTO public.subscription_plans (name, display_name, description, price_monthly, price_yearly, max_listings, max_leads_monthly, max_portfolio_items, features, display_order) VALUES
  ('free', 'Free', 'Get started with basic listing', 0, 0, 1, 5, 10,
   '{"analytics": "basic", "featured_placement": false, "verification_eligible": false, "ai_lead_scoring": false, "priority_support": false}'::jsonb, 1),
  ('starter', 'Starter', 'For growing vendors', 999, 9990, 3, 20, 50,
   '{"analytics": "standard", "featured_placement": false, "verification_eligible": true, "ai_lead_scoring": false, "priority_support": false}'::jsonb, 2),
  ('growth', 'Growth', 'Scale your business faster', 2999, 29990, 10, 100, 200,
   '{"analytics": "advanced", "featured_placement": true, "verification_eligible": true, "ai_lead_scoring": true, "priority_support": false}'::jsonb, 3),
  ('pro', 'Pro', 'Unlimited growth, maximum visibility', 7999, 79990, -1, -1, -1,
   '{"analytics": "full", "featured_placement": "priority", "verification_eligible": true, "ai_lead_scoring": true, "priority_support": true}'::jsonb, 4);

-- Budget Categories
INSERT INTO public.budget_categories (name, icon, is_default) VALUES
  ('Venue', 'MapPin', TRUE),
  ('Catering', 'UtensilsCrossed', TRUE),
  ('Photography', 'Camera', TRUE),
  ('Videography', 'Video', TRUE),
  ('Decoration', 'Flower2', TRUE),
  ('Music & Entertainment', 'Music', TRUE),
  ('Makeup & Beauty', 'Sparkles', TRUE),
  ('Transportation', 'Car', TRUE),
  ('Invitations & Stationery', 'Mail', TRUE),
  ('Attire & Accessories', 'ShoppingBag', TRUE),
  ('Gifts & Favors', 'Gift', TRUE),
  ('Miscellaneous', 'Package', TRUE);
