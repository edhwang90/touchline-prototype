import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { MOCK_GOAL_DELAY_MS } from '../services/matchesService';
import { useLiveMatches } from './useLiveMatches';

describe('useLiveMatches', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('puts a pushed goal into the cache and reports the score change until dismissed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { result } = renderHook(useLiveMatches, { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.scoreChange).toBeNull();

    // On mocks, the service pushes Liverpool's 61st-minute goal after a delay.
    act(() => vi.advanceTimersByTime(MOCK_GOAL_DELAY_MS));
    await waitFor(() => expect(result.current.scoreChange).not.toBeNull());
    expect(result.current.scoreChange).toMatchObject({
      matchId: 'm-liv-che',
      before: { home: 1, away: 1 },
    });
    const match = result.current.matches.find((m) => m.id === 'm-liv-che');
    expect(match).toMatchObject({ minute: 61, home: { score: 2 }, away: { score: 1 } });

    act(() => result.current.dismissScoreChange());
    expect(result.current.scoreChange).toBeNull();
  });
});
