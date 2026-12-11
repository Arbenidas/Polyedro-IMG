export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      editorial_public_radar_items: {
        Row: { active:boolean; canonical_url:string; category:string; citations:Json; created_at:string; id:string; published_at:string; publisher:string; summary_es:string; tags:string[]; takeaways:string[]; title:string; topic_category:string; updated_at:string; why_it_matters:string }
        Insert: { active?:boolean; canonical_url:string; category:string; citations?:Json; created_at?:string; id?:string; published_at:string; publisher:string; summary_es:string; tags?:string[]; takeaways?:string[]; title:string; topic_category?:string; updated_at?:string; why_it_matters?:string }
        Update: { active?:boolean; canonical_url?:string; category?:string; citations?:Json; created_at?:string; id?:string; published_at?:string; publisher?:string; summary_es?:string; tags?:string[]; takeaways?:string[]; title?:string; topic_category?:string; updated_at?:string; why_it_matters?:string }
        Relationships: []
      }
      editorial_public_radar_state: {
        Row: { dismissed_at:string|null; item_id:string; opened_at:string|null; owner_id:string; saved_at:string|null; status:string; updated_at:string; used_at:string|null }
        Insert: { dismissed_at?:string|null; item_id:string; opened_at?:string|null; owner_id:string; saved_at?:string|null; status?:string; updated_at?:string; used_at?:string|null }
        Update: { dismissed_at?:string|null; item_id?:string; opened_at?:string|null; owner_id?:string; saved_at?:string|null; status?:string; updated_at?:string; used_at?:string|null }
        Relationships: [
          { foreignKeyName:"editorial_public_radar_state_item_id_fkey"; columns:["item_id"]; isOneToOne:false; referencedRelation:"editorial_public_radar_items"; referencedColumns:["id"] }
        ]
      }
      editorial_assets: {
        Row: {
          brand_id: string
          byte_size: number
          content_hash: string | null
          created_at: string
          id: string
          kind: string
          metadata: Json
          mime_type: string
          name: string
          owner_id: string
          project_id: string | null
          storage_path: string
          tags: string[]
          updated_at: string
        }
        Insert: {
          brand_id: string
          byte_size?: number
          content_hash?: string | null
          created_at?: string
          id?: string
          kind: string
          metadata?: Json
          mime_type: string
          name: string
          owner_id: string
          project_id?: string | null
          storage_path: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          brand_id?: string
          byte_size?: number
          content_hash?: string | null
          created_at?: string
          id?: string
          kind?: string
          metadata?: Json
          mime_type?: string
          name?: string
          owner_id?: string
          project_id?: string | null
          storage_path?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_assets_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "editorial_assets_project_owner_fkey"
            columns: ["project_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_projects"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_brands: {
        Row: {
          radar_focus_terms: string[]
          radar_freshness_days: number
          radar_interests: string[]
          radar_topics: string[]
          radar_audience_country: string | null
          radar_onboarded_at: string | null
          anti_patterns: string[]
          created_at: string
          description: string
          generation_provider: string
          id: string
          name: string
          owner_id: string
          palette: string[]
          pillars: string[]
          radar_provider: string
          reference_sources: string[]
          slug: string
          status: string
          updated_at: string
          voice: Json
        }
        Insert: {
          radar_focus_terms?: string[]
          radar_freshness_days?: number
          radar_interests?: string[]
          radar_topics?: string[]
          radar_audience_country?: string | null
          radar_onboarded_at?: string | null
          anti_patterns?: string[]
          created_at?: string
          description?: string
          generation_provider?: string
          id?: string
          name: string
          owner_id: string
          palette?: string[]
          pillars?: string[]
          radar_provider?: string
          reference_sources?: string[]
          slug: string
          status?: string
          updated_at?: string
          voice?: Json
        }
        Update: {
          radar_focus_terms?: string[]
          radar_freshness_days?: number
          radar_interests?: string[]
          radar_topics?: string[]
          radar_audience_country?: string | null
          radar_onboarded_at?: string | null
          anti_patterns?: string[]
          created_at?: string
          description?: string
          generation_provider?: string
          id?: string
          name?: string
          owner_id?: string
          palette?: string[]
          pillars?: string[]
          radar_provider?: string
          reference_sources?: string[]
          slug?: string
          status?: string
          updated_at?: string
          voice?: Json
        }
        Relationships: []
      }
      editorial_outputs: {
        Row: {
          brand_id: string
          content: Json
          created_at: string
          id: string
          instruction: string
          kind: string
          owner_id: string
          title: string
          topic_id: string
          updated_at: string
        }
        Insert: {
          brand_id: string
          content?: Json
          created_at?: string
          id?: string
          instruction?: string
          kind: string
          owner_id: string
          title: string
          topic_id: string
          updated_at?: string
        }
        Update: {
          brand_id?: string
          content?: Json
          created_at?: string
          id?: string
          instruction?: string
          kind?: string
          owner_id?: string
          title?: string
          topic_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_outputs_topic_id_owner_id_brand_id_fkey"
            columns: ["topic_id", "owner_id", "brand_id"]
            isOneToOne: false
            referencedRelation: "editorial_topics"
            referencedColumns: ["id", "owner_id", "brand_id"]
          },
        ]
      }
      editorial_projects: {
        Row: {
          brand_id: string
          channel: string
          created_at: string
          generation_mode: string
          id: string
          owner_id: string
          plan: Json
          preferences: Json
          selected_slide_id: string | null
          source_text: string
          status: string
          topic: string
          topic_draft: Json | null
          updated_at: string
          version: number
        }
        Insert: {
          brand_id: string
          channel?: string
          created_at?: string
          generation_mode?: string
          id?: string
          owner_id: string
          plan?: Json
          preferences?: Json
          selected_slide_id?: string | null
          source_text: string
          status?: string
          topic: string
          topic_draft?: Json | null
          updated_at?: string
          version?: number
        }
        Update: {
          brand_id?: string
          channel?: string
          created_at?: string
          generation_mode?: string
          id?: string
          owner_id?: string
          plan?: Json
          preferences?: Json
          selected_slide_id?: string | null
          source_text?: string
          status?: string
          topic?: string
          topic_draft?: Json | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "editorial_projects_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_radar_items: {
        Row: {
          brand_id: string
          canonical_url: string
          category: string
          citations: Json
          discard_reason: string
          expansion: Json
          dismissed_at: string | null
          first_seen_at: string
          hook_angles: Json
          id: string
          knowledge_brief: Json
          language: string
          last_seen_at: string
          opened_at: string | null
          original_url: string
          owner_id: string
          position: number
          primer_es: string
          published_at: string | null
          publisher: string
          run_id: string
          saved_at: string | null
          score: number
          score_breakdown: Json
          social_hook: string
          status: string
          suggested_angle: string
          summary_es: string
          tags: string[]
          takeaways: string[]
          theme_key: string
          title: string
          topic_category: string
          url_hash: string
          used_at: string | null
          why_it_matters: string
        }
        Insert: {
          brand_id: string
          canonical_url: string
          category: string
          citations?: Json
          discard_reason?: string
          expansion?: Json
          dismissed_at?: string | null
          first_seen_at?: string
          hook_angles?: Json
          id?: string
          knowledge_brief?: Json
          language?: string
          last_seen_at?: string
          opened_at?: string | null
          original_url: string
          owner_id: string
          position: number
          primer_es?: string
          published_at?: string | null
          publisher?: string
          run_id: string
          saved_at?: string | null
          score: number
          score_breakdown?: Json
          social_hook?: string
          status?: string
          suggested_angle?: string
          summary_es?: string
          tags?: string[]
          takeaways?: string[]
          theme_key?: string
          title: string
          topic_category: string
          url_hash: string
          used_at?: string | null
          why_it_matters?: string
        }
        Update: {
          brand_id?: string
          canonical_url?: string
          category?: string
          citations?: Json
          discard_reason?: string
          expansion?: Json
          dismissed_at?: string | null
          first_seen_at?: string
          hook_angles?: Json
          id?: string
          knowledge_brief?: Json
          language?: string
          last_seen_at?: string
          opened_at?: string | null
          original_url?: string
          owner_id?: string
          position?: number
          primer_es?: string
          published_at?: string | null
          publisher?: string
          run_id?: string
          saved_at?: string | null
          score?: number
          score_breakdown?: Json
          social_hook?: string
          status?: string
          suggested_angle?: string
          summary_es?: string
          tags?: string[]
          takeaways?: string[]
          theme_key?: string
          title?: string
          topic_category?: string
          url_hash?: string
          used_at?: string | null
          why_it_matters?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_radar_items_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "editorial_radar_items_run_owner_fkey"
            columns: ["run_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_radar_runs"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_radar_observations: {
        Row: {
          item_id: string
          owner_id: string
          position: number
          run_id: string
          snapshot: Json
        }
        Insert: {
          item_id: string
          owner_id: string
          position: number
          run_id: string
          snapshot: Json
        }
        Update: {
          item_id?: string
          owner_id?: string
          position?: number
          run_id?: string
          snapshot?: Json
        }
        Relationships: [
          {
            foreignKeyName: "editorial_radar_observations_item_id_owner_id_fkey"
            columns: ["item_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_radar_items"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "editorial_radar_observations_run_id_owner_id_fkey"
            columns: ["run_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_radar_runs"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_radar_runs: {
        Row: {
          brand_id: string
          candidate_count: number
          created_at: string
          discarded: Json
          editor_model: string
          editorial_date: string
          error_message: string | null
          finished_at: string | null
          id: string
          owner_id: string
          prompt_version: string
          queries: Json
          run_key: string
          search_model: string
          selected_count: number
          started_at: string
          status: string
          token_usage: Json
          trigger_kind: string
        }
        Insert: {
          brand_id: string
          candidate_count?: number
          created_at?: string
          discarded?: Json
          editor_model?: string
          editorial_date: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          owner_id: string
          prompt_version?: string
          queries?: Json
          run_key?: string
          search_model?: string
          selected_count?: number
          started_at?: string
          status?: string
          token_usage?: Json
          trigger_kind?: string
        }
        Update: {
          brand_id?: string
          candidate_count?: number
          created_at?: string
          discarded?: Json
          editor_model?: string
          editorial_date?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          owner_id?: string
          prompt_version?: string
          queries?: Json
          run_key?: string
          search_model?: string
          selected_count?: number
          started_at?: string
          status?: string
          token_usage?: Json
          trigger_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_radar_runs_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_scripts: {
        Row: {
          angle: string
          audience: string
          brand_id: string
          created_at: string
          duration: number
          id: string
          knowledge_brief: Json | null
          objective: string
          owner_id: string
          research_meta: Json | null
          script: Json
          source_mode: string
          source_text: string
          sources: Json
          status: string
          title: string
          topic_id: string | null
          updated_at: string
        }
        Insert: {
          angle?: string
          audience?: string
          brand_id: string
          created_at?: string
          duration?: number
          id?: string
          knowledge_brief?: Json | null
          objective?: string
          owner_id: string
          research_meta?: Json | null
          script: Json
          source_mode: string
          source_text: string
          sources?: Json
          status?: string
          title: string
          topic_id?: string | null
          updated_at?: string
        }
        Update: {
          angle?: string
          audience?: string
          brand_id?: string
          created_at?: string
          duration?: number
          id?: string
          knowledge_brief?: Json | null
          objective?: string
          owner_id?: string
          research_meta?: Json | null
          script?: Json
          source_mode?: string
          source_text?: string
          sources?: Json
          status?: string
          title?: string
          topic_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_scripts_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_series: {
        Row: {
          brand_id: string
          created_at: string
          id: string
          lesson_count: number
          owner_id: string
          reading_level: string
          status: string
          technology: string
          title: string
          updated_at: string
        }
        Insert: {
          brand_id: string
          created_at?: string
          id?: string
          lesson_count?: number
          owner_id: string
          reading_level?: string
          status?: string
          technology?: string
          title: string
          updated_at?: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          id?: string
          lesson_count?: number
          owner_id?: string
          reading_level?: string
          status?: string
          technology?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_series_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_slides: {
        Row: {
          body: string
          created_at: string
          headline: string
          id: string
          key_point: string
          owner_id: string
          position: number
          project_id: string
          recipe_id: string
          role: string
          scene: Json
          updated_at: string
          version: number
        }
        Insert: {
          body?: string
          created_at?: string
          headline: string
          id?: string
          key_point?: string
          owner_id: string
          position: number
          project_id: string
          recipe_id: string
          role: string
          scene?: Json
          updated_at?: string
          version?: number
        }
        Update: {
          body?: string
          created_at?: string
          headline?: string
          id?: string
          key_point?: string
          owner_id?: string
          position?: number
          project_id?: string
          recipe_id?: string
          role?: string
          scene?: Json
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "editorial_slides_project_owner_fkey"
            columns: ["project_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_projects"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_source_documents: {
        Row: {
          interest_area: string
          author: string
          authority: number
          brand_id: string
          canonical_url: string
          content: string
          excerpt: string
          fetched_at: string
          id: string
          lane: string
          metadata: Json
          owner_id: string
          popularity: number
          published_at: string | null
          publisher: string
          search_vector: unknown
          source_key: string
          title: string
        }
        Insert: {
          interest_area?: string
          author?: string
          authority: number
          brand_id: string
          canonical_url: string
          content?: string
          excerpt?: string
          fetched_at?: string
          id?: string
          lane: string
          metadata?: Json
          owner_id: string
          popularity?: number
          published_at?: string | null
          publisher?: string
          search_vector?: unknown
          source_key: string
          title: string
        }
        Update: {
          interest_area?: string
          author?: string
          authority?: number
          brand_id?: string
          canonical_url?: string
          content?: string
          excerpt?: string
          fetched_at?: string
          id?: string
          lane?: string
          metadata?: Json
          owner_id?: string
          popularity?: number
          published_at?: string | null
          publisher?: string
          search_vector?: unknown
          source_key?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_source_documents_brand_id_owner_id_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_sources: {
        Row: {
          interest_areas: string[]
          author: string
          authority: number
          brand_id: string
          checked_at: string | null
          enabled: boolean
          id: string
          kind: string
          label: string
          lane: string
          notes: string
          owner_id: string
          priority: number
          source_key: string
          state: Json
          url: string
        }
        Insert: {
          interest_areas?: string[]
          author?: string
          authority?: number
          brand_id: string
          checked_at?: string | null
          enabled?: boolean
          id?: string
          kind: string
          label: string
          lane?: string
          notes?: string
          owner_id: string
          priority?: number
          source_key: string
          state?: Json
          url: string
        }
        Update: {
          interest_areas?: string[]
          author?: string
          authority?: number
          brand_id?: string
          checked_at?: string | null
          enabled?: boolean
          id?: string
          kind?: string
          label?: string
          lane?: string
          notes?: string
          owner_id?: string
          priority?: number
          source_key?: string
          state?: Json
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_sources_brand_id_owner_id_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      editorial_topics: {
        Row: {
          body: string
          brand_id: string
          category: string
          created_at: string
          dossier: Json | null
          id: string
          key_takeaways: Json
          knowledge_brief: Json | null
          model: string
          owner_id: string
          provider: string
          public_radar_item_id: string | null
          quality_audit: Json | null
          radar_item_id: string | null
          research_meta: Json | null
          researched_at: string | null
          series_id: string | null
          series_meta: Json | null
          series_position: number | null
          sources: Json
          title: string
          updated_at: string
        }
        Insert: {
          body?: string
          brand_id: string
          category?: string
          created_at?: string
          dossier?: Json | null
          id?: string
          key_takeaways?: Json
          knowledge_brief?: Json | null
          model?: string
          owner_id: string
          provider?: string
          public_radar_item_id?: string | null
          quality_audit?: Json | null
          radar_item_id?: string | null
          research_meta?: Json | null
          researched_at?: string | null
          series_id?: string | null
          series_meta?: Json | null
          series_position?: number | null
          sources?: Json
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          brand_id?: string
          category?: string
          created_at?: string
          dossier?: Json | null
          id?: string
          key_takeaways?: Json
          knowledge_brief?: Json | null
          model?: string
          owner_id?: string
          provider?: string
          public_radar_item_id?: string | null
          quality_audit?: Json | null
          radar_item_id?: string | null
          research_meta?: Json | null
          researched_at?: string | null
          series_id?: string | null
          series_meta?: Json | null
          series_position?: number | null
          sources?: Json
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_topics_brand_owner_fkey"
            columns: ["brand_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_brands"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "editorial_topics_series_owner_fkey"
            columns: ["series_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "editorial_series"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "editorial_topics_public_radar_item_id_fkey"
            columns: ["public_radar_item_id"]
            isOneToOne: false
            referencedRelation: "editorial_public_radar_items"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      editorial_radar_topics_valid: {
        Args: { topics: string[] };
        Returns: boolean;
      };
      create_editorial_series: {
        Args: { p_brand_id: string; p_series: Json; p_lessons: Json };
        Returns: Database["public"]["Tables"]["editorial_series"]["Row"];
      };
      claim_editorial_radar_run: {
        Args: {
          p_brand_id: string
          p_owner_id: string
          p_run_key: string
          p_trigger?: string
        }
        Returns: Json
      }
      editorial_radar_item_snapshot: {
        Args: { p_brand_id: string; p_item_id: string }
        Returns: Json
      }
      finish_editorial_radar_run: {
        Args: { p_diagnostics: Json; p_items: Json; p_run_id: string }
        Returns: Json
      }
      ingest_editorial_radar_run: {
        Args: {
          p_brand_slug: string
          p_editorial_date: string
          p_force: boolean
          p_items: Json
          p_owner_id: string
          p_phase: string
          p_run: Json
        }
        Returns: Json
      }
      latest_editorial_radar: { Args: { p_brand_id: string }; Returns: Json }
      prune_editorial_source_documents: {
        Args: { p_brand_id: string; p_owner_id: string }
        Returns: undefined
      }
      reserve_editorial_operation: {
        Args: { p_key: string; p_kind: string }
        Returns: Json
      }
      reserve_editorial_search: {
        Args: {
          p_brand_id: string
          p_context?: string
          p_key: string
          p_owner_id: string
          p_provider: string
        }
        Returns: Json
      }
      search_editorial_sources: {
        Args: { p_brand_id: string; p_limit?: number; p_query: string }
        Returns: {
          author: string
          authority: number
          brand_id: string
          canonical_url: string
          content: string
          excerpt: string
          fetched_at: string
          id: string
          lane: string
          metadata: Json
          owner_id: string
          popularity: number
          published_at: string | null
          publisher: string
          search_vector: unknown
          source_key: string
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "editorial_source_documents"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      verify_editorial_budget: {
        Args: { p_snapshot: Json }
        Returns: undefined
      }
      verify_editorial_search_budget: {
        Args: { p_snapshot: Json }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
