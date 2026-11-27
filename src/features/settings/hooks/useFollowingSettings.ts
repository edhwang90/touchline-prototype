import {
  type Crest,
  type FollowTarget,
  toCrest,
  useFollow,
  useFollowTargets,
  useUnfollow,
} from '@/features/following';
import { usePager } from './usePager';

/** Suggested clubs and leagues shown under the list. */
export const FOLLOW_SUGGESTIONS = 4;

/** A followed club or league, as the Following list shows it. */
export interface FollowingRow {
  id: string;
  name: string;
  /** A club's league or a league's country. */
  detail: string;
  crest: Crest;
}

const byFollowedAt = (a: FollowTarget, b: FollowTarget) =>
  (a.followedAt ?? '').localeCompare(b.followedAt ?? '');

/**
 * Splits the catalog into what's followed, clubs first and each in follow order, and the first
 * few clubs and leagues that aren't.
 */
export const buildFollowing = (targets: FollowTarget[]) => {
  const followed = targets.filter((t) => t.followedAt !== null).sort(byFollowedAt);
  return {
    followed: [
      ...followed.filter((t) => t.kind === 'club'),
      ...followed.filter((t) => t.kind === 'league'),
    ],
    suggestions: targets.filter((t) => t.followedAt === null).slice(0, FOLLOW_SUGGESTIONS),
  };
};

const toRow = (target: FollowTarget): FollowingRow => ({
  id: target.id,
  name: target.name,
  detail: target.detail,
  crest: toCrest(target),
});

/** The Following settings: followed clubs and leagues five at a time, unfollow, and suggestions. */
export const useFollowingSettings = () => {
  const { targets, status, retry } = useFollowTargets();
  const follow = useFollow();
  const unfollow = useUnfollow();
  const { followed, suggestions } = buildFollowing(targets);
  const pager = usePager('following', followed);

  return {
    status,
    retry,
    pagination: pager.pagination,
    setPage: pager.setPage,
    clubs: pager.rows.filter((t) => t.kind === 'club').map(toRow),
    competitions: pager.rows.filter((t) => t.kind === 'league').map(toRow),
    suggestions: suggestions.map((t) => ({ id: t.id, name: t.name })),
    follow: (id: string) => follow.mutate(id),
    unfollow: (id: string) => unfollow.mutate(id),
  };
};

/** Everything the Following section needs, as returned by `useFollowingSettings`. */
export type FollowingSettingsState = ReturnType<typeof useFollowingSettings>;
