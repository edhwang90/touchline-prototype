import type { Database } from '@/types/database.types';
import { toFollowTarget } from '../services/followingService';
import type { FollowTarget } from '../types/following.types';
import targetRows from './followTargets.json';

type FollowTargetRow = Database['public']['Tables']['follow_targets']['Row'];

/** The mock catalog as parsed `FollowTarget` objects, for tests and Storybook. */
export const followTargetFixtures: FollowTarget[] = (targetRows as FollowTargetRow[]).map(
  toFollowTarget,
);
