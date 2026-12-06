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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          feedback_sheet_id: string | null
          id: boolean
          scores_key_last4: string | null
          scores_provider: Database["public"]["Enums"]["scores_provider"] | null
        }
        ComputedFields: never
        Insert: {
          feedback_sheet_id?: string | null
          id?: boolean
          scores_key_last4?: string | null
          scores_provider?:
            | Database["public"]["Enums"]["scores_provider"]
            | null
        }
        Update: {
          feedback_sheet_id?: string | null
          id?: boolean
          scores_key_last4?: string | null
          scores_provider?:
            | Database["public"]["Enums"]["scores_provider"]
            | null
        }
        Relationships: []
      }
      club_squads: {
        Row: {
          api_football_id: number
          club: string
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          api_football_id: number
          club: string
          synced_at?: string | null
        }
        Update: {
          api_football_id?: number
          club?: string
          synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_squads_club_fkey"
            columns: ["club"]
            isOneToOne: true
            referencedRelation: "follow_targets"
            referencedColumns: ["name"]
          },
        ]
      }
      creators: {
        Row: {
          about: string | null
          covers: string[]
          default_rating: number
          feed_url: string | null
          focus: string | null
          found_via: string | null
          freshness: string | null
          handle: string | null
          id: string
          initials: string
          name: string
          platform: Database["public"]["Enums"]["creator_platform"]
          stat: string | null
          suggested: boolean
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          covers?: string[]
          default_rating?: number
          feed_url?: string | null
          focus?: string | null
          found_via?: string | null
          freshness?: string | null
          handle?: string | null
          id?: string
          initials: string
          name: string
          platform: Database["public"]["Enums"]["creator_platform"]
          stat?: string | null
          suggested?: boolean
        }
        Update: {
          about?: string | null
          covers?: string[]
          default_rating?: number
          feed_url?: string | null
          focus?: string | null
          found_via?: string | null
          freshness?: string | null
          handle?: string | null
          id?: string
          initials?: string
          name?: string
          platform?: Database["public"]["Enums"]["creator_platform"]
          stat?: string | null
          suggested?: boolean
        }
        Relationships: []
      }
      follow_targets: {
        Row: {
          code: string
          detail: string
          id: string
          kind: Database["public"]["Enums"]["follow_kind"]
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          detail: string
          id?: string
          kind: Database["public"]["Enums"]["follow_kind"]
          name: string
        }
        Update: {
          code?: string
          detail?: string
          id?: string
          kind?: Database["public"]["Enums"]["follow_kind"]
          name?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          away_code: string | null
          away_score: number | null
          away_team: string
          competition: string
          football_data_id: number | null
          goal_minutes: number[]
          home_code: string | null
          home_score: number | null
          home_team: string
          id: string
          kickoff_at: string
          last_event: string | null
          minute: number | null
          round: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          away_code?: string | null
          away_score?: number | null
          away_team: string
          competition: string
          football_data_id?: number | null
          goal_minutes?: number[]
          home_code?: string | null
          home_score?: number | null
          home_team: string
          id?: string
          kickoff_at: string
          last_event?: string | null
          minute?: number | null
          round: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at?: string
          venue?: string | null
        }
        Update: {
          away_code?: string | null
          away_score?: number | null
          away_team?: string
          competition?: string
          football_data_id?: number | null
          goal_minutes?: number[]
          home_code?: string | null
          home_score?: number | null
          home_team?: string
          id?: string
          kickoff_at?: string
          last_event?: string | null
          minute?: number | null
          round?: string
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
          venue?: string | null
        }
        Relationships: []
      }
      news_sources: {
        Row: {
          covers: string[]
          created_at: string
          default_rating: number
          id: string
          is_default: boolean
          kind: string | null
          name: string
          stories_this_month: number | null
          suggestion_reason: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          covers?: string[]
          created_at?: string
          default_rating?: number
          id?: string
          is_default?: boolean
          kind?: string | null
          name: string
          stories_this_month?: number | null
          suggestion_reason?: string | null
          url: string
        }
        Update: {
          covers?: string[]
          created_at?: string
          default_rating?: number
          id?: string
          is_default?: boolean
          kind?: string | null
          name?: string
          stories_this_month?: number | null
          suggestion_reason?: string | null
          url?: string
        }
        Relationships: []
      }
      players: {
        Row: {
          club: string
          id: number
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          club: string
          id: number
          name: string
          updated_at?: string
        }
        Update: {
          club?: string
          id?: number
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_club_fkey"
            columns: ["club"]
            isOneToOne: false
            referencedRelation: "club_squads"
            referencedColumns: ["club"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      rumor_reports: {
        Row: {
          claim: string
          created_at: string
          id: string
          published_at: string
          source_id: string
          stage: Database["public"]["Enums"]["deal_stage"] | null
          stance: Database["public"]["Enums"]["report_stance"]
          thread_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          claim: string
          created_at?: string
          id?: string
          published_at: string
          source_id: string
          stage?: Database["public"]["Enums"]["deal_stage"] | null
          stance: Database["public"]["Enums"]["report_stance"]
          thread_id: string
          url: string
        }
        Update: {
          claim?: string
          created_at?: string
          id?: string
          published_at?: string
          source_id?: string
          stage?: Database["public"]["Enums"]["deal_stage"] | null
          stance?: Database["public"]["Enums"]["report_stance"]
          thread_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "rumor_reports_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rumor_reports_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "rumor_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      rumor_threads: {
        Row: {
          club: string
          created_at: string
          direction: Database["public"]["Enums"]["transfer_direction"]
          id: string
          player_id: number
          summary: string
          title: string
          transfer_window: Database["public"]["Enums"]["transfer_window"]
        }
        ComputedFields: never
        Insert: {
          club: string
          created_at?: string
          direction: Database["public"]["Enums"]["transfer_direction"]
          id?: string
          player_id: number
          summary: string
          title: string
          transfer_window: Database["public"]["Enums"]["transfer_window"]
        }
        Update: {
          club?: string
          created_at?: string
          direction?: Database["public"]["Enums"]["transfer_direction"]
          id?: string
          player_id?: number
          summary?: string
          title?: string
          transfer_window?: Database["public"]["Enums"]["transfer_window"]
        }
        Relationships: []
      }
      stories: {
        Row: {
          checked_at: string | null
          club: string
          competition: string
          created_at: string
          headline: string
          id: string
          published_at: string
          source_id: string
          type: Database["public"]["Enums"]["story_type"]
          url: string | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          club: string
          competition: string
          created_at?: string
          headline: string
          id?: string
          published_at: string
          source_id: string
          type: Database["public"]["Enums"]["story_type"]
          url?: string | null
        }
        Update: {
          checked_at?: string | null
          club?: string
          competition?: string
          created_at?: string
          headline?: string
          id?: string
          published_at?: string
          source_id?: string
          type?: Database["public"]["Enums"]["story_type"]
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stories_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      user_creators: {
        Row: {
          creator_id: string
          enabled: boolean
          followed_at: string
          rating: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          creator_id: string
          enabled?: boolean
          followed_at?: string
          rating?: number | null
          user_id?: string
        }
        Update: {
          creator_id?: string
          enabled?: boolean
          followed_at?: string
          rating?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_creators_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      user_follows: {
        Row: {
          followed_at: string
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          followed_at?: string
          target_id: string
          user_id?: string
        }
        Update: {
          followed_at?: string
          target_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_follows_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "follow_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sources: {
        Row: {
          added_at: string
          enabled: boolean
          rating: number
          source_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          enabled?: boolean
          rating: number
          source_id: string
          user_id?: string
        }
        Update: {
          added_at?: string
          enabled?: boolean
          rating?: number
          source_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      my_rumor_reports: {
        Row: {
          claim: string | null
          created_at: string | null
          id: string | null
          published_at: string | null
          source_id: string | null
          source_name: string | null
          source_rating: number | null
          stage: Database["public"]["Enums"]["deal_stage"] | null
          stance: Database["public"]["Enums"]["report_stance"] | null
          thread_id: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "rumor_reports_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rumor_reports_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "rumor_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      my_stories: {
        Row: {
          club: string | null
          competition: string | null
          created_at: string | null
          headline: string | null
          id: string | null
          published_at: string | null
          source_id: string | null
          source_name: string | null
          source_rating: number | null
          type: Database["public"]["Enums"]["story_type"] | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "stories_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      creator_platform:
        | "bluesky"
        | "mastodon"
        | "youtube"
        | "podcast"
        | "newsletter"
        | "x"
      deal_stage: "rumor" | "interest" | "talks" | "fee_agreed" | "signed"
      follow_kind: "club" | "league"
      match_status: "scheduled" | "live" | "half_time" | "finished"
      report_stance:
        | "first_report"
        | "supports"
        | "new_detail"
        | "disputes"
        | "denies"
        | "confirms"
        | "fee_agreed"
      scores_provider:
        | "football_data"
        | "api_football"
        | "sportmonks"
        | "thesportsdb"
      story_type: "news" | "transfer" | "rumor"
      transfer_direction: "inbound" | "outbound"
      transfer_window: "january" | "summer"
      user_role: "admin" | "guest"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      creator_platform: [
        "bluesky",
        "mastodon",
        "youtube",
        "podcast",
        "newsletter",
        "x",
      ],
      deal_stage: ["rumor", "interest", "talks", "fee_agreed", "signed"],
      follow_kind: ["club", "league"],
      match_status: ["scheduled", "live", "half_time", "finished"],
      report_stance: [
        "first_report",
        "supports",
        "new_detail",
        "disputes",
        "denies",
        "confirms",
        "fee_agreed",
      ],
      scores_provider: [
        "football_data",
        "api_football",
        "sportmonks",
        "thesportsdb",
      ],
      story_type: ["news", "transfer", "rumor"],
      transfer_direction: ["inbound", "outbound"],
      transfer_window: ["january", "summer"],
      user_role: ["admin", "guest"],
    },
  },
} as const
