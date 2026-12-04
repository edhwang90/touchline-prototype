// Matches for Home's Fixtures panel: upcoming matches and results, without live scores.
// Changes arrive through Realtime and go straight into the query cache.
export { FixturesPanel } from './components/FixturesPanel';
export type { FixturesPanelProps } from './components/FixturesPanel';
export { buildFixtures, FIXTURES_SHOWN, useFixtures } from './hooks/useFixtures';
export type { FixturesList, FixturesState } from './hooks/useFixtures';
export { matchesKeys, useLiveMatches } from './hooks/useLiveMatches';
export type {
  FixtureResult,
  FixtureSide,
  FixturesData,
  Match,
  ResultSide,
  UpcomingFixture,
} from './types/liveScores.types';
