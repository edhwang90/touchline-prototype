import { act, renderHook, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { MOCK_GOAL_DELAY_MS } from '../services/matchesService';
import { useLiveMatches, usePinMatch } from './useLiveMatches';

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
    // TanStack Query tells React about the cache on a timer, so the match can lag the change.
    await waitFor(() =>
      expect(result.current.matches.find((m) => m.id === 'm-liv-che')).toMatchObject({
        minute: 61,
        home: { score: 2 },
        away: { score: 1 },
      }),
    );

    act(() => result.current.dismissScoreChange());
    expect(result.current.scoreChange).toBeNull();
  });
});

describe('usePinMatch', () => {
  it('pins and unpins a match and names it in a toast', async () => {
    vi.spyOn(toast, 'success');
    const wrapper = createQueryWrapper();
    const { result } = renderHook(() => ({ live: useLiveMatches(), pin: usePinMatch() }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.live.status).toBe('ready'));
    const pinned = () => result.current.live.matches.find((m) => m.id === 'm-int-juv')?.pinned;
    expect(pinned()).toBe(false);

    act(() => result.current.pin.mutate({ id: 'm-int-juv', pinned: true }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Pinned Inter v Juventus'));
    expect(pinned()).toBe(true);

    act(() => result.current.pin.mutate({ id: 'm-int-juv', pinned: false }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Unpinned Inter v Juventus'));
    await waitFor(() => expect(pinned()).toBe(false));
  });
});
