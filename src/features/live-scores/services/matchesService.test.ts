import { describe, expect, it } from 'vitest';
import { matchesService } from './matchesService';

describe('matchesService on mocks', () => {
  it('moves the mock matches so their Saturday 28 November is today', async () => {
    const matches = await matchesService.getMatches();
    const today = new Date().toISOString().slice(0, 10);
    expect(matches.find((m) => m.id === 'm-liv-che')?.kickoffAt).toBe(`${today}T16:30:00.000Z`);
  });

  it('gives no score to a match that isn’t finished', async () => {
    const matches = await matchesService.getMatches();
    expect(matches.find((m) => m.id === 'm-liv-che')?.home.score).toBeNull();
    expect(matches.find((m) => m.id === 'm-bre-liv')?.away.score).toBe(2);
  });
});
