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
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      story_type: 'news' | 'transfer' | 'rumour';
      follow_kind: 'club' | 'league';
      crest_tone: 'neutral' | 'red' | 'indigo';
      match_status: 'scheduled' | 'live' | 'half_time' | 'finished';
    };
    CompositeTypes: { [_ in never]: never };
  };
};
