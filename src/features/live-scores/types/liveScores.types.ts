import type { z } from 'zod';
import type { FixturesScope } from '@/store';
import type { matchSchema } from '../schemas/match.schema';

/** A match: scheduled, underway (live or at half time), or finished. */
export type Match = z.infer<typeof matchSchema>;

/** One team in a match. */
export type MatchSide = Match['home'];

/** A team in a fixture or result. */
export interface FixtureSide {
  name: string;
  /** The user follows this club: its name is bold. */
  followed: boolean;
}

/** A match still to be played, as Fixtures lists it. */
export interface UpcomingFixture extends Pick<
  Match,
  'id' | 'competition' | 'round' | 'venue' | 'kickoffAt'
> {
  home: FixtureSide;
  away: FixtureSide;
  /** "Currently underway", "Today", "Tomorrow" or "in 3 days". */
  when: string;
}

/** One team's side of a result. */
export interface ResultSide extends FixtureSide {
  score: number;
  outcome: 'W' | 'D' | 'L';
}

/** A finished match, as Fixtures lists it. */
export interface FixtureResult extends Pick<Match, 'id' | 'competition' | 'round' | 'kickoffAt'> {
  home: ResultSide;
  away: ResultSide;
}

/** Everything the Fixtures panel lists. */
export interface FixturesData {
  /** A followed league is in play, so Following and Everything can be picked. */
  canPickScope: boolean;
  /** The scope listed. Following when no followed league is in play. */
  scope: FixturesScope;
  /** How many matches, upcoming and played, each scope lists. */
  counts: Record<FixturesScope, number>;
  /** Says what's listed, e.g. "Only matches with a club you follow." Null when nothing followed is in play. */
  caption: string | null;
  /** Soonest first. */
  upcoming: UpcomingFixture[];
  /** Latest first. */
  results: FixtureResult[];
}
