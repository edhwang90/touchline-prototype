import type { Database } from '@/types/database.types';
import { toFollowTarget } from '../services/followingService';
import type { FollowTarget } from '../types/following.types';
import targetRows from './followTargets.json';
import followRows from './userFollows.json';

type Tables = Database['public']['Tables'];

/** The mock catalog, with the mock user's follows, as parsed `FollowTarget` objects. */
export const followTargetFixtures: FollowTarget[] = (
  targetRows as Tables['follow_targets']['Row'][]
).map((row) =>
  toFollowTarget(
    row,
    (followRows as Tables['user_follows']['Row'][]).find((f) => f.target_id === row.id)
      ?.followed_at ?? null,
  ),
);
