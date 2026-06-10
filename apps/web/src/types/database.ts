export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          role: 'customer' | 'vendor' | 'admin'
          full_name: string
          display_name: string | null
          avatar_url: string | null
          phone: string | null
          city: string | null
          state: string | null
          country: string
          bio: string | null
          is_verified: boolean
          is_active: boolean
          is_suspended: boolean
          suspension_reason: string | null
          onboarding_completed: boolean
          onboarding_step: number
          preferences: Json
          metadata: Json
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: {
          id: string
          role?: 'customer' | 'vendor' | 'admin'
          full_name: string
          display_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          city?: string | null
          state?: string | null
          country?: string
          bio?: string | null
          is_verified?: boolean
          is_active?: boolean
          is_suspended?: boolean
          suspension_reason?: string | null
          onboarding_completed?: boolean
          onboarding_step?: number
          preferences?: Json
          metadata?: Json
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
        Update: {
          id?: string
          role?: 'customer' | 'vendor' | 'admin'
          full_name?: string
          display_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          city?: string | null
          state?: string | null
          country?: string
          bio?: string | null
          is_verified?: boolean
          is_active?: boolean
          is_suspended?: boolean
          suspension_reason?: string | null
          onboarding_completed?: boolean
          onboarding_step?: number
          preferences?: Json
          metadata?: Json
          updated_at?: string
          deleted_at?: string | null
        }
      }
      vendor_profiles: {
        Row: {
          id: string
          user_id: string
          business_name: string
          slug: string
          tagline: string | null
          description: string | null
          logo_url: string | null
          cover_image_url: string | null
          website_url: string | null
          instagram_url: string | null
          facebook_url: string | null
          youtube_url: string | null
          address: string | null
          city: string
          state: string
          pincode: string | null
          service_areas: string[]
          years_in_business: number | null
          team_size: 'solo' | '2-5' | '6-15' | '16-50' | '50+' | null
          languages_spoken: string[]
          pricing_type: 'fixed' | 'hourly' | 'per_event' | 'custom' | 'package_only'
          base_price: number | null
          max_price: number | null
          currency: string
          avg_rating: number
          total_reviews: number
          total_bookings: number
          response_rate: number
          avg_response_time_hours: number
          is_verified: boolean
          verification_badge: 'none' | 'basic' | 'premium' | 'elite'
          is_featured: boolean
          featured_until: string | null
          is_active: boolean
          is_accepting_inquiries: boolean
          meta_title: string | null
          meta_description: string | null
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          business_name: string
          slug: string
          tagline?: string | null
          description?: string | null
          logo_url?: string | null
          cover_image_url?: string | null
          website_url?: string | null
          instagram_url?: string | null
          facebook_url?: string | null
          youtube_url?: string | null
          address?: string | null
          city: string
          state: string
          pincode?: string | null
          service_areas?: string[]
          years_in_business?: number | null
          team_size?: 'solo' | '2-5' | '6-15' | '16-50' | '50+' | null
          languages_spoken?: string[]
          pricing_type?: 'fixed' | 'hourly' | 'per_event' | 'custom' | 'package_only'
          base_price?: number | null
          max_price?: number | null
          currency?: string
          avg_rating?: number
          total_reviews?: number
          total_bookings?: number
          response_rate?: number
          avg_response_time_hours?: number
          is_verified?: boolean
          verification_badge?: 'none' | 'basic' | 'premium' | 'elite'
          is_featured?: boolean
          featured_until?: string | null
          is_active?: boolean
          is_accepting_inquiries?: boolean
          meta_title?: string | null
          meta_description?: string | null
        }
        Update: Partial<Database['public']['Tables']['vendor_profiles']['Insert']>
      }
      vendor_categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          icon: string | null
          image_url: string | null
          is_active: boolean
          display_order: number
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          icon?: string | null
          image_url?: string | null
          is_active?: boolean
          display_order?: number
          metadata?: Json
        }
        Update: Partial<Database['public']['Tables']['vendor_categories']['Insert']>
      }
      events: {
        Row: {
          id: string
          customer_id: string
          name: string
          type: string
          custom_type: string | null
          description: string | null
          event_date: string | null
          event_end_date: string | null
          event_time: string | null
          timezone: string
          venue_name: string | null
          city: string
          state: string | null
          country: string
          address: string | null
          guest_count: number | null
          budget_total: number | null
          budget_currency: string
          status: 'planning' | 'confirmed' | 'completed' | 'cancelled' | 'archived'
          is_public: boolean
          ai_health_score: number | null
          ai_analyzed_at: string | null
          cover_image_url: string | null
          tags: string[]
          metadata: Json
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: {
          id?: string
          customer_id: string
          name: string
          type: string
          custom_type?: string | null
          description?: string | null
          event_date?: string | null
          event_end_date?: string | null
          event_time?: string | null
          timezone?: string
          venue_name?: string | null
          city: string
          state?: string | null
          country?: string
          address?: string | null
          guest_count?: number | null
          budget_total?: number | null
          budget_currency?: string
          status?: 'planning' | 'confirmed' | 'completed' | 'cancelled' | 'archived'
          is_public?: boolean
          cover_image_url?: string | null
          tags?: string[]
          metadata?: Json
        }
        Update: Partial<Database['public']['Tables']['events']['Insert']>
      }
      inquiries: {
        Row: {
          id: string
          event_id: string
          customer_id: string
          vendor_id: string
          category_id: string | null
          subject: string
          message: string
          event_date: string | null
          event_location: string | null
          guest_count: number | null
          budget_range_min: number | null
          budget_range_max: number | null
          requirements: string | null
          status: 'sent' | 'viewed' | 'responded' | 'negotiating' | 'accepted' | 'rejected' | 'cancelled' | 'expired'
          ai_lead_score: number | null
          viewed_at: string | null
          responded_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id: string
          customer_id: string
          vendor_id: string
          category_id?: string | null
          subject: string
          message: string
          event_date?: string | null
          event_location?: string | null
          guest_count?: number | null
          budget_range_min?: number | null
          budget_range_max?: number | null
          requirements?: string | null
          status?: 'sent' | 'viewed' | 'responded' | 'negotiating' | 'accepted' | 'rejected' | 'cancelled' | 'expired'
        }
        Update: Partial<Database['public']['Tables']['inquiries']['Insert']>
      }
      conversations: {
        Row: {
          id: string
          inquiry_id: string
          customer_id: string
          vendor_id: string
          last_message_at: string
          last_message_preview: string | null
          customer_unread: number
          vendor_unread: number
          is_archived_by_customer: boolean
          is_archived_by_vendor: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          inquiry_id: string
          customer_id: string
          vendor_id: string
          last_message_at?: string
          last_message_preview?: string | null
          customer_unread?: number
          vendor_unread?: number
          is_archived_by_customer?: boolean
          is_archived_by_vendor?: boolean
        }
        Update: Partial<Database['public']['Tables']['conversations']['Insert']>
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          type: 'text' | 'image' | 'document' | 'quotation_share' | 'system' | 'event_update'
          content: string | null
          attachment_url: string | null
          attachment_name: string | null
          attachment_size: number | null
          quotation_id: string | null
          is_read: boolean
          read_at: string | null
          is_edited: boolean
          edited_at: string | null
          deleted_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          type?: 'text' | 'image' | 'document' | 'quotation_share' | 'system' | 'event_update'
          content?: string | null
          attachment_url?: string | null
          attachment_name?: string | null
          attachment_size?: number | null
          quotation_id?: string | null
          is_read?: boolean
        }
        Update: Partial<Database['public']['Tables']['messages']['Insert']>
      }
      quotations: {
        Row: {
          id: string
          inquiry_id: string
          conversation_id: string
          vendor_id: string
          customer_id: string
          event_id: string
          quote_number: string
          line_items: Json
          subtotal: number
          tax_rate: number
          tax_amount: number
          discount_amount: number
          total_amount: number
          currency: string
          event_date: string | null
          event_duration: string | null
          venue_type: string | null
          guest_count: number | null
          notes: string | null
          terms: string | null
          validity_days: number
          valid_until: string | null
          package_id: string | null
          attachments: Json
          ai_analysis: Json | null
          status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'negotiating' | 'expired' | 'cancelled'
          version: number
          parent_quotation_id: string | null
          viewed_at: string | null
          responded_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          inquiry_id: string
          conversation_id: string
          vendor_id: string
          customer_id: string
          event_id: string
          quote_number?: string
          line_items?: Json
          subtotal?: number
          tax_rate?: number
          tax_amount?: number
          discount_amount?: number
          total_amount?: number
          currency?: string
          event_date?: string | null
          event_duration?: string | null
          venue_type?: string | null
          guest_count?: number | null
          notes?: string | null
          terms?: string | null
          validity_days?: number
          valid_until?: string | null
          package_id?: string | null
          attachments?: Json
          status?: 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected' | 'negotiating' | 'expired' | 'cancelled'
          version?: number
          parent_quotation_id?: string | null
        }
        Update: Partial<Database['public']['Tables']['quotations']['Insert']>
      }
      bookings: {
        Row: {
          id: string
          quotation_id: string
          inquiry_id: string
          event_id: string
          customer_id: string
          vendor_id: string
          booking_number: string
          total_amount: number
          paid_amount: number
          currency: string
          event_date: string
          event_start_time: string | null
          event_end_time: string | null
          venue_name: string | null
          venue_address: string | null
          guest_count: number | null
          special_requirements: string | null
          status: 'confirmed' | 'in_progress' | 'completed' | 'cancelled_by_customer' | 'cancelled_by_vendor' | 'disputed'
          confirmed_at: string
          completed_at: string | null
          cancelled_at: string | null
          cancellation_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          quotation_id: string
          inquiry_id: string
          event_id: string
          customer_id: string
          vendor_id: string
          booking_number?: string
          total_amount: number
          paid_amount?: number
          currency?: string
          event_date: string
          event_start_time?: string | null
          event_end_time?: string | null
          venue_name?: string | null
          venue_address?: string | null
          guest_count?: number | null
          special_requirements?: string | null
          status?: 'confirmed' | 'in_progress' | 'completed' | 'cancelled_by_customer' | 'cancelled_by_vendor' | 'disputed'
        }
        Update: Partial<Database['public']['Tables']['bookings']['Insert']>
      }
      reviews: {
        Row: {
          id: string
          booking_id: string
          customer_id: string
          vendor_id: string
          event_id: string
          rating: number
          title: string | null
          content: string
          media_urls: string[]
          rating_quality: number | null
          rating_communication: number | null
          rating_value: number | null
          rating_punctuality: number | null
          vendor_response: string | null
          vendor_responded_at: string | null
          is_published: boolean
          is_flagged: boolean
          flag_reason: string | null
          moderated_by: string | null
          moderated_at: string | null
          helpful_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          booking_id: string
          customer_id: string
          vendor_id: string
          event_id: string
          rating: number
          title?: string | null
          content: string
          media_urls?: string[]
          rating_quality?: number | null
          rating_communication?: number | null
          rating_value?: number | null
          rating_punctuality?: number | null
          is_published?: boolean
        }
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          body: string
          icon: string | null
          resource_type: string | null
          resource_id: string | null
          action_url: string | null
          is_read: boolean
          read_at: string | null
          email_sent: boolean
          email_sent_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          body: string
          icon?: string | null
          resource_type?: string | null
          resource_id?: string | null
          action_url?: string | null
          is_read?: boolean
          email_sent?: boolean
        }
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
      subscription_plans: {
        Row: {
          id: string
          name: string
          display_name: string
          description: string | null
          price_monthly: number
          price_yearly: number | null
          currency: string
          max_listings: number
          max_leads_monthly: number
          max_portfolio_items: number
          features: Json
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          display_name: string
          description?: string | null
          price_monthly?: number
          price_yearly?: number | null
          currency?: string
          max_listings?: number
          max_leads_monthly?: number
          max_portfolio_items?: number
          features?: Json
          is_active?: boolean
          display_order?: number
        }
        Update: Partial<Database['public']['Tables']['subscription_plans']['Insert']>
      }
      vendor_subscriptions: {
        Row: {
          id: string
          vendor_id: string
          plan_id: string
          status: 'active' | 'past_due' | 'cancelled' | 'expired'
          current_period_start: string
          current_period_end: string
          razorpay_subscription_id: string | null
          razorpay_customer_id: string | null
          leads_used_this_period: number
          cancelled_at: string | null
          cancellation_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          plan_id: string
          status?: 'active' | 'past_due' | 'cancelled' | 'expired'
          current_period_start: string
          current_period_end: string
          razorpay_subscription_id?: string | null
          razorpay_customer_id?: string | null
          leads_used_this_period?: number
        }
        Update: Partial<Database['public']['Tables']['vendor_subscriptions']['Insert']>
      }
      event_workspaces: {
        Row: {
          id: string
          event_id: string
          checklist_generated: boolean
          budget_allocated: boolean
          vendors_confirmed: number
          tasks_completed: number
          tasks_total: number
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id: string
          checklist_generated?: boolean
          budget_allocated?: boolean
          vendors_confirmed?: number
          tasks_completed?: number
          tasks_total?: number
          settings?: Json
        }
        Update: Partial<Database['public']['Tables']['event_workspaces']['Insert']>
      }
      budget_items: {
        Row: {
          id: string
          workspace_id: string
          event_id: string
          budget_category_id: string | null
          vendor_id: string | null
          booking_id: string | null
          name: string
          description: string | null
          estimated_amount: number
          actual_amount: number | null
          status: 'planned' | 'quoted' | 'booked' | 'paid' | 'cancelled'
          is_ai_suggested: boolean
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          event_id: string
          budget_category_id?: string | null
          vendor_id?: string | null
          booking_id?: string | null
          name: string
          description?: string | null
          estimated_amount?: number
          actual_amount?: number | null
          status?: 'planned' | 'quoted' | 'booked' | 'paid' | 'cancelled'
          is_ai_suggested?: boolean
          notes?: string | null
        }
        Update: Partial<Database['public']['Tables']['budget_items']['Insert']>
      }
      event_tasks: {
        Row: {
          id: string
          workspace_id: string
          event_id: string
          title: string
          description: string | null
          status: 'todo' | 'in_progress' | 'done' | 'skipped'
          priority: 'low' | 'medium' | 'high' | 'urgent'
          due_date: string | null
          category: string | null
          is_ai_suggested: boolean
          assigned_to: string | null
          completed_at: string | null
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          event_id: string
          title: string
          description?: string | null
          status?: 'todo' | 'in_progress' | 'done' | 'skipped'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          due_date?: string | null
          category?: string | null
          is_ai_suggested?: boolean
          assigned_to?: string | null
          display_order?: number
        }
        Update: Partial<Database['public']['Tables']['event_tasks']['Insert']>
      }
      event_notes: {
        Row: {
          id: string
          workspace_id: string
          event_id: string
          author_id: string
          title: string | null
          content: string
          is_pinned: boolean
          tags: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          workspace_id: string
          event_id: string
          author_id: string
          title?: string | null
          content: string
          is_pinned?: boolean
          tags?: string[]
        }
        Update: Partial<Database['public']['Tables']['event_notes']['Insert']>
      }
      event_vendor_shortlists: {
        Row: {
          id: string
          event_id: string
          vendor_id: string
          category_id: string | null
          status: 'shortlisted' | 'inquired' | 'quoted' | 'booked' | 'rejected'
          notes: string | null
          ai_match_score: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id: string
          vendor_id: string
          category_id?: string | null
          status?: 'shortlisted' | 'inquired' | 'quoted' | 'booked' | 'rejected'
          notes?: string | null
          ai_match_score?: number | null
        }
        Update: Partial<Database['public']['Tables']['event_vendor_shortlists']['Insert']>
      }
      vendor_favorites: {
        Row: { id: string; customer_id: string; vendor_id: string; created_at: string }
        Insert: { id?: string; customer_id: string; vendor_id: string }
        Update: { id?: string }
      }
      vendor_category_mappings: {
        Row: { id: string; vendor_id: string; category_id: string; is_primary: boolean; created_at: string }
        Insert: { id?: string; vendor_id: string; category_id: string; is_primary?: boolean }
        Update: { id?: string; is_primary?: boolean }
      }
      vendor_services: {
        Row: {
          id: string
          vendor_id: string
          category_id: string | null
          name: string
          description: string | null
          pricing_type: 'fixed' | 'starting_from' | 'custom_quote' | 'per_hour' | 'per_person' | 'per_day'
          base_price: number | null
          unit: string | null
          min_guests: number | null
          max_guests: number | null
          duration_hours: number | null
          inclusions: string[]
          exclusions: string[]
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          category_id?: string | null
          name: string
          description?: string | null
          pricing_type?: 'fixed' | 'starting_from' | 'custom_quote' | 'per_hour' | 'per_person' | 'per_day'
          base_price?: number | null
          unit?: string | null
          min_guests?: number | null
          max_guests?: number | null
          duration_hours?: number | null
          inclusions?: string[]
          exclusions?: string[]
          is_active?: boolean
          display_order?: number
        }
        Update: Partial<Database['public']['Tables']['vendor_services']['Insert']>
      }
      vendor_packages: {
        Row: {
          id: string
          vendor_id: string
          name: string
          description: string | null
          price: number
          currency: string
          event_types: string[]
          min_guests: number | null
          max_guests: number | null
          inclusions: string[]
          exclusions: string[]
          terms: string | null
          is_popular: boolean
          is_active: boolean
          display_order: number
          service_ids: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          name: string
          description?: string | null
          price: number
          currency?: string
          event_types?: string[]
          min_guests?: number | null
          max_guests?: number | null
          inclusions?: string[]
          exclusions?: string[]
          terms?: string | null
          is_popular?: boolean
          is_active?: boolean
          display_order?: number
          service_ids?: string[]
        }
        Update: Partial<Database['public']['Tables']['vendor_packages']['Insert']>
      }
      vendor_portfolio_items: {
        Row: {
          id: string
          vendor_id: string
          title: string | null
          description: string | null
          media_url: string
          media_type: 'image' | 'video'
          thumbnail_url: string | null
          event_type: string | null
          is_featured: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          title?: string | null
          description?: string | null
          media_url: string
          media_type: 'image' | 'video'
          thumbnail_url?: string | null
          event_type?: string | null
          is_featured?: boolean
          display_order?: number
        }
        Update: Partial<Database['public']['Tables']['vendor_portfolio_items']['Insert']>
      }
      vendor_availability: {
        Row: {
          id: string
          vendor_id: string
          date: string
          status: 'available' | 'booked' | 'tentative' | 'blocked'
          note: string | null
          booking_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          date: string
          status: 'available' | 'booked' | 'tentative' | 'blocked'
          note?: string | null
          booking_id?: string | null
        }
        Update: Partial<Database['public']['Tables']['vendor_availability']['Insert']>
      }
      vendor_verifications: {
        Row: {
          id: string
          vendor_id: string
          status: 'pending' | 'in_review' | 'approved' | 'rejected' | 'more_info_required'
          verification_level: 'basic' | 'premium' | 'elite'
          business_reg_url: string | null
          gst_certificate_url: string | null
          pan_card_url: string | null
          id_proof_url: string | null
          address_proof_url: string | null
          additional_docs: Json
          reviewed_by: string | null
          reviewed_at: string | null
          admin_notes: string | null
          rejection_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vendor_id: string
          status?: 'pending' | 'in_review' | 'approved' | 'rejected' | 'more_info_required'
          verification_level?: 'basic' | 'premium' | 'elite'
          business_reg_url?: string | null
          gst_certificate_url?: string | null
          pan_card_url?: string | null
          id_proof_url?: string | null
          address_proof_url?: string | null
          additional_docs?: Json
        }
        Update: Partial<Database['public']['Tables']['vendor_verifications']['Insert']>
      }
      audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          actor_role: string | null
          action: string
          resource_type: string
          resource_id: string | null
          old_values: Json | null
          new_values: Json | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          actor_id?: string | null
          actor_role?: string | null
          action: string
          resource_type: string
          resource_id?: string | null
          old_values?: Json | null
          new_values?: Json | null
          ip_address?: string | null
          user_agent?: string | null
        }
        Update: never
      }
      budget_categories: {
        Row: { id: string; name: string; icon: string | null; is_default: boolean; created_at: string }
        Insert: { id?: string; name: string; icon?: string | null; is_default?: boolean }
        Update: { id?: string; name?: string; icon?: string | null; is_default?: boolean }
      }
      review_helpful_votes: {
        Row: { id: string; review_id: string; user_id: string; created_at: string }
        Insert: { id?: string; review_id: string; user_id: string }
        Update: never
      }
    }
    Views: {}
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
      my_vendor_id: { Args: Record<string, never>; Returns: string | null }
    }
    Enums: {}
  }
}

// Convenience type aliases
export type UserProfile = Database['public']['Tables']['user_profiles']['Row']
export type VendorProfile = Database['public']['Tables']['vendor_profiles']['Row']
export type VendorCategory = Database['public']['Tables']['vendor_categories']['Row']
export type Event = Database['public']['Tables']['events']['Row']
export type EventWorkspace = Database['public']['Tables']['event_workspaces']['Row']
export type Inquiry = Database['public']['Tables']['inquiries']['Row']
export type Conversation = Database['public']['Tables']['conversations']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
export type Quotation = Database['public']['Tables']['quotations']['Row']
export type Booking = Database['public']['Tables']['bookings']['Row']
export type Review = Database['public']['Tables']['reviews']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type SubscriptionPlan = Database['public']['Tables']['subscription_plans']['Row']
export type VendorSubscription = Database['public']['Tables']['vendor_subscriptions']['Row']
export type BudgetItem = Database['public']['Tables']['budget_items']['Row']
export type EventTask = Database['public']['Tables']['event_tasks']['Row']
export type EventNote = Database['public']['Tables']['event_notes']['Row']
export type VendorService = Database['public']['Tables']['vendor_services']['Row']
export type VendorPackage = Database['public']['Tables']['vendor_packages']['Row']
export type VendorPortfolioItem = Database['public']['Tables']['vendor_portfolio_items']['Row']
export type VendorAvailability = Database['public']['Tables']['vendor_availability']['Row']
export type VendorVerification = Database['public']['Tables']['vendor_verifications']['Row']
