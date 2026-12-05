import type { z } from 'zod';
import type { Crest } from '@/features/following';
import type { LiveTab } from '@/store';
import type { localPinSchema, matchSchema } from '../schemas/match.schema';

/** A match: scheduled, live, at half time, or finished. */
export type Match = z.infer<typeof matchSchema>;

/** A pinned match, kept in this browser. */
export type LocalPin = z.infer<typeof localPinSchema>;

/** One team in a match. */
export type MatchSide = Match['home'];

/** A team as the live panel draws it. */
export interface PanelSide extends MatchSide {
  /** The user follows this club: its name is bold. */
  followed: boolean;
  crest: Crest;
}

/** A match as the live panel draws it. */
export interface PanelMatch extends Omit<Match, 'home' | 'away'> {
  home: PanelSide;
  away: PanelSide;
  /** "67′" while live, "HT" at half time. */
  clock: string;
  /** A followed club plays in it. */
  involvesFollowed: boolean;
}

/** Live matches in one competition. */
export interface MatchGroup {
  competition: string;
  crest: Crest;
  /** The user follows this league. */
  followed: boolean;
  /** Catalog id to follow this league, or null when it can't be followed from here. */
  followId: string | null;
  matches: PanelMatch[];
}

/** A finished match with the result for the followed club. */
export interface ResultMatch extends PanelMatch {
  /** W, D or L for the followed club, or null when it isn't clear whose result it is. */
  outcome: 'W' | 'D' | 'L' | null;
}

/** A score change pushed by Realtime. */
export interface ScoreChange {
  matchId: string;
  /** Scores just before the change. */
  before: { home: number; away: number };
  /** When the app received it (ISO). */
  receivedAt: string;
}

/** The latest score change, as the live panel shows it. */
export interface PanelUpdate {
  match: PanelMatch;
  /** The side that scored, or null when a goal was taken off. */
  scorer: 'home' | 'away' | null;
  /** e.g. "Liverpool take the lead". */
  summary: string;
  /**
   * For each tab, whether it shows the GOAL alert: a goal in a pinned match or a followed club's
   * match that the tab lists. Otherwise the change is only announced.
   */
  alert: Record<LiveTab, boolean>;
  receivedAt: string;
}

/** Everything the live panel lists. */
export interface LivePanelData {
  /** Pinned live matches, shown as cards on top of each tab that lists them. */
  pinned: Record<LiveTab, PanelMatch[]>;
  /** Unpinned live matches of followed clubs, by competition. */
  followingGroups: MatchGroup[];
  /** Live matches on the Followed Clubs tab, pinned ones included. */
  followingCount: number;
  /**
   * Unpinned live matches of followed clubs and followed leagues, by competition, followed leagues
   * first.
   */
  allGroups: MatchGroup[];
  /** Fixtures to come, soonest first, for each tab: see `buildLivePanel`. */
  nextUp: Record<LiveTab, PanelMatch[]>;
  /** Finished matches, latest first, for each tab. */
  results: Record<LiveTab, ResultMatch[]>;
  /** The latest score change, until dismissed. */
  update: PanelUpdate | null;
}
