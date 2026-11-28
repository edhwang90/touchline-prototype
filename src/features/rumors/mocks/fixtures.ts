import { newsSourceFixtures } from '@/features/settings';
import {
  type ThreadWithReportsRow,
  toRumorThread,
  withUserRatings,
} from '../services/rumorsService';
import type { RumorThread } from '../types/rumors.types';
import threadRows from './rumorThreads.json';

/** The design's "now": Sat 28 Nov 2026, late afternoon. Use with the fixtures for stable dates. */
export const FIXTURE_NOW = new Date('2026-11-28T17:21:00Z');

/** The mock threads, rated the mock user's way, at their design dates, for tests and Storybook. */
export const rumorThreadFixtures: RumorThread[] = (threadRows as ThreadWithReportsRow[]).map(
  (row) => toRumorThread(withUserRatings(row, newsSourceFixtures)),
);

/** Returns a mock thread by id, e.g. "rt-winger". */
export const threadFixture = (id: string): RumorThread => {
  const thread = rumorThreadFixtures.find((t) => t.id === id);
  if (!thread) throw new Error(`No mock rumor thread ${id}`);
  return thread;
};
