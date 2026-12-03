import {
  type Crest,
  type FollowTarget,
  toCrest,
  useFollow,
  useFollowTargets,
  useUnfollow,
} from '@/features/following';
import { type Pagination, PER_PAGE, usePager } from './usePager';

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

/** One column of the Following list, Clubs or Competitions, paged five at a time on its own. */
export interface FollowingColumn {
  rows: FollowingRow[];
  /** Blank rows that fill the page to five, so both columns' pagers line up. */
  emptyRows: number;
  pagination: Pagination;
  setPage: (page: number) => void;
}

const byFollowedAt = (a: FollowTarget, b: FollowTarget) =>
  (a.followedAt ?? '').localeCompare(b.followedAt ?? '');

/**
 * Splits the catalog into the clubs and the leagues followed, each in follow order, and the first
 * few clubs and leagues that aren't.
 */
export const buildFollowing = (targets: FollowTarget[]) => {
  const followed = targets.filter((t) => t.followedAt !== null).sort(byFollowedAt);
  return {
    clubs: followed.filter((t) => t.kind === 'club'),
    competitions: followed.filter((t) => t.kind === 'league'),
    suggestions: targets.filter((t) => t.followedAt === null).slice(0, FOLLOW_SUGGESTIONS),
  };
};

const toRow = (target: FollowTarget): FollowingRow => ({
  id: target.id,
  name: target.name,
  detail: target.detail,
  crest: toCrest(target),
});

/**
 * The Following settings: followed clubs and competitions side by side, each column paged five at
 * a time on its own (one pager over both split a column across pages), unfollow, and suggestions.
 */
export const useFollowingSettings = () => {
  const { targets, status, retry } = useFollowTargets();
  const follow = useFollow();
  const unfollow = useUnfollow();
  const { clubs, competitions, suggestions } = buildFollowing(targets);
  const clubPager = usePager('clubs', clubs);
  const competitionPager = usePager('competitions', competitions);
  const toColumn = (pager: typeof clubPager): FollowingColumn => ({
    rows: pager.rows.map(toRow),
    emptyRows: PER_PAGE - pager.rows.length,
    pagination: pager.pagination,
    setPage: pager.setPage,
  });

  return {
    status,
    retry,
    /** Every club and competition followed, across both columns and all pages. */
    total: clubs.length + competitions.length,
    clubs: toColumn(clubPager),
    competitions: toColumn(competitionPager),
    suggestions: suggestions.map((t) => ({ id: t.id, name: t.name })),
    follow: (id: string) => follow.mutate(id),
    unfollow: (id: string) => unfollow.mutate(id),
  };
};

/** Everything the Following section needs, as returned by `useFollowingSettings`. */
export type FollowingSettingsState = ReturnType<typeof useFollowingSettings>;
