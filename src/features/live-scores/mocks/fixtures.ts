import { followTargetFixtures } from '@/features/following';
import type { Database } from '@/types/database.types';
import { buildFixtures } from '../hooks/useFixtures';
import { toMatch } from '../services/matchesService';
import type { FixturesData, Match } from '../types/liveScores.types';
import matchRows from './matches.json';

/** "Now" for fixtures: Saturday 28 November, while some matches are underway. */
export const FIXTURE_NOW = new Date('2026-11-28T17:30:00Z');

/** The mock matches as parsed `Match` objects, on their own dates. */
export const matchFixtures: Match[] = (
  matchRows as Database['public']['Tables']['matches']['Row'][]
).map(toMatch);

/** Fixtures as they look on the mocks, with everything the rail shows, on Everything, in UTC. */
export const fixturesFixture: FixturesData = buildFixtures(
  matchFixtures,
  followTargetFixtures,
  [],
  'everything',
  FIXTURE_NOW,
  'UTC',
);
