import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import creatorRows from '../mocks/creators.json';
import { creatorSchema } from '../schemas/creator.schema';
import type { Creator } from '../types/settings.types';

/** A `creators` row as Supabase returns it. */
export type CreatorRow = Database['public']['Tables']['creators']['Row'];

// Copied so follows made on mocks last for the session without touching the JSON module.
const mockRows: CreatorRow[] = (creatorRows as CreatorRow[]).map((row) => ({ ...row }));

/** Maps a `creators` row (snake_case) to a parsed app `Creator` (camelCase). */
export const toCreator = (row: CreatorRow): Creator => {
  return creatorSchema.parse({
    id: row.id,
    name: row.name,
    initials: row.initials,
    platform: row.platform,
    handle: row.handle,
    focus: row.focus,
    about: row.about,
    stat: row.stat,
    freshness: row.freshness,
    foundVia: row.found_via,
    covers: row.covers,
    suggested: row.suggested,
    followedAt: row.followed_at,
  });
};

/** Reads and changes followed journalists and creators in Supabase, or in mocks when `VITE_USE_MOCKS=true`. */
export const creatorsService = {
  /** Every creator: followed, suggested, or found by search. */
  async getCreators(): Promise<Creator[]> {
    if (env.useMocks) return mockRows.map(toCreator);

    const { data, error } = await supabase.from('creators').select('*').order('name');
    if (error) throw error;
    return data.map(toCreator);
  },

  /** Follows a creator (`followedAt` set) or unfollows them (null). */
  async setFollowedAt(id: string, followedAt: string | null): Promise<void> {
    if (env.useMocks) {
      const row = mockRows.find((r) => r.id === id);
      if (!row) throw new Error(`No creator ${id}`);
      row.followed_at = followedAt;
      return;
    }

    const { error } = await supabase
      .from('creators')
      .update({ followed_at: followedAt })
      .eq('id', id);
    if (error) throw error;
  },

  /** Follows a podcast feed, channel or profile the user pasted a link to. */
  async addByLink(link: Pick<Creator, 'name' | 'initials' | 'platform' | 'handle'>): Promise<void> {
    const values = { ...link, followed_at: new Date().toISOString() };
    if (env.useMocks) {
      mockRows.push({
        ...values,
        id: `cr-added-${mockRows.length}`,
        focus: null,
        about: null,
        stat: null,
        freshness: null,
        found_via: null,
        covers: [],
        suggested: false,
      });
      return;
    }

    const { error } = await supabase.from('creators').insert(values);
    if (error) throw error;
  },
};
