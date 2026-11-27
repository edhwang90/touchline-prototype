// Placeholder until the first `pnpm db:types`, which overwrites this file with the real schema.
// After that, never edit it by hand.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      stories: {
        Row: {
          id: string;
          published_at: string;
          type: Database['public']['Enums']['story_type'];
          headline: string;
          url: string | null;
          club: string;
          competition: string;
          source_name: string;
          source_rating: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          published_at: string;
          type: Database['public']['Enums']['story_type'];
          headline: string;
          url?: string | null;
          club: string;
          competition: string;
          source_name: string;
          source_rating: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          published_at?: string;
          type?: Database['public']['Enums']['story_type'];
          headline?: string;
          url?: string | null;
          club?: string;
          competition?: string;
          source_name?: string;
          source_rating?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      follow_targets: {
        Row: {
          id: string;
          name: string;
          code: string;
          kind: Database['public']['Enums']['follow_kind'];
          detail: string;
          crest_tone: Database['public']['Enums']['crest_tone'];
          followed_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          kind: Database['public']['Enums']['follow_kind'];
          detail: string;
          crest_tone?: Database['public']['Enums']['crest_tone'];
          followed_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          kind?: Database['public']['Enums']['follow_kind'];
          detail?: string;
          crest_tone?: Database['public']['Enums']['crest_tone'];
          followed_at?: string | null;
        };
        Relationships: [];
      };
      matches: {
        Row: {
          id: string;
          competition: string;
          round: string;
          venue: string;
          kickoff_at: string;
          status: Database['public']['Enums']['match_status'];
          minute: number | null;
          home_team: string;
          away_team: string;
          home_code: string;
          away_code: string;
          home_score: number | null;
          away_score: number | null;
          goal_minutes: number[];
          last_event: string | null;
          pinned_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          competition: string;
          round: string;
          venue: string;
          kickoff_at: string;
          status: Database['public']['Enums']['match_status'];
          minute?: number | null;
          home_team: string;
          away_team: string;
          home_code: string;
          away_code: string;
          home_score?: number | null;
          away_score?: number | null;
          goal_minutes?: number[];
          last_event?: string | null;
          pinned_at?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          competition?: string;
          round?: string;
          venue?: string;
          kickoff_at?: string;
          status?: Database['public']['Enums']['match_status'];
          minute?: number | null;
          home_team?: string;
          away_team?: string;
          home_code?: string;
          away_code?: string;
          home_score?: number | null;
          away_score?: number | null;
          goal_minutes?: number[];
          last_event?: string | null;
          pinned_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      rumour_threads: {
        Row: {
          id: string;
          club: string;
          direction: Database['public']['Enums']['transfer_direction'];
          transfer_window: Database['public']['Enums']['transfer_window'];
          title: string;
          summary: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          club: string;
          direction: Database['public']['Enums']['transfer_direction'];
          transfer_window: Database['public']['Enums']['transfer_window'];
          title: string;
          summary: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          club?: string;
          direction?: Database['public']['Enums']['transfer_direction'];
          transfer_window?: Database['public']['Enums']['transfer_window'];
          title?: string;
          summary?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      rumour_reports: {
        Row: {
          id: string;
          thread_id: string;
          published_at: string;
          source_name: string;
          source_rating: number;
          stance: Database['public']['Enums']['report_stance'];
          stage: Database['public']['Enums']['deal_stage'] | null;
          claim: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          published_at: string;
          source_name: string;
          source_rating: number;
          stance: Database['public']['Enums']['report_stance'];
          stage?: Database['public']['Enums']['deal_stage'] | null;
          claim: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          published_at?: string;
          source_name?: string;
          source_rating?: number;
          stance?: Database['public']['Enums']['report_stance'];
          stage?: Database['public']['Enums']['deal_stage'] | null;
          claim?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rumour_reports_thread_id_fkey';
            columns: ['thread_id'];
            isOneToOne: false;
            referencedRelation: 'rumour_threads';
            referencedColumns: ['id'];
          },
        ];
      };
      news_sources: {
        Row: {
          id: string;
          name: string;
          kind: string | null;
          url: string;
          covers: string[];
          enabled: boolean;
          rating: number;
          stories_this_month: number | null;
          suggestion_reason: string | null;
          added_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          kind?: string | null;
          url: string;
          covers?: string[];
          enabled?: boolean;
          rating?: number;
          stories_this_month?: number | null;
          suggestion_reason?: string | null;
          added_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          kind?: string | null;
          url?: string;
          covers?: string[];
          enabled?: boolean;
          rating?: number;
          stories_this_month?: number | null;
          suggestion_reason?: string | null;
          added_at?: string | null;
        };
        Relationships: [];
      };
      creators: {
        Row: {
          id: string;
          name: string;
          initials: string;
          platform: Database['public']['Enums']['creator_platform'];
          handle: string | null;
          focus: string | null;
          about: string | null;
          stat: string | null;
          freshness: string | null;
          found_via: string | null;
          covers: string[];
          suggested: boolean;
          followed_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          initials: string;
          platform: Database['public']['Enums']['creator_platform'];
          handle?: string | null;
          focus?: string | null;
          about?: string | null;
          stat?: string | null;
          freshness?: string | null;
          found_via?: string | null;
          covers?: string[];
          suggested?: boolean;
          followed_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          initials?: string;
          platform?: Database['public']['Enums']['creator_platform'];
          handle?: string | null;
          focus?: string | null;
          about?: string | null;
          stat?: string | null;
          freshness?: string | null;
          found_via?: string | null;
          covers?: string[];
          suggested?: boolean;
          followed_at?: string | null;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          id: boolean;
          scores_provider: Database['public']['Enums']['scores_provider'] | null;
          scores_key_last4: string | null;
          scores_refresh_seconds: number;
        };
        Insert: {
          id?: boolean;
          scores_provider?: Database['public']['Enums']['scores_provider'] | null;
          scores_key_last4?: string | null;
          scores_refresh_seconds?: number;
        };
        Update: {
          id?: boolean;
          scores_provider?: Database['public']['Enums']['scores_provider'] | null;
          scores_key_last4?: string | null;
          scores_refresh_seconds?: number;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      story_type: 'news' | 'transfer' | 'rumour';
      follow_kind: 'club' | 'league';
      crest_tone: 'neutral' | 'red' | 'indigo';
      match_status: 'scheduled' | 'live' | 'half_time' | 'finished';
      transfer_direction: 'inbound' | 'outbound';
      transfer_window: 'january' | 'summer';
      deal_stage: 'rumour' | 'interest' | 'talks' | 'fee_agreed' | 'signed';
      report_stance:
        | 'first_report'
        | 'supports'
        | 'new_detail'
        | 'disputes'
        | 'denies'
        | 'confirms'
        | 'fee_agreed';
      creator_platform: 'bluesky' | 'mastodon' | 'youtube' | 'podcast' | 'newsletter' | 'x';
      scores_provider: 'football_data' | 'api_football' | 'sportmonks' | 'thesportsdb';
    };
    CompositeTypes: { [_ in never]: never };
  };
};
