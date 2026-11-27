import { env } from '@/config/env';
import { isLocalUser, localUserTable } from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import creatorRows from '../mocks/creators.json';
import userCreatorRows from '../mocks/userCreators.json';
import { creatorSchema, localCreatorFollowSchema } from '../schemas/creator.schema';
import type { Creator } from '../types/settings.types';

type Tables = Database['public']['Tables'];

/** A `creators` directory row as Supabase returns it. */
export type CreatorRow = Tables['creators']['Row'];

/** A `user_creators` row: one user following one creator. */
export type UserCreatorRow = Tables['user_creators']['Row'];

// Copied so creators added on mocks last for the session without touching the JSON module.
const mockDirectory: CreatorRow[] = (creatorRows as CreatorRow[]).map((row) => ({ ...row }));
// A guest's follows in this browser, or the mock admin's in memory for the session.
const follows = localUserTable(
  'creators',
  localCreatorFollowSchema,
  userCreatorRows as UserCreatorRow[],
);

/** The directory alone, without anyone's follows. */
const getDirectory = async (): Promise<CreatorRow[]> => {
  if (env.useMocks) return mockDirectory;
  const { data, error } = await supabase.from('creators').select('*').order('name');
  if (error) throw error;
  return data;
};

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

/**
 * Reads the creators directory with the user's follows, and changes their follows. A guest's and
 * the mock admin's follows are local (see `localUserTable`). The admin's are in Supabase, where
 * RLS limits user_creators to their own rows.
 */
export const creatorsService = {
  /** Every creator: followed, suggested, or found by search. */
  async getCreators(): Promise<Creator[]> {
    if (isLocalUser()) {
      const directory = await getDirectory();
      const mine = follows.read() ?? [];
      return directory.map((row) =>
        toCreator(row, mine.find((f) => f.creator_id === row.id)?.followed_at ?? null),
      );
    }

    const { data, error } = await supabase
      .from('creators')
      .select('*, user_creators(followed_at)')
      .order('name');
    if (error) throw error;
    return data.map((row) => toCreator(row, row.user_creators[0]?.followed_at ?? null));
  },

  /** Follows a creator (`followedAt` set) or unfollows them (null). Following again keeps the first. */
  async setFollowedAt(id: string, followedAt: string | null): Promise<void> {
    if (isLocalUser()) {
      const mine = follows.read() ?? [];
      if (followedAt === null) {
        follows.write(mine.filter((f) => f.creator_id !== id));
      } else if (!mine.some((f) => f.creator_id === id)) {
        follows.write([...mine, { creator_id: id, followed_at: followedAt }]);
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
      follows.write([...(follows.read() ?? []), { creator_id: id, followed_at: followedAt }]);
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
