import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { matchesService } from '../services/matchesService';
import type { Match } from '../types/liveScores.types';
import { useLiveMatches } from './useLiveMatches';

describe('useLiveMatches', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('puts each match Realtime pushes into the cache', async () => {
    let push: (match: Match) => void = () => {};
    vi.spyOn(matchesService, 'subscribe').mockImplementation((onChange) => {
      push = onChange;
      return () => {};
    });
    const { result } = renderHook(useLiveMatches, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    const count = result.current.matches.length;
    const match = result.current.matches.find((m) => m.id === 'm-liv-che');
    if (!match) throw new Error('No mock match m-liv-che');

    // Full time: the match is updated in place.
    act(() =>
      push({
        ...match,
        status: 'finished',
        home: { ...match.home, score: 2 },
        away: { ...match.away, score: 1 },
      }),
    );
    // TanStack Query tells React on a timer, so the change shows up a tick later.
    await waitFor(() =>
      expect(result.current.matches.find((m) => m.id === 'm-liv-che')).toMatchObject({
        status: 'finished',
        home: { score: 2 },
      }),
    );

    // A new fixture is added.
    act(() => push({ ...match, id: 'm-new' }));
    await waitFor(() => expect(result.current.matches).toHaveLength(count + 1));
  });
});
