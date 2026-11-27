import { env } from '@/config/env';
import { isLocalUser, localUserTable } from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import targetRows from '../mocks/followTargets.json';
import followRows from '../mocks/userFollows.json';
import { followTargetSchema, localFollowSchema } from '../schemas/followTarget.schema';
import type { FollowTarget } from '../types/following.types';

type Tables = Database['public']['Tables'];
type FollowTargetRow = Tables['follow_targets']['Row'];

const mockTargets = targetRows as FollowTargetRow[];
// A guest's follows in this browser, or the mock admin's in memory for the session.
const follows = localUserTable(
  'follows',
  localFollowSchema,
  followRows as Tables['user_follows']['Row'][],
);

/** Maps a catalog row (snake_case) and when the user followed it to a parsed app `FollowTarget`. */
export const toFollowTarget = (row: FollowTargetRow, followedAt: string | null): FollowTarget => {
  return followTargetSchema.parse({
    id: row.id,
    name: row.name,
    code: row.code,
    kind: row.kind,
    detail: row.detail,
    crestTone: row.crest_tone,
    followedAt,
  });
};

/** The catalog alone, without anyone's follows. */
const getCatalog = async (): Promise<FollowTargetRow[]> => {
  if (env.useMocks) return mockTargets;
  const { data, error } = await supabase.from('follow_targets').select('*').order('name');
  if (error) throw error;
  return data;
};

/**
 * Reads the catalog with the user's follows, and changes their follows. A guest's and the mock
 * admin's follows are local (see `localUserTable`). The admin's are in Supabase, where RLS limits
 * user_follows to the signed-in user's rows.
 */
export const followingService = {
  /** Returns every club and league in the catalog, followed or not. */
  async getTargets(): Promise<FollowTarget[]> {
    if (isLocalUser()) {
      const catalog = await getCatalog();
      const mine = follows.read() ?? [];
      return catalog.map((row) =>
        toFollowTarget(row, mine.find((f) => f.target_id === row.id)?.followed_at ?? null),
      );
    }

    const { data, error } = await supabase
      .from('follow_targets')
      .select('*, user_follows(followed_at)')
      .order('name');
    if (error) throw error;
    return data.map((row) => toFollowTarget(row, row.user_follows[0]?.followed_at ?? null));
  },

  /** Follows a club or league. Following it again keeps the first follow. */
  async follow(id: string): Promise<void> {
    if (isLocalUser()) {
      const mine = follows.read() ?? [];
      if (!mine.some((f) => f.target_id === id)) {
        follows.write([...mine, { target_id: id, followed_at: new Date().toISOString() }]);
      }
      return;
    }

    const { error } = await supabase
      .from('user_follows')
      .upsert({ target_id: id }, { onConflict: 'user_id,target_id', ignoreDuplicates: true });
    if (error) throw error;
  },

  /** Unfollows a club or league. */
  async unfollow(id: string): Promise<void> {
    if (isLocalUser()) {
      follows.write((follows.read() ?? []).filter((f) => f.target_id !== id));
      return;
    }

    const { error } = await supabase.from('user_follows').delete().eq('target_id', id);
    if (error) throw error;
  },
};
