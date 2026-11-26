import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { useFeed } from './useFeed';

describe('useFeed', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all', scope: null });
  });

  it('only returns stories about the club or league picked in the rail', async () => {
    useFeedFiltersStore.setState({ scope: 'Champions League' });
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.stories.length).toBeGreaterThan(0);
    expect(
      result.current.stories.every(
        (s) => s.club === 'Champions League' || s.competition === 'Champions League',
      ),
    ).toBe(true);
  });

  it('loads the first page of stories', async () => {
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.stories).toHaveLength(10);
    expect(result.current.total).toBe(21);
    expect(result.current.hasMore).toBe(true);
  });

  it('loads 8 more at a time until everything is shown', async () => {
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.nextCount).toBe(8);

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.stories).toHaveLength(18));
    expect(result.current.nextCount).toBe(3);
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.stories).toHaveLength(21));
    expect(result.current.hasMore).toBe(false);
  });

  it('only returns stories of the selected type', async () => {
    useFeedFiltersStore.setState({ type: 'rumour' });
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.total).toBe(6);
    expect(result.current.stories.every((story) => story.type === 'rumour')).toBe(true);
  });
});
