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
        Relationships: []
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
          fts: string | null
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
        Relationships: [
          { foreignKeyName: "vendor_profiles_user_id_fkey"; columns: ["user_id"]; isOneToOne: true; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: []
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
          ai_health_score?: number | null
          ai_analyzed_at?: string | null
          deleted_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['events']['Insert']>
        Relationships: [
          { foreignKeyName: "events_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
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
          decline_reason: string | null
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
          decline_reason?: string | null
          status?: 'sent' | 'viewed' | 'responded' | 'negotiating' | 'accepted' | 'rejected' | 'cancelled' | 'expired'
          viewed_at?: string | null
          responded_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['inquiries']['Insert']>
        Relationships: [
          { foreignKeyName: "inquiries_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "vendor_categories"; referencedColumns: ["id"] },
          { foreignKeyName: "inquiries_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "inquiries_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "inquiries_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
          is_archived: boolean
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
          is_archived?: boolean
        }
        Update: Partial<Database['public']['Tables']['conversations']['Insert']>
        Relationships: [
          { foreignKeyName: "conversations_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "conversations_inquiry_id_fkey"; columns: ["inquiry_id"]; isOneToOne: true; referencedRelation: "inquiries"; referencedColumns: ["id"] },
          { foreignKeyName: "conversations_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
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
          metadata: Json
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
          read_at?: string | null
          deleted_at?: string | null
          updated_at?: string | null
          metadata?: Json
        }
        Update: Partial<Database['public']['Tables']['messages']['Insert']>
        Relationships: [
          { foreignKeyName: "messages_conversation_id_fkey"; columns: ["conversation_id"]; isOneToOne: false; referencedRelation: "conversations"; referencedColumns: ["id"] },
          { foreignKeyName: "messages_sender_id_fkey"; columns: ["sender_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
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
          responded_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['quotations']['Insert']>
        Relationships: [
          { foreignKeyName: "quotations_conversation_id_fkey"; columns: ["conversation_id"]; isOneToOne: false; referencedRelation: "conversations"; referencedColumns: ["id"] },
          { foreignKeyName: "quotations_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "quotations_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "quotations_inquiry_id_fkey"; columns: ["inquiry_id"]; isOneToOne: false; referencedRelation: "inquiries"; referencedColumns: ["id"] },
          { foreignKeyName: "quotations_package_id_fkey"; columns: ["package_id"]; isOneToOne: false; referencedRelation: "vendor_packages"; referencedColumns: ["id"] },
          { foreignKeyName: "quotations_parent_quotation_id_fkey"; columns: ["parent_quotation_id"]; isOneToOne: false; referencedRelation: "quotations"; referencedColumns: ["id"] },
          { foreignKeyName: "quotations_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "bookings_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "bookings_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "bookings_inquiry_id_fkey"; columns: ["inquiry_id"]; isOneToOne: false; referencedRelation: "inquiries"; referencedColumns: ["id"] },
          { foreignKeyName: "bookings_quotation_id_fkey"; columns: ["quotation_id"]; isOneToOne: true; referencedRelation: "quotations"; referencedColumns: ["id"] },
          { foreignKeyName: "bookings_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
          vendor_response?: string | null
          vendor_responded_at?: string | null
          is_flagged?: boolean | null
          flag_reason?: string | null
          moderated_by?: string | null
          moderated_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>
        Relationships: [
          { foreignKeyName: "reviews_booking_id_fkey"; columns: ["booking_id"]; isOneToOne: true; referencedRelation: "bookings"; referencedColumns: ["id"] },
          { foreignKeyName: "reviews_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "reviews_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "reviews_moderated_by_fkey"; columns: ["moderated_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "reviews_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "notifications_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: []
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
        Relationships: [
          { foreignKeyName: "vendor_subscriptions_plan_id_fkey"; columns: ["plan_id"]; isOneToOne: false; referencedRelation: "subscription_plans"; referencedColumns: ["id"] },
          { foreignKeyName: "vendor_subscriptions_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
          vendors_confirmed_count: number | null
          budget_utilization_pct: number | null
          tasks_completion_pct: number | null
          overall_health_score: number | null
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
          vendors_confirmed_count?: number | null
          budget_utilization_pct?: number | null
          tasks_completion_pct?: number | null
          overall_health_score?: number | null
        }
        Update: Partial<Database['public']['Tables']['event_workspaces']['Insert']>
        Relationships: [
          { foreignKeyName: "event_workspaces_event_id_fkey"; columns: ["event_id"]; isOneToOne: true; referencedRelation: "events"; referencedColumns: ["id"] },
        ]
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
          category: string | null
          vendor_name: string | null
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
          category?: string | null
          vendor_name?: string | null
          notes?: string | null
        }
        Update: Partial<Database['public']['Tables']['budget_items']['Insert']>
        Relationships: [
          { foreignKeyName: "budget_items_budget_category_id_fkey"; columns: ["budget_category_id"]; isOneToOne: false; referencedRelation: "budget_categories"; referencedColumns: ["id"] },
          { foreignKeyName: "budget_items_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "budget_items_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "budget_items_workspace_event_fkey"; columns: ["workspace_id", "event_id"]; isOneToOne: false; referencedRelation: "event_workspaces"; referencedColumns: ["id", "event_id"] },
        ]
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
          completed_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['event_tasks']['Insert']>
        Relationships: [
          { foreignKeyName: "event_tasks_assigned_to_fkey"; columns: ["assigned_to"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "event_tasks_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "event_tasks_workspace_event_fkey"; columns: ["workspace_id", "event_id"]; isOneToOne: false; referencedRelation: "event_workspaces"; referencedColumns: ["id", "event_id"] },
        ]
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
          color: string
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
          color?: string
          updated_at?: string
          tags?: string[]
        }
        Update: Partial<Database['public']['Tables']['event_notes']['Insert']>
        Relationships: [
          { foreignKeyName: "event_notes_author_id_fkey"; columns: ["author_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "event_notes_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "event_notes_workspace_event_fkey"; columns: ["workspace_id", "event_id"]; isOneToOne: false; referencedRelation: "event_workspaces"; referencedColumns: ["id", "event_id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "event_vendor_shortlists_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "vendor_categories"; referencedColumns: ["id"] },
          { foreignKeyName: "event_vendor_shortlists_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "events"; referencedColumns: ["id"] },
          { foreignKeyName: "event_vendor_shortlists_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
      }
      vendor_favorites: {
        Row: { id: string; customer_id: string; vendor_id: string; created_at: string }
        Insert: { id?: string; customer_id: string; vendor_id: string }
        Update: { id?: string }
        Relationships: [
          { foreignKeyName: "vendor_favorites_customer_id_fkey"; columns: ["customer_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "vendor_favorites_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
      }
      vendor_category_mappings: {
        Row: { id: string; vendor_id: string; category_id: string; is_primary: boolean; created_at: string }
        Insert: { id?: string; vendor_id: string; category_id: string; is_primary?: boolean }
        Update: { id?: string; is_primary?: boolean }
        Relationships: [
          { foreignKeyName: "vendor_category_mappings_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "vendor_categories"; referencedColumns: ["id"] },
          { foreignKeyName: "vendor_category_mappings_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "vendor_services_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "vendor_categories"; referencedColumns: ["id"] },
          { foreignKeyName: "vendor_services_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "vendor_packages_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "vendor_portfolio_items_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "vendor_availability_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "vendor_verifications_reviewed_by_fkey"; columns: ["reviewed_by"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "vendor_verifications_vendor_id_fkey"; columns: ["vendor_id"]; isOneToOne: false; referencedRelation: "vendor_profiles"; referencedColumns: ["id"] },
        ]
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
        Relationships: [
          { foreignKeyName: "audit_logs_actor_id_fkey"; columns: ["actor_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
      }
      budget_categories: {
        Row: { id: string; name: string; icon: string | null; is_default: boolean; created_at: string }
        Insert: { id?: string; name: string; icon?: string | null; is_default?: boolean }
        Update: { id?: string; name?: string; icon?: string | null; is_default?: boolean }
        Relationships: []
      }
      review_helpful_votes: {
        Row: { id: string; review_id: string; user_id: string; created_at: string }
        Insert: { id?: string; review_id: string; user_id: string }
        Update: never
        Relationships: [
          { foreignKeyName: "review_helpful_votes_review_id_fkey"; columns: ["review_id"]; isOneToOne: false; referencedRelation: "reviews"; referencedColumns: ["id"] },
          { foreignKeyName: "review_helpful_votes_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "user_profiles"; referencedColumns: ["id"] },
        ]
      }
    }
    Views: Record<string, never>
    Functions: {
      transition_booking: { Args: { p_booking_id: string; p_status: string }; Returns: Database['public']['Tables']['bookings']['Row'] }
      respond_to_quotation: { Args: { p_quotation_id: string; p_action: 'accept' | 'reject' }; Returns: Database['public']['Tables']['quotations']['Row'] }
      is_admin: { Args: Record<string, never>; Returns: boolean }
      my_vendor_id: { Args: Record<string, never>; Returns: string | null }
    }
    Enums: Record<string, never>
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
