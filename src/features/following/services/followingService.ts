import { env } from '@/config/env';
import { MOCK_USER_ID } from '@/features/auth';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import targetRows from '../mocks/followTargets.json';
import followRows from '../mocks/userFollows.json';
import { followTargetSchema } from '../schemas/followTarget.schema';
import type { FollowTarget } from '../types/following.types';

type Tables = Database['public']['Tables'];
type FollowTargetRow = Tables['follow_targets']['Row'];
type FollowRow = Tables['user_follows']['Row'];

const mockTargets = targetRows as FollowTargetRow[];
// Copied so follows made on mocks last for the session without touching the JSON module.
let mockFollows: FollowRow[] = (followRows as FollowRow[]).map((row) => ({ ...row }));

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

const mockFollowedAt = (targetId: string): string | null =>
  mockFollows.find((f) => f.user_id === MOCK_USER_ID && f.target_id === targetId)?.followed_at ??
  null;

/**
 * Reads the catalog with the signed-in user's follows, and changes their follows, in Supabase or in
 * mocks when `VITE_USE_MOCKS=true`. RLS limits user_follows to the signed-in user's rows.
 */
export const followingService = {
  /** Returns every club and league in the catalog, followed or not. */
  async getTargets(): Promise<FollowTarget[]> {
    if (env.useMocks) return mockTargets.map((row) => toFollowTarget(row, mockFollowedAt(row.id)));

    const { data, error } = await supabase
      .from('follow_targets')
      .select('*, user_follows(followed_at)')
      .order('name');
    if (error) throw error;
    return data.map((row) => toFollowTarget(row, row.user_follows[0]?.followed_at ?? null));
  },

  /** Follows a club or league. Following it again keeps the first follow. */
  async follow(id: string): Promise<void> {
    if (env.useMocks) {
      if (!mockFollowedAt(id)) {
        mockFollows.push({
          user_id: MOCK_USER_ID,
          target_id: id,
          followed_at: new Date().toISOString(),
        });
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
    if (env.useMocks) {
      mockFollows = mockFollows.filter((f) => !(f.user_id === MOCK_USER_ID && f.target_id === id));
      return;
    }

    const { error } = await supabase.from('user_follows').delete().eq('target_id', id);
    if (error) throw error;
  },
};
