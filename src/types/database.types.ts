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
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      story_type: 'news' | 'transfer' | 'rumour';
    };
    CompositeTypes: { [_ in never]: never };
  };
};
