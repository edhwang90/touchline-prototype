import { env } from '@/config/env';
import { MOCK_USER_ID } from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import creatorRows from '../mocks/creators.json';
import userCreatorRows from '../mocks/userCreators.json';
import { creatorSchema } from '../schemas/creator.schema';
import type { Creator } from '../types/settings.types';

type Tables = Database['public']['Tables'];

/** A `creators` directory row as Supabase returns it. */
export type CreatorRow = Tables['creators']['Row'];

/** A `user_creators` row: one user following one creator. */
export type UserCreatorRow = Tables['user_creators']['Row'];

// Copied so follows made on mocks last for the session without touching the JSON modules.
const mockDirectory: CreatorRow[] = (creatorRows as CreatorRow[]).map((row) => ({ ...row }));
let mockFollows: UserCreatorRow[] = (userCreatorRows as UserCreatorRow[]).map((row) => ({
  ...row,
}));

/** Maps a `creators` row (snake_case), and when the user followed them, to a parsed app `Creator`. */
export const toCreator = (row: CreatorRow, followedAt: string | null): Creator => {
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
    followedAt,
  });
};

const mockFollowedAt = (creatorId: string): string | null =>
  mockFollows.find((f) => f.user_id === MOCK_USER_ID && f.creator_id === creatorId)?.followed_at ??
  null;

/**
 * Reads the creators directory with the signed-in user's follows, and changes their follows, in
 * Supabase or in mocks when `VITE_USE_MOCKS=true`. RLS limits user_creators to their own rows.
 */
export const creatorsService = {
  /** Every creator: followed, suggested, or found by search. */
  async getCreators(): Promise<Creator[]> {
    if (env.useMocks) return mockDirectory.map((row) => toCreator(row, mockFollowedAt(row.id)));

    const { data, error } = await supabase
      .from('creators')
      .select('*, user_creators(followed_at)')
      .order('name');
    if (error) throw error;
    return data.map((row) => toCreator(row, row.user_creators[0]?.followed_at ?? null));
  },

  /** Follows a creator (`followedAt` set) or unfollows them (null). Following again keeps the first. */
  async setFollowedAt(id: string, followedAt: string | null): Promise<void> {
    if (env.useMocks) {
      if (followedAt === null) {
        mockFollows = mockFollows.filter(
          (f) => !(f.user_id === MOCK_USER_ID && f.creator_id === id),
        );
      } else if (!mockFollowedAt(id)) {
        mockFollows.push({ user_id: MOCK_USER_ID, creator_id: id, followed_at: followedAt });
      }
      return;
    }

    const { error } =
      followedAt === null
        ? await supabase.from('user_creators').delete().eq('creator_id', id)
        : await supabase
            .from('user_creators')
            .upsert(
              { creator_id: id, followed_at: followedAt },
              { onConflict: 'user_id,creator_id', ignoreDuplicates: true },
            );
    if (error) throw error;
  },

  /**
   * Adds a podcast feed, channel or profile the admin pasted a link to, and follows it.
   * RLS refuses the directory insert for anyone else.
   */
  async addByLink(link: Pick<Creator, 'name' | 'initials' | 'platform' | 'handle'>): Promise<void> {
    const followedAt = new Date().toISOString();
    if (env.useMocks) {
      const id = `cr-added-${mockDirectory.length}`;
      mockDirectory.push({
        ...link,
        id,
        focus: null,
        about: null,
        stat: null,
        freshness: null,
        found_via: null,
        covers: [],
        suggested: false,
      });
      mockFollows.push({ user_id: MOCK_USER_ID, creator_id: id, followed_at: followedAt });
      return;
    }

    const { data, error } = await supabase.from('creators').insert(link).select('id').single();
    if (error) throw error;
    const { error: followError } = await supabase
      .from('user_creators')
      .insert({ creator_id: data.id, followed_at: followedAt });
    if (followError) throw followError;
  },
};
