import { describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import type { Database } from '@/types/database.types';
import matchRows from '../mocks/matches.json';
import { matchesService, toMatch } from './matchesService';

type MatchRow = Database['public']['Tables']['matches']['Row'];

const pinnedBy = async (service: typeof matchesService) =>
  (await service.getMatches()).filter((m) => m.pinned).map((m) => m.id);
const pinned = () => pinnedBy(matchesService);

describe('toMatch', () => {
  it('codes a team by the start of its name when the provider gives no code', () => {
    const row = { ...(matchRows[0] as MatchRow), home_code: null };
    expect(toMatch(row, false).home).toMatchObject({ name: 'Real Madrid', code: 'REA' });
  });
});

describe('matchesService on mocks', () => {
  it('moves the mock matches so their Saturday 28 November is today', async () => {
    const matches = await matchesService.getMatches();
    const today = new Date().toISOString().slice(0, 10);
    expect(matches.find((m) => m.id === 'm-liv-che')?.kickoffAt).toBe(`${today}T16:30:00.000Z`);
  });

  it('pins and unpins for the user, and pinning twice is the same as once', async () => {
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che']);

    await matchesService.setPinned('m-int-juv', true);
    await matchesService.setPinned('m-int-juv', true);
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che', 'm-int-juv']);

    await matchesService.setPinned('m-int-juv', false);
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che']);
  });

  it('keeps a guest’s pins in this browser and leaves the mock admin’s alone', async () => {
    guestSession.start();
    expect(await pinned()).toEqual([]);

    await matchesService.setPinned('m-int-juv', true);
    await matchesService.setPinned('m-liv-che', true);
    await matchesService.setPinned('m-liv-che', false);
    expect(await pinned()).toEqual(['m-int-juv']);

    // A fresh copy of the service has nothing in memory, so it reads them from storage.
    vi.resetModules();
    const fresh = await import('./matchesService');
    expect(await pinnedBy(fresh.matchesService)).toEqual(['m-int-juv']);

    guestSession.stop();
    expect(await pinned()).toEqual(['m-rma-sev', 'm-liv-che']);
  });
});
