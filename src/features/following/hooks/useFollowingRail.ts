import { useFeedFiltersStore } from '@/store';
import type { RailItem } from '../types/following.types';
import { toCrest, useFollowTargets } from './useFollowTargets';

// Follows made after the app loaded are tagged NEW in the rail.
const SESSION_START = new Date().toISOString();

/** The Following rail: followed clubs and leagues in follow order, and which one filters the feed. */
export const useFollowingRail = () => {
  const { targets } = useFollowTargets();
  const selected = useFeedFiltersStore((state) => state.scope);
  const select = useFeedFiltersStore((state) => state.setScope);

  const items: RailItem[] = targets
    .filter((t) => t.followedAt !== null)
    .sort((a, b) => (a.followedAt ?? '').localeCompare(b.followedAt ?? ''))
    .map((t) => ({
      name: t.name,
      crest: toCrest(t),
      isNew: (t.followedAt ?? '') > SESSION_START,
    }));

  return { items, selected, select };
};
