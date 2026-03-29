/**
 * Types TypeScript reflétant le schéma Supabase.
 * Régénérer avec : npm run db:types
 *
 * Structure conforme à @supabase/supabase-js v2.99+
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      shops: {
        Row: {
          id: string;
          slug: string;
          name: string;
          admin_email: string;
          theme: Json;
          lat: number | null;
          lng: number | null;
          visit_reward_threshold: number;
          visit_cooldown_hours: number;
          active: boolean;
          setup_paid: boolean;
          plan_start_at: string | null;
          plan_price_cents: number;
          admin_user_id: string | null;
          notes: string | null;
          created_at: string;
          shop_type: string;
          endowed_progress_bonus: number;
          referral_enabled: boolean;
          referral_referrer_reward: string | null;
          referral_referee_reward: string | null;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          admin_email: string;
          theme?: Json;
          lat?: number | null;
          lng?: number | null;
          visit_reward_threshold?: number;
          visit_cooldown_hours?: number;
          active?: boolean;
          setup_paid?: boolean;
          plan_start_at?: string | null;
          plan_price_cents?: number;
          admin_user_id?: string | null;
          notes?: string | null;
          created_at?: string;
          shop_type?: string;
          endowed_progress_bonus?: number;
          referral_enabled?: boolean;
          referral_referrer_reward?: string | null;
          referral_referee_reward?: string | null;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          admin_email?: string;
          theme?: Json;
          lat?: number | null;
          lng?: number | null;
          visit_reward_threshold?: number;
          visit_cooldown_hours?: number;
          active?: boolean;
          setup_paid?: boolean;
          plan_start_at?: string | null;
          plan_price_cents?: number;
          admin_user_id?: string | null;
          notes?: string | null;
          created_at?: string;
          shop_type?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          shop_id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          phone: string | null;
          opted_in: boolean;
          opted_in_at: string | null;
          unsubscribed_at: string | null;
          marketing_accepted: boolean;
          apple_push_token: string | null;
          google_wallet_object_id: string | null;
          /** Dénormalisé par trigger handle_visit_insert */
          visit_count: number;
          wake_up_sent_at: string | null;
          /** Mis à jour par trigger on_visit_update_last_visit */
          last_visit_at: string | null;
          reengagement_sent_at: string | null;
          birthday_sent_year: number | null;
          birth_month_day: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          email: string;
          first_name?: string | null;
          last_name?: string | null;
          phone?: string | null;
          opted_in?: boolean;
          opted_in_at?: string | null;
          unsubscribed_at?: string | null;
          marketing_accepted?: boolean;
          apple_push_token?: string | null;
          google_wallet_object_id?: string | null;
          visit_count?: number;
          wake_up_sent_at?: string | null;
          last_visit_at?: string | null;
          reengagement_sent_at?: string | null;
          birthday_sent_year?: number | null;
          birth_month_day?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          email?: string;
          first_name?: string | null;
          last_name?: string | null;
          phone?: string | null;
          opted_in?: boolean;
          opted_in_at?: string | null;
          unsubscribed_at?: string | null;
          marketing_accepted?: boolean;
          apple_push_token?: string | null;
          google_wallet_object_id?: string | null;
          visit_count?: number;
          wake_up_sent_at?: string | null;
          last_visit_at?: string | null;
          reengagement_sent_at?: string | null;
          birthday_sent_year?: number | null;
          birth_month_day?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customers_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      visits: {
        Row: {
          id: string;
          shop_id: string;
          customer_id: string;
          tags: string[];
          visit_count: number;
          added_by: string | null;
          store_location: string | null;
          /** Fourchette de dépense optionnelle (migration 014) */
          spend_range: string | null;
          pet_id: string | null;
          observed_needs: string[] | null;
          grooming_notes: string | null;
          coat_condition: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          customer_id: string;
          tags?: string[];
          visit_count?: number;
          added_by?: string | null;
          store_location?: string | null;
          spend_range?: string | null;
          pet_id?: string | null;
          observed_needs?: string[] | null;
          grooming_notes?: string | null;
          coat_condition?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          customer_id?: string;
          tags?: string[];
          visit_count?: number;
          added_by?: string | null;
          store_location?: string | null;
          spend_range?: string | null;
          pet_id?: string | null;
          observed_needs?: string[] | null;
          grooming_notes?: string | null;
          coat_condition?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "visits_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "visits_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };
      vouchers: {
        Row: {
          id: string;
          shop_id: string;
          customer_id: string;
          visit_id: string | null;
          code: string;
          discount_pct: number;
          issued_at: string;
          redeemed_at: string | null;
          expires_at: string;
          reward_label: string | null;
          reward_rule_id: string | null;
          source: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          customer_id: string;
          visit_id?: string | null;
          code?: string;
          discount_pct?: number;
          issued_at?: string;
          redeemed_at?: string | null;
          expires_at?: string;
          reward_label?: string | null;
          reward_rule_id?: string | null;
          source?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          customer_id?: string;
          visit_id?: string | null;
          code?: string;
          discount_pct?: number;
          issued_at?: string;
          redeemed_at?: string | null;
          expires_at?: string;
          reward_label?: string | null;
          reward_rule_id?: string | null;
          source?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vouchers_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vouchers_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };
      reward_rules: {
        Row: {
          id: string;
          shop_id: string;
          name: string;
          is_default: boolean;
          priority: number;
          segment_type: string;
          segment_threshold: number | null;
          visit_threshold: number;
          reward_type: string;
          reward_pct: number | null;
          reward_amount_euros: number | null;
          reward_min_purchase_euros: number | null;
          reward_label: string | null;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          name: string;
          is_default?: boolean;
          priority?: number;
          segment_type?: string;
          segment_threshold?: number | null;
          visit_threshold?: number;
          reward_type?: string;
          reward_pct?: number | null;
          reward_amount_euros?: number | null;
          reward_min_purchase_euros?: number | null;
          reward_label?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          name?: string;
          is_default?: boolean;
          priority?: number;
          segment_type?: string;
          segment_threshold?: number | null;
          visit_threshold?: number;
          reward_type?: string;
          reward_pct?: number | null;
          reward_amount_euros?: number | null;
          reward_min_purchase_euros?: number | null;
          reward_label?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reward_rules_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      reward_rules_history: {
        Row: {
          id: string;
          rule_id: string | null;
          shop_id: string;
          changed_at: string;
          action: string;
          snapshot: Json;
        };
        Insert: {
          id?: string;
          rule_id?: string | null;
          shop_id: string;
          changed_at?: string;
          action: string;
          snapshot: Json;
        };
        Update: {
          id?: string;
          rule_id?: string | null;
          shop_id?: string;
          changed_at?: string;
          action?: string;
          snapshot?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "reward_rules_history_rule_id_fkey";
            columns: ["rule_id"];
            isOneToOne: false;
            referencedRelation: "reward_rules";
            referencedColumns: ["id"];
          }
        ];
      };
      sellers: {
        Row: {
          id: string;
          shop_id: string;
          name: string;
          active: boolean;
          location: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          name: string;
          active?: boolean;
          location?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          name?: string;
          active?: boolean;
          location?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sellers_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      push_subscriptions: {
        Row: {
          id: string;
          customer_id: string;
          shop_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          shop_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at?: string;
        };
        Update: {
          endpoint?: string;
          p256dh?: string;
          auth?: string;
        };
        Relationships: [];
      };
      feature_flags: {
        Row: {
          id: string;
          flag_name: string;
          shop_id: string | null;
          enabled: boolean;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          flag_name: string;
          shop_id?: string | null;
          enabled?: boolean;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          enabled?: boolean;
          description?: string | null;
        };
        Relationships: [];
      };
      system_config: {
        Row: { key: string; value: string; updated_at: string };
        Insert: { key: string; value: string; updated_at?: string };
        Update: { value?: string; updated_at?: string };
        Relationships: [];
      };
      deletion_requests: {
        Row: {
          id: string;
          shop_id: string;
          customer_id: string | null;
          customer_email: string;
          customer_name: string | null;
          requested_by: string | null;
          requested_by_name: string | null;
          reason: string | null;
          status: "pending" | "approved" | "rejected";
          created_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          customer_id?: string | null;
          customer_email: string;
          customer_name?: string | null;
          requested_by?: string | null;
          requested_by_name?: string | null;
          reason?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Update: {
          status?: "pending" | "approved" | "rejected";
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "deletion_requests_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      campaigns: {
        Row: {
          id: string;
          shop_id: string;
          title: string;
          message: string;
          target_tags: string[] | null;
          target_customer_ids: string[] | null;
          target_city: string | null;
          channel: string;
          sent_count: number;
          status: string;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          title: string;
          message: string;
          target_tags?: string[] | null;
          target_customer_ids?: string[] | null;
          target_city?: string | null;
          channel?: string;
          sent_count?: number;
          status?: string;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: {
          title?: string;
          message?: string;
          target_tags?: string[] | null;
          target_customer_ids?: string[] | null;
          target_city?: string | null;
          channel?: string;
          sent_count?: number;
          status?: string;
          sent_at?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          shop_id: string;
          user_id: string | null;
          user_role: string | null;
          action: string;
          resource_type: string | null;
          resource_id: string | null;
          metadata: Json | null;
          ip: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          user_id?: string | null;
          user_role?: string | null;
          action: string;
          resource_type?: string | null;
          resource_id?: string | null;
          metadata?: Json | null;
          ip?: string | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "audit_logs_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      registration_tokens: {
        Row: {
          id: string;
          token: string;
          shop_id: string;
          role: string;
          email: string | null;
          used_at: string | null;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          token?: string;
          shop_id: string;
          role: string;
          email?: string | null;
          used_at?: string | null;
          expires_at?: string;
          created_at?: string;
        };
        Update: {
          used_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "registration_tokens_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      rate_limit_buckets: {
        Row: {
          id: string;
          key: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      custom_promo_requests: {
        Row: {
          id: string;
          shop_id: string;
          customer_id: string;
          requested_by: string;
          note: string | null;
          status: string;
          reward_type: string | null;
          discount_pct: number | null;
          reward_label: string | null;
          trigger_type: string;
          trigger_at_visit: number | null;
          created_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          customer_id: string;
          requested_by: string;
          note?: string | null;
          status?: string;
          reward_type?: string | null;
          discount_pct?: number | null;
          reward_label?: string | null;
          trigger_type?: string;
          trigger_at_visit?: number | null;
          created_at?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Update: {
          status?: string;
          reward_type?: string | null;
          discount_pct?: number | null;
          reward_label?: string | null;
          trigger_type?: string;
          trigger_at_visit?: number | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "custom_promo_requests_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "custom_promo_requests_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };
      wheel_campaigns: {
        Row: {
          id: string;
          shop_id: string;
          title: string;
          prizes: Json;
          status: "draft" | "sent" | "closed";
          sent_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          title?: string;
          prizes?: Json;
          status?: "draft" | "sent" | "closed";
          sent_count?: number;
          created_at?: string;
        };
        Update: {
          title?: string;
          prizes?: Json;
          status?: "draft" | "sent" | "closed";
          sent_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "wheel_campaigns_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      wheel_spins: {
        Row: {
          id: string;
          campaign_id: string;
          customer_id: string;
          shop_id: string;
          token: string;
          prize_index: number | null;
          prize_label: string | null;
          prize_description: string | null;
          spun_at: string | null;
          redeemed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          customer_id: string;
          shop_id: string;
          token?: string;
          prize_index?: number | null;
          prize_label?: string | null;
          prize_description?: string | null;
          spun_at?: string | null;
          redeemed_at?: string | null;
          created_at?: string;
        };
        Update: {
          prize_index?: number | null;
          prize_label?: string | null;
          prize_description?: string | null;
          spun_at?: string | null;
          redeemed_at?: string | null;
        };
        Relationships: [];
      };
      automation_configs: {
        Row: {
          shop_id: string;
          reengagement_enabled: boolean;
          reengagement_days: number;
          reengagement_channel: string;
          reengagement_subject: string;
          reengagement_message: string;
          birthday_enabled: boolean;
          birthday_channel: string;
          birthday_subject: string;
          birthday_message: string;
          updated_at: string;
        };
        Insert: {
          shop_id: string;
          reengagement_enabled?: boolean;
          reengagement_days?: number;
          reengagement_channel?: string;
          reengagement_subject?: string;
          reengagement_message?: string;
          birthday_enabled?: boolean;
          birthday_channel?: string;
          birthday_subject?: string;
          birthday_message?: string;
          updated_at?: string;
        };
        Update: {
          reengagement_enabled?: boolean;
          reengagement_days?: number;
          reengagement_channel?: string;
          reengagement_subject?: string;
          reengagement_message?: string;
          birthday_enabled?: boolean;
          birthday_channel?: string;
          birthday_subject?: string;
          birthday_message?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automation_configs_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: true;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          }
        ];
      };
      scan_sessions: {
        Row: {
          id: string;
          shop_id: string;
          session_token: string;
          customer_id: string | null;
          created_at: string;
          expires_at: string;
          claimed_at: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          session_token: string;
          customer_id?: string | null;
          created_at?: string;
          expires_at?: string;
          claimed_at?: string | null;
        };
        Update: {
          customer_id?: string | null;
          claimed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "scan_sessions_shop_id_fkey";
            columns: ["shop_id"];
            isOneToOne: false;
            referencedRelation: "shops";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scan_sessions_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };
      pets: {
        Row: {
          id: string;
          shop_id: string;
          customer_id: string;
          name: string;
          breed: string | null;
          coat_type: string | null;
          notes: string | null;
          birth_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          customer_id: string;
          name: string;
          breed?: string | null;
          coat_type?: string | null;
          notes?: string | null;
          birth_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          customer_id?: string;
          name?: string;
          breed?: string | null;
          coat_type?: string | null;
          notes?: string | null;
          birth_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          shop_id: string;
          customer_id: string | null;
          pet_id: string | null;
          seller_id: string | null;
          starts_at: string;
          ends_at: string;
          service: string | null;
          status: string;
          notes: string | null;
          visit_id: string | null;
          added_by: string | null;
          session_photo_url: string | null;
          recommended_product_ids: string[];
          completed_at: string | null;
          post_session_email_sent_at: string | null;
          consumable_email_sent_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          customer_id?: string | null;
          pet_id?: string | null;
          seller_id?: string | null;
          starts_at: string;
          ends_at: string;
          service?: string | null;
          status?: string;
          notes?: string | null;
          visit_id?: string | null;
          added_by?: string | null;
          session_photo_url?: string | null;
          recommended_product_ids?: string[];
          completed_at?: string | null;
          post_session_email_sent_at?: string | null;
          consumable_email_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          customer_id?: string | null;
          pet_id?: string | null;
          seller_id?: string | null;
          starts_at?: string;
          ends_at?: string;
          service?: string | null;
          status?: string;
          notes?: string | null;
          visit_id?: string | null;
          added_by?: string | null;
          session_photo_url?: string | null;
          recommended_product_ids?: string[];
          completed_at?: string | null;
          post_session_email_sent_at?: string | null;
          consumable_email_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shop_products: {
        Row: {
          id: string;
          shop_id: string;
          name: string;
          description: string | null;
          price_cents: number | null;
          trigger_needs: string[] | null;
          photo_url: string | null;
          coat_types: string[];
          related_product_ids: string[];
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          name: string;
          description?: string | null;
          price_cents?: number | null;
          trigger_needs?: string[] | null;
          photo_url?: string | null;
          coat_types?: string[];
          related_product_ids?: string[];
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          shop_id?: string;
          name?: string;
          description?: string | null;
          price_cents?: number | null;
          trigger_needs?: string[] | null;
          photo_url?: string | null;
          coat_types?: string[];
          related_product_ids?: string[];
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      referrals: {
        Row: {
          id: string;
          shop_id: string;
          referrer_id: string;
          referee_email: string;
          referee_id: string | null;
          code: string;
          status: string;
          referrer_reward_issued_at: string | null;
          referee_reward_issued_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          referrer_id: string;
          referee_email: string;
          referee_id?: string | null;
          code?: string;
          status?: string;
          referrer_reward_issued_at?: string | null;
          referee_reward_issued_at?: string | null;
          created_at?: string;
        };
        Update: {
          referee_id?: string | null;
          status?: string;
          referrer_reward_issued_at?: string | null;
          referee_reward_issued_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_current_shop_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      is_admin_role: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

// ─── Raccourcis pratiques ─────────────────────────────────────────────────────

export type Shop = Database["public"]["Tables"]["shops"]["Row"];
export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type Visit = Database["public"]["Tables"]["visits"]["Row"];
export type Voucher = Database["public"]["Tables"]["vouchers"]["Row"];
export type Seller = Database["public"]["Tables"]["sellers"]["Row"];
export type Campaign = Database["public"]["Tables"]["campaigns"]["Row"];
export type PushSubscription = Database["public"]["Tables"]["push_subscriptions"]["Row"];
export type DeletionRequest = Database["public"]["Tables"]["deletion_requests"]["Row"];
export type FeatureFlag = Database["public"]["Tables"]["feature_flags"]["Row"];
export type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];
export type WheelCampaign = Database["public"]["Tables"]["wheel_campaigns"]["Row"];
export type WheelSpin = Database["public"]["Tables"]["wheel_spins"]["Row"];
export type AutomationConfig = Database["public"]["Tables"]["automation_configs"]["Row"];
export type RewardRuleRow = Database["public"]["Tables"]["reward_rules"]["Row"];
export type RewardRuleHistoryRow = Database["public"]["Tables"]["reward_rules_history"]["Row"];

// ─── Types de rôles ───────────────────────────────────────────────────────────
export type UserRole = "seller" | "admin";
