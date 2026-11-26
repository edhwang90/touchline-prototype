import { type ThreadRow, toRumourThread } from '../services/rumoursService';
import type { RumourThread } from '../types/rumours.types';
import threadRows from './rumourThreads.json';

/** The design's "now": Sat 28 Nov 2026, late afternoon. Use with the fixtures for stable dates. */
export const FIXTURE_NOW = new Date('2026-11-28T17:21:00Z');

/** The mock threads as parsed app `RumourThread` objects, at their design dates, for tests and Storybook. */
export const rumourThreadFixtures: RumourThread[] = (threadRows as ThreadRow[]).map(toRumourThread);

/** Returns a mock thread by id, e.g. "rt-winger". */
export const threadFixture = (id: string): RumourThread => {
  const thread = rumourThreadFixtures.find((t) => t.id === id);
  if (!thread) throw new Error(`No mock rumour thread ${id}`);
  return thread;
};
