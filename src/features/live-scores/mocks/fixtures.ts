import { followTargetFixtures } from '@/features/following';
import type { Database } from '@/types/database.types';
import { buildLivePanel } from '../hooks/useLivePanel';
import { toMatch } from '../services/matchesService';
import type { LivePanelData, Match, PanelMatch } from '../types/liveScores.types';
import matchRows from './matches.json';

type MatchRow = Database['public']['Tables']['matches']['Row'];

/** "Now" for fixtures: Saturday 28 November, during the live matches. */
export const FIXTURE_NOW = new Date('2026-11-28T17:30:00Z');

/** The mock matches as parsed `Match` objects. */
export const matchFixtures: Match[] = (matchRows as MatchRow[]).map(toMatch);

/** The live panel as it looks on the mocks. */
export const livePanelFixture: LivePanelData = buildLivePanel(
  matchFixtures,
  followTargetFixtures,
  FIXTURE_NOW,
);

/** The live panel just after the design's goal: Liverpool 2–1 Chelsea in the 61st minute. */
export const goalPanelFixture: LivePanelData = buildLivePanel(
  matchFixtures.map((m) =>
    m.id === 'm-liv-che'
      ? {
          ...m,
          minute: 61,
          home: { ...m.home, score: 2 },
          goalMinutes: [23, 55, 61],
          lastEvent: '61′ Goal · Liverpool',
        }
      : m,
  ),
  followTargetFixtures,
  FIXTURE_NOW,
  { matchId: 'm-liv-che', before: { home: 1, away: 1 }, receivedAt: FIXTURE_NOW.toISOString() },
);

/** Returns a panel match by id, e.g. "m-liv-che". */
export const panelMatch = (id: string): PanelMatch => {
  const all = [
    ...livePanelFixture.pinned,
    ...livePanelFixture.allGroups.flatMap((g) => g.matches),
    ...livePanelFixture.nextUp,
    ...livePanelFixture.results,
  ];
  const match = all.find((m) => m.id === id);
  if (!match) throw new Error(`No panel match ${id}`);
  return match;
};
