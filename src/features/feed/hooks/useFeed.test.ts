import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { followTargetFixtures, useFollow } from '@/features/following';
import { creatorsService, customFeedsService, newsSourcesService } from '@/features/settings';
import { useFeedFiltersStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import type { Story } from '../types/feed.types';
import { mergeStories, selectableDays, toDayRange, useFeed } from './useFeed';

const story = (id: string, publishedAt: string, url = `https://${id}.example/`): Story => ({
  id,
  publishedAt,
  type: 'news',
  headline: id,
  url,
  club: 'Liverpool',
  competition: 'Premier League',
  source: { name: 'Source', rating: 3 },
});

describe('mergeStories', () => {
  const server = [
    story('s1', '2026-11-28T12:00:00+00:00'),
    story('s2', '2026-11-28T09:00:00+00:00'),
    story('s3', '2026-11-27T18:00:00+00:00'),
  ];

  it('mixes the user’s own stories in by date, newest first, the server’s first on a tie', () => {
    const own = [
      story('o-tie', '2026-11-28T09:00:00.000Z'),
      story('o-new', '2026-11-28T13:30:00.000Z'),
      story('o-mid', '2026-11-28T10:00:00Z'),
    ];
    const { stories, ownTotal } = mergeStories(server, own, false);
    expect(stories.map((s) => s.id)).toEqual(['o-new', 's1', 'o-mid', 's2', 'o-tie', 's3']);
    expect(ownTotal).toBe(3);
  });

  it('drops an own story the server or another own feed already has', () => {
    const own = [
      story('o-copy-of-s2', '2026-11-28T09:30:00Z', server[1]!.url!),
      story('o-first', '2026-11-28T11:00:00Z', 'https://shared.example/'),
      story('o-second', '2026-11-28T11:00:00Z', 'https://shared.example/'),
    ];
    const { stories, ownTotal } = mergeStories(server, own, false);
    expect(stories.map((s) => s.id)).toEqual(['s1', 'o-first', 's2', 's3']);
    expect(ownTotal).toBe(1);
  });

  it('holds back own stories older than the oldest loaded server story until the last page', () => {
    const own = [story('o-new', '2026-11-28T10:00:00Z'), story('o-old', '2026-11-20T10:00:00Z')];
    const more = mergeStories(server, own, true);
    expect(more.stories.map((s) => s.id)).toEqual(['s1', 'o-new', 's2', 's3']);
    // Still counted, so the total and Load more include it.
    expect(more.ownTotal).toBe(2);

    const last = mergeStories(server, own, false);
    expect(last.stories.map((s) => s.id)).toEqual(['s1', 'o-new', 's2', 's3', 'o-old']);
  });

  it('sorts oldest first, holding back own stories newer than the newest loaded', () => {
    const oldestFirst = server.toReversed();
    const own = [story('o-mid', '2026-11-28T10:00:00Z'), story('o-new', '2026-11-29T10:00:00Z')];
    const more = mergeStories(oldestFirst, own, true, 'oldest');
    expect(more.stories.map((s) => s.id)).toEqual(['s3', 's2', 'o-mid', 's1']);
    expect(more.ownTotal).toBe(2);

    const last = mergeStories(oldestFirst, own, false, 'oldest');
    expect(last.stories.map((s) => s.id)).toEqual(['s3', 's2', 'o-mid', 's1', 'o-new']);
  });

  it('shows only own stories when the server has none', () => {
    const own = [story('o-1', '2026-11-28T10:00:00Z')];
    expect(mergeStories([], own, false).stories).toEqual(own);
  });
});

describe('selectableDays', () => {
  it('runs from 14 days back, when stories are pruned, to today', () => {
    expect(selectableDays(new Date(2026, 11, 4, 15, 30))).toEqual({
      earliest: '2026-11-20',
      latest: '2026-12-04',
    });
  });
});

describe('toDayRange', () => {
  it('runs from midnight on the first day to midnight after the last, on the device’s clock', () => {
    expect(toDayRange('2026-11-28', '2026-11-30')).toEqual({
      since: new Date(2026, 10, 28).toISOString(),
      before: new Date(2026, 11, 1).toISOString(),
    });
  });

  it('leaves an empty end open', () => {
    expect(toDayRange('', '')).toEqual({ since: null, before: null });
    expect(toDayRange('2026-11-28', '')).toEqual({
      since: new Date(2026, 10, 28).toISOString(),
      before: null,
    });
  });
});

const loadRumors = async () => {
  useFeedFiltersStore.setState({ type: 'rumor' });
  const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
  await waitFor(() => expect(result.current.status).toBe('ready'));
  return result.current.stories.map((s) => `${s.source.name} ${s.source.rating}`).toSorted();
};

describe('useFeed', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all', hidden: [] });
  });

  it('hides stories from a source the user turned off, and rates the rest their way', async () => {
    const sources = await newsSourcesService.getSources();
    const blog = sources.find((s) => s.id === 'ns-blog');
    const paper = sources.find((s) => s.id === 'ns-paper');
    if (!blog || !paper) throw new Error('Missing mock sources');
    // The mock admin follows Kop End Weekly, a creator, whose feed has a rumor too.
    expect(await loadRumors()).toEqual([
      'Kop End Weekly 4',
      'National paper 4',
      'National paper 4',
      'National paper 4',
      'Transfer blog 2',
      'Transfer blog 2',
      'Transfer blog 2',
    ]);

    await newsSourcesService.update('ns-blog', { ...blog, enabled: false });
    await newsSourcesService.update('ns-paper', { ...paper, rating: 1 });
    expect(await loadRumors()).toEqual([
      'Kop End Weekly 4',
      'National paper 1',
      'National paper 1',
      'National paper 1',
    ]);

    // Removed from the list is hidden too.
    await newsSourcesService.update('ns-paper', { ...paper, addedAt: null });
    expect(await loadRumors()).toEqual(['Kop End Weekly 4']);

    await newsSourcesService.update('ns-blog', blog);
    await newsSourcesService.update('ns-paper', paper);
  });

  it('shows only the clubs and leagues the rail shows, and nothing once it hides them all', async () => {
    const followed = followTargetFixtures.filter((t) => t.followedAt !== null).map((t) => t.name);
    useFeedFiltersStore.setState({
      hidden: followed.filter((name) => name !== 'Champions League'),
    });
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.scope).toBe('Champions League');
    expect(result.current.stories.length).toBeGreaterThan(0);
    expect(
      result.current.stories.every(
        (s) => s.club === 'Champions League' || s.competition === 'Champions League',
      ),
    ).toBe(true);

    act(() => useFeedFiltersStore.getState().toggleHidden('Champions League'));
    await waitFor(() => expect(result.current.allHidden).toBe(true));
    expect(result.current.scope).toBeNull();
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
    // 10 of the server's 21, and the 3 newer ones of Kop End Weekly, a creator the admin follows.
    await waitFor(() => expect(result.current.stories).toHaveLength(13));
    expect(result.current.total).toBe(24);
    expect(result.current.hasMore).toBe(true);
  });

  it('loads 8 more at a time until everything is shown', async () => {
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.stories).toHaveLength(13));
    expect(result.current.nextCount).toBe(8);
    expect(result.current.freshFrom).toBeNull();

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.stories).toHaveLength(21));
    expect(result.current.nextCount).toBe(3);
    // The 8 just added start where the first 13 ended.
    expect(result.current.freshFrom).toBe(13);
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.stories).toHaveLength(24));
    expect(result.current.freshFrom).toBe(21);
    expect(result.current.hasMore).toBe(false);
  });

  it('forgets which stories are new when the filter changes', async () => {
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await waitFor(() => expect(result.current.stories).toHaveLength(13));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.freshFrom).toBe(13));
    act(() => useFeedFiltersStore.setState({ type: 'rumor' }));
    expect(result.current.freshFrom).toBeNull();
  });

  it('only returns stories of the selected type', async () => {
    useFeedFiltersStore.setState({ type: 'rumor' });
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    // 6 from the server, and 1 from Kop End Weekly.
    await waitFor(() => expect(result.current.total).toBe(7));
    expect(result.current.stories.every((story) => story.type === 'rumor')).toBe(true);
  });

  it('mixes in the user’s own feeds’ stories about what they follow, named and rated their way', async () => {
    // The mock admin's feeds last for the file, so this test removes what it adds.
    const wire = await customFeedsService.add({
      url: 'https://matchday-wire.example/rss',
      name: 'My wire',
      rating: 4,
    });
    const broken = await customFeedsService.add({
      url: 'https://broken.example/rss',
      name: 'Broken',
      rating: 3,
    });
    const paused = await customFeedsService.add({
      url: 'https://paused.example/rss',
      name: 'Paused feed',
      rating: 3,
    });
    await customFeedsService.update(paused.id, { enabled: false });
    try {
      const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
      await waitFor(() => expect(result.current.total).toBe(24));

      expect(
        result.current.stories
          .filter((s) => s.source.name === 'My wire')
          .map((s) => `${s.club} ${s.source.rating}`),
      ).toEqual(['Liverpool 4', 'Real Madrid 4', 'Liverpool 4']);
      // The mock feed's Napoli story is about nothing the admin follows.
      expect(result.current.stories.some((s) => s.club === 'Napoli')).toBe(false);
      expect(result.current.stories.some((s) => s.source.name === 'Paused feed')).toBe(false);
      // A feed that can't be read is left out without failing Home.
      expect(result.current.status).toBe('ready');
      expect(result.current.stories).toHaveLength(13);
      const dates = result.current.stories.map((s) => Date.parse(s.publishedAt));
      expect(dates).toEqual(dates.toSorted((a, b) => b - a));
    } finally {
      for (const feed of [wire, broken, paused]) await customFeedsService.remove(feed.id);
    }
  });

  it('mixes in the stories of switched-on creators with a feed, under their name and rating', async () => {
    const fromCreators = async () => {
      const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
      await waitFor(() => expect(result.current.status).toBe('ready'));
      await waitFor(() => expect(result.current.stories.length).toBeGreaterThan(10));
      return result.current.stories
        .filter((s) => /Kop End|Bernabéu|Merseyside/.test(s.source.name))
        .map((s) => `${s.source.name}: ${s.club} ${s.source.rating}`);
    };
    // Mocks read every feed as the same mock feed. Bernabéu Bulletin and Merseyside Matchday have
    // feeds too, but the mock admin doesn't follow them. Kop End Weekly's catalog default is 4.
    expect(await fromCreators()).toEqual([
      'Kop End Weekly: Liverpool 4',
      'Kop End Weekly: Real Madrid 4',
      'Kop End Weekly: Liverpool 4',
    ]);

    // The user's own rating wins, and switching a creator off hides them.
    await creatorsService.update('cr-kop', { rating: 2 });
    expect(await fromCreators()).toEqual([
      'Kop End Weekly: Liverpool 2',
      'Kop End Weekly: Real Madrid 2',
      'Kop End Weekly: Liverpool 2',
    ]);
    await creatorsService.update('cr-kop', { enabled: false, rating: 4 });
    const { result } = renderHook(() => useFeed(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.stories.some((s) => s.source.name === 'Kop End Weekly')).toBe(false);
    await creatorsService.update('cr-kop', { enabled: true });

    await creatorsService.setFollowedAt('cr-kop', null);
    await creatorsService.setFollowedAt('cr-bulletin', '2026-11-29T10:00:00Z');
    try {
      expect(await fromCreators()).toEqual([
        'Bernabéu Bulletin: Liverpool 3',
        'Bernabéu Bulletin: Real Madrid 3',
        'Bernabéu Bulletin: Liverpool 3',
      ]);
    } finally {
      await creatorsService.setFollowedAt('cr-bulletin', null);
      await creatorsService.setFollowedAt('cr-kop', '2026-11-20T18:30:00Z');
    }
  });
});
