import { useState } from 'react';
import { useFollowTargets, type FollowTarget } from '@/features/following';
import { useFeedFiltersStore, useUiStore, type FixturesScope } from '@/store';
import { calendarDaysFrom } from '@/utils';
import type {
  FixtureResult,
  FixturesData,
  Match,
  MatchSide,
  ResultSide,
  UpcomingFixture,
} from '../types/liveScores.types';
import { useLiveMatches } from './useLiveMatches';

/** Matches each Fixtures list shows before Show more. */
export const FIXTURES_SHOWN = 5;

const byKickoff = (a: Match, b: Match) => a.kickoffAt.localeCompare(b.kickoffAt);

const outcome = (us: number, them: number): ResultSide['outcome'] =>
  us > them ? 'W' : us < them ? 'L' : 'D';

const names = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/**
 * Picks and sorts what the Fixtures panel lists. Pure, so it's tested without React.
 * Each followed club or league the Following rail shows is in play: a league brings all its
 * matches, a club its next match and last result. Matches underway are upcoming, without scores.
 * Following keeps the matches with any followed club, Everything keeps them all.
 */
export const buildFixtures = (
  matches: Match[],
  targets: FollowTarget[],
  hidden: readonly string[],
  chosen: FixturesScope,
  now: Date,
  timeZone?: string,
): FixturesData => {
  const followed = targets.filter((t) => t.followedAt !== null);
  const clubs = new Set(followed.filter((t) => t.kind === 'club').map((t) => t.name));
  const showing = followed.filter((t) => !hidden.includes(t.name));

  const involves = (m: Match, t: FollowTarget) =>
    t.kind === 'club' ? m.home.name === t.name || m.away.name === t.name : m.competition === t.name;
  // `list` is in the order a club's match is picked from: soonest coming, or latest played.
  const pick = (list: Match[]) => [
    ...new Set(
      showing.flatMap((t) =>
        t.kind === 'club'
          ? (list.find((m) => involves(m, t)) ?? [])
          : list.filter((m) => involves(m, t)),
      ),
    ),
  ];
  const coming = pick(matches.filter((m) => m.status !== 'finished').sort(byKickoff)).sort(
    byKickoff,
  );
  const played = pick(
    matches.filter((m) => m.status === 'finished').sort((a, b) => byKickoff(b, a)),
  ).sort((a, b) => byKickoff(b, a));

  const hasClub = (m: Match) => clubs.has(m.home.name) || clubs.has(m.away.name);
  const canPickScope = showing.some((t) => t.kind === 'league');
  const scope = canPickScope ? chosen : 'following';
  const inScope = (list: Match[]) => (scope === 'everything' ? list : list.filter(hasClub));

  const side = ({ name }: MatchSide) => ({ name, followed: clubs.has(name) });
  const when = (m: Match) => {
    // Past kick-off and not finished is underway, even before the match's status says so.
    if (m.status !== 'scheduled' || Date.parse(m.kickoffAt) <= now.getTime()) {
      return 'Currently underway';
    }
    const days = calendarDaysFrom(m.kickoffAt, now, timeZone);
    return days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `in ${days} days`;
  };
  const result = (us: MatchSide, them: MatchSide): ResultSide => ({
    ...side(us),
    score: us.score ?? 0,
    outcome: outcome(us.score ?? 0, them.score ?? 0),
  });

  return {
    canPickScope,
    scope,
    counts: {
      following: coming.filter(hasClub).length + played.filter(hasClub).length,
      everything: coming.length + played.length,
    },
    caption:
      showing.length === 0
        ? null
        : scope === 'following'
          ? canPickScope
            ? 'Only matches with a club you follow.'
            : `Last result and next match for ${names.format(showing.map((t) => t.name))}.`
          : showing.length === 1
            ? `Every ${showing[0]?.name} match.`
            : 'Every match in the leagues you follow, plus the last and next match for your clubs.',
    upcoming: inScope(coming).map((m): UpcomingFixture => ({
      id: m.id,
      competition: m.competition,
      round: m.round,
      venue: m.venue,
      kickoffAt: m.kickoffAt,
      home: side(m.home),
      away: side(m.away),
      when: when(m),
    })),
    results: inScope(played).map((m): FixtureResult => ({
      id: m.id,
      competition: m.competition,
      round: m.round,
      kickoffAt: m.kickoffAt,
      home: result(m.home, m.away),
      away: result(m.away, m.home),
    })),
  };
};

/** The two Fixtures lists, for Show more. */
export type FixturesList = 'upcoming' | 'results';

/**
 * Everything the Fixtures panel needs: its matches for what the Following rail shows, the scope,
 * and which lists Show more has opened. Changing the scope or the rail closes them again.
 */
export const useFixtures = () => {
  const live = useLiveMatches();
  const { targets } = useFollowTargets();
  const hidden = useFeedFiltersStore((state) => state.hidden);
  const chosen = useUiStore((state) => state.fixturesScope);
  const setScope = useUiStore((state) => state.setFixturesScope);
  const timeZone = useUiStore((state) => state.timeZone) ?? undefined;
  const now = new Date();
  const data = buildFixtures(live.matches, targets, hidden, chosen, now, timeZone);

  const key = [data.scope, ...hidden].join('\n');
  const [open, setOpen] = useState({ key, upcoming: false, results: false });
  // Adjusts state while rendering, as React suggests for state that resets when its inputs change.
  if (open.key !== key) setOpen({ key, upcoming: false, results: false });

  return {
    status: live.status,
    retry: live.retry,
    today: now.toISOString(),
    timeZone,
    data,
    setScope,
    expanded: { upcoming: open.upcoming, results: open.results },
    toggleExpanded: (list: FixturesList) => setOpen({ ...open, [list]: !open[list] }),
  };
};

/** What `useFixtures` returns. */
export type FixturesState = ReturnType<typeof useFixtures>;
