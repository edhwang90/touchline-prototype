import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import targetRows from '../mocks/followTargets.json';
import { followTargetSchema } from '../schemas/followTarget.schema';
import type { FollowTarget } from '../types/following.types';

type FollowTargetRow = Database['public']['Tables']['follow_targets']['Row'];

// Copied so follows made on mocks last for the session without touching the JSON module.
const mockRows = (targetRows as FollowTargetRow[]).map((row) => ({ ...row }));

/** Maps a `follow_targets` row (snake_case) to a parsed app `FollowTarget` (camelCase). */
export const toFollowTarget = (row: FollowTargetRow): FollowTarget => {
  return followTargetSchema.parse({
    id: row.id,
    name: row.name,
    code: row.code,
    kind: row.kind,
    detail: row.detail,
    crestTone: row.crest_tone,
    followedAt: row.followed_at,
  });
};

const setFollowedAt = async (id: string, followedAt: string | null): Promise<void> => {
  if (env.useMocks) {
    const row = mockRows.find((r) => r.id === id);
    if (!row) throw new Error(`No follow target ${id}`);
    row.followed_at = followedAt;
    return;
  }

  const { error } = await supabase
    .from('follow_targets')
    .update({ followed_at: followedAt })
    .eq('id', id);
  if (error) throw error;
};

/** Reads and changes follows in Supabase, or in mocks when `VITE_USE_MOCKS=true`. */
export const followingService = {
  /** Returns every club and league in the catalog, followed or not. */
  async getTargets(): Promise<FollowTarget[]> {
    if (env.useMocks) return mockRows.map(toFollowTarget);

    const { data, error } = await supabase.from('follow_targets').select('*').order('name');
    if (error) throw error;
    return data.map(toFollowTarget);
  },

  /** Follows a club or league. */
  async follow(id: string): Promise<void> {
    await setFollowedAt(id, new Date().toISOString());
  },

  /** Unfollows a club or league. */
  async unfollow(id: string): Promise<void> {
    await setFollowedAt(id, null);
  },
};
