import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { useFollow } from '@/features/following';
import { newsSourcesService } from '@/features/settings';
import { useFeedFiltersStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { useFeed } from './useFeed';

const loadRumours = async () => {
  useFeedFiltersStore.setState({ type: 'rumour' });
  const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));
  return result.current.stories.map((s) => `${s.source.name} ${s.source.rating}`);
};

describe('useFeed', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all', scope: null });
  });

  it('hides stories from a source the user turned off, and rates the rest their way', async () => {
    const sources = await newsSourcesService.getSources();
    const blog = sources.find((s) => s.id === 'ns-blog');
    const paper = sources.find((s) => s.id === 'ns-paper');
    if (!blog || !paper) throw new Error('Missing mock sources');
    expect((await loadRumours()).toSorted()).toEqual([
      'National paper 4',
      'National paper 4',
      'National paper 4',
      'Transfer blog 2',
      'Transfer blog 2',
      'Transfer blog 2',
    ]);

    await newsSourcesService.update('ns-blog', { ...blog, enabled: false });
    await newsSourcesService.update('ns-paper', { ...paper, rating: 1 });
    expect(await loadRumours()).toEqual([
      'National paper 1',
      'National paper 1',
      'National paper 1',
    ]);

    // Removed from the list is hidden too.
    await newsSourcesService.update('ns-paper', { ...paper, addedAt: null });
    expect(await loadRumours()).toEqual([]);

    await newsSourcesService.update('ns-blog', blog);
    await newsSourcesService.update('ns-paper', paper);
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

  it('shows only what the user follows under Everything', async () => {
    guestSession.start(); // A new guest follows nothing.
    const { result } = renderHook(() => ({ feed: useFeed(), follow: useFollow() }), {
      wrapper: createQueryWrapper(),
    });
    await waitFor(() => expect(result.current.feed.status).toBe('ready'));
    expect(result.current.feed.total).toBe(0);

    act(() => result.current.follow.mutate('ft-liverpool'));
    await waitFor(() => expect(result.current.feed.total).toBeGreaterThan(0));
    expect(result.current.feed.stories.every((s) => s.club === 'Liverpool')).toBe(true);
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
