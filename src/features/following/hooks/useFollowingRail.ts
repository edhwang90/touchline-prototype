import { useFeedFiltersStore } from '@/store';
import type { RailItem } from '../types/following.types';
import { toCrest, useFollowTargets } from './useFollowTargets';

// Follows made after the app loaded are tagged NEW in the rail.
const SESSION_START = new Date().toISOString();

/**
 * The Following rail: followed clubs and leagues in follow order, each shown in the Home feed or
 * hidden from it. Everything shows them all, or hides them all when they all show.
 */
export const useFollowingRail = () => {
  const { targets } = useFollowTargets();
  const hidden = useFeedFiltersStore((state) => state.hidden);
  const toggle = useFeedFiltersStore((state) => state.toggleHidden);
  const setHidden = useFeedFiltersStore((state) => state.setHidden);

  const items: RailItem[] = targets
    .filter((t) => t.followedAt !== null)
    .sort((a, b) => (a.followedAt ?? '').localeCompare(b.followedAt ?? ''))
    .map((t) => ({
      name: t.name,
      crest: toCrest(t),
      isNew: (t.followedAt ?? '') > SESSION_START,
      showing: !hidden.includes(t.name),
    }));
  const allShowing = items.every((item) => item.showing);

  return {
    items,
    allShowing,
    toggle,
    toggleAll: () => setHidden(allShowing ? items.map((item) => item.name) : []),
    /** Shows only this club or league, and hides the rest. */
    solo: (name: string) =>
      setHidden(items.filter((item) => item.name !== name).map((item) => item.name)),
  };
};
