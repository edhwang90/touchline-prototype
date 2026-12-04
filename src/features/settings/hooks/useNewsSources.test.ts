import { act, renderHook, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { useSettingsStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { newsSourceFixtures } from '../mocks/fixtures';
import { customFeedsService } from '../services/customFeedsService';
import type { CustomFeed, FeedCheck } from '../types/settings.types';
import {
  buildNewsSources,
  savedFeedMessage,
  sourceActivity,
  sourceLabel,
  useNewsSources,
} from './useNewsSources';

const source = (id: string) => {
  const found = newsSourceFixtures.find((s) => s.id === id);
  if (!found) throw new Error(`No fixture ${id}`);
  return found;
};

describe('buildNewsSources', () => {
  it('lists added sources in the order they were added, and suggests the rest with a reason', () => {
    const { listed, suggestions } = buildNewsSources(newsSourceFixtures.toReversed(), []);
    expect(listed.map((s) => s.id)).toEqual([
      'ns-official',
      'ns-official-rm',
      'ns-league',
      'ns-league-ll',
      'ns-beat',
      'ns-paper',
      'ns-blog',
      'ns-agg',
    ]);
    expect(suggestions.map((s) => s.name).toSorted()).toEqual([
      'Madrid fan site',
      'Regional paper',
      'Stats blog',
      'Wire service',
    ]);
  });

  it('offers back a removed source that was never a suggestion, after the ones with a reason', () => {
    const removed = { ...source('ns-paper'), addedAt: null };
    const { listed, suggestions } = buildNewsSources([removed, source('ns-wire')], []);
    expect(listed).toEqual([]);
    expect(suggestions.map((s) => s.id)).toEqual(['ns-wire', 'ns-paper']);
  });

  it('lists the user’s own feeds with the catalog sources, in the order they were added', () => {
    const own = (id: string, addedAt: string): CustomFeed => ({
      id,
      url: `https://${id.slice(7)}.example/rss`,
      name: id,
      kind: null,
      rating: 3,
      enabled: true,
      addedAt,
    });
    const { listed, suggestions } = buildNewsSources(
      [source('ns-official'), source('ns-agg'), source('ns-wire')],
      [own('custom:late', '2026-11-28T09:00:00.000Z'), own('custom:early', '2026-11-01T10:00:30Z')],
    );
    expect(listed.map((s) => `${s.origin} ${s.id}`)).toEqual([
      'catalog ns-official',
      'own custom:early',
      'catalog ns-agg',
      'own custom:late',
    ]);
    expect(suggestions.map((s) => s.id)).toEqual(['ns-wire']);
  });
});

describe('savedFeedMessage', () => {
  it('says how many recent stories a feed has, and how many name a club or league', () => {
    const story = { headline: 'h', url: 'https://x.example/', club: 'Liverpool' } as const;
    const check = (stories: number, untagged: number): FeedCheck => ({
      title: null,
      stories: Array.from({ length: stories }, () => ({
        ...story,
        publishedAt: '2026-11-28T09:00:00Z',
        type: 'news',
        competition: 'Premier League',
      })),
      skipped: { untagged },
    });
    expect(savedFeedMessage('Wire', check(4, 2))).toBe(
      'Saved Wire. 6 recent stories, 4 about clubs and leagues in the catalog.',
    );
    expect(savedFeedMessage('Wire', check(1, 0))).toBe(
      'Saved Wire. 1 recent story, 1 about clubs and leagues in the catalog.',
    );
    expect(savedFeedMessage('Wire', check(0, 9))).toBe(
      'Saved Wire, but none of its recent stories name a club in the catalog yet.',
    );
  });
});

describe('useNewsSources Add feed', () => {
  const FEED_URL = 'https://feeds.example.com/rss';

  // A guest, so what's saved in this browser is cleared after each test.
  beforeEach(() => {
    vi.spyOn(toast, 'success');
    guestSession.start();
    useSettingsStore.setState(useSettingsStore.getInitialState());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderSources = async () => {
    const { result } = renderHook(() => useNewsSources(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    return result;
  };

  // Picks a type ('' picks none) and `rating` stars (0 picks none), enters the URL and presses Add feed.
  const submit = (
    result: Awaited<ReturnType<typeof renderSources>>,
    url: string,
    rating = 3,
    kind = 'Blog',
  ) => {
    act(() => result.current.addFeed.setKind(kind));
    act(() => result.current.addFeed.setRating(rating));
    act(() => result.current.addFeed.setUrl(url));
    act(() => result.current.addFeed.submit());
  };

  it('checks a feed before saving it under its title, then says how much of it is usable', async () => {
    const mockCheck = await customFeedsService.check(FEED_URL);
    let answer: (check: FeedCheck) => void = () => {};
    vi.spyOn(customFeedsService, 'check').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const result = await renderSources();
    submit(result, FEED_URL, 4);

    await waitFor(() => expect(result.current.addFeed.isChecking).toBe(true));
    expect(result.current.addFeed.status).toBe('Checking…');
    expect(await customFeedsService.list()).toEqual([]);

    act(() => answer(mockCheck));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Saved Matchday Wire. 6 recent stories, 4 about clubs and leagues in the catalog.',
      ),
    );
    expect(result.current.addFeed.status).toBe('');
    // The form empties, type and stars included, ready for the next feed.
    expect(result.current.addFeed).toMatchObject({
      url: '',
      name: '',
      kind: '',
      rating: 0,
      error: null,
    });
    // Seven default sources, then the new feed on page 2.
    await waitFor(() => expect(result.current.pagination).toMatchObject({ page: 1, total: 8 }));
    expect(result.current.sources.at(-1)).toMatchObject({
      origin: 'own',
      name: 'Matchday Wire',
      kind: 'Blog',
      kindLabel: 'Blog',
      url: FEED_URL,
      rating: 4,
      enabled: true,
    });
  });

  it('saves a feed under the name typed and the type Other as none, and says when none of its stories name a club', async () => {
    vi.spyOn(customFeedsService, 'check').mockResolvedValue({
      title: 'Quiet feed',
      stories: [],
      skipped: { untagged: 3 },
    });
    const result = await renderSources();
    act(() => result.current.addFeed.setName('  My podcast  '));
    submit(result, FEED_URL, 3, 'Other');

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Saved My podcast, but none of its recent stories name a club in the catalog yet.',
      ),
    );
    expect((await customFeedsService.list()).map((f) => [f.name, f.kind])).toEqual([
      ['My podcast', null],
    ]);
    await waitFor(() => expect(result.current.sources.at(-1)?.kindLabel).toBe('Other'));
  });

  it('keeps the URL and saves nothing when the feed can’t be read', async () => {
    const result = await renderSources();
    submit(result, 'https://broken.example/rss');

    await waitFor(() => expect(result.current.addFeed.error).toBe('The feed answered HTTP 404.'));
    expect(result.current.addFeed).toMatchObject({
      url: 'https://broken.example/rss',
      status: '',
      isChecking: false,
    });
    expect(await customFeedsService.list()).toEqual([]);

    act(() => result.current.addFeed.setUrl('https://broken.example/rss2'));
    expect(result.current.addFeed.error).toBeNull();
  });

  it('refuses a URL that isn’t http(s), and a feed already in the user’s sources', async () => {
    await customFeedsService.add({ url: FEED_URL, name: 'Mine', rating: 3 });
    const check = vi.spyOn(customFeedsService, 'check');
    const result = await renderSources();

    submit(result, 'not a feed');
    expect(result.current.addFeed.error).toBe(
      'Enter a feed URL that starts with http:// or https://.',
    );
    submit(result, 'https://liverpool.example/news/rss');
    expect(result.current.addFeed.error).toBe(
      'Official site (Liverpool) is already in your sources.',
    );
    submit(result, FEED_URL);
    expect(result.current.addFeed.error).toBe('Mine is already in your sources.');
    expect(check).not.toHaveBeenCalled();
  });

  it('asks for stars before checking a new feed, until some are picked', async () => {
    const check = vi.spyOn(customFeedsService, 'check');
    const result = await renderSources();
    expect(result.current.addFeed.rating).toBe(0);

    submit(result, FEED_URL, 0);
    expect(result.current.addFeed.ratingError).toBe('Pick a star rating for the feed.');
    expect(result.current.addFeed.error).toBeNull();
    expect(check).not.toHaveBeenCalled();

    act(() => result.current.addFeed.setRating(2));
    expect(result.current.addFeed.ratingError).toBeNull();
  });

  it('asks for a type before checking a new feed, and for stars when they are missing too', async () => {
    const check = vi.spyOn(customFeedsService, 'check');
    const result = await renderSources();

    submit(result, FEED_URL, 0, '');
    expect(result.current.addFeed).toMatchObject({
      kindError: 'Pick a type for the feed.',
      ratingError: 'Pick a star rating for the feed.',
    });
    expect(check).not.toHaveBeenCalled();

    act(() => result.current.addFeed.setKind('Agency'));
    expect(result.current.addFeed).toMatchObject({ kind: 'Agency', kindError: null });
    // Only a source kind is taken.
    act(() => result.current.addFeed.setKind('Podcast'));
    expect(result.current.addFeed.kind).toBe('');
  });

  it('switches on a catalog source with the same URL rather than copying it', async () => {
    const result = await renderSources();
    // No stars needed: the catalog source keeps the catalog's rating.
    submit(result, 'https://regionalpaper.example/sport/rss', 0);

    await waitFor(() =>
      expect(result.current.sources.at(-1)).toMatchObject({
        origin: 'catalog',
        id: 'ns-regional',
      }),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Regional paper (Liverpool) is already in the catalog, so it’s been added from there.',
      ),
    );
    expect(await customFeedsService.list()).toEqual([]);
  });

  it('switches, rates and removes the user’s own feed', async () => {
    const result = await renderSources();
    // Added after the guest's seven default sources, so it's on page 2.
    await customFeedsService.add({ url: FEED_URL, name: 'Mine', rating: 3 });
    act(() => result.current.retry());
    act(() => result.current.setPage(1));
    const own = () => result.current.sources.find((s) => s.origin === 'own');
    await waitFor(() => expect(own()).toMatchObject({ name: 'Mine', activity: '' }));

    act(() => result.current.setEnabled(own()!, false));
    await waitFor(() => expect(own()).toMatchObject({ enabled: false, activity: 'Paused' }));
    act(() => result.current.setRating(own()!, 5));
    await waitFor(() => expect(own()).toMatchObject({ rating: 5 }));
    expect(await customFeedsService.list()).toMatchObject([{ enabled: false, rating: 5 }]);

    act(() => result.current.remove(own()!));
    await waitFor(() => expect(own()).toBeUndefined());
    expect(await customFeedsService.list()).toEqual([]);
  });
});

describe('sourceActivity', () => {
  it('says how many stories this month, or why there are none', () => {
    expect(sourceActivity(source('ns-official'))).toBe('23 this month');
    expect(sourceActivity(source('ns-agg'))).toBe('Paused');
    expect(sourceActivity(source('ns-regional'))).toBe('Just added');
    expect(sourceActivity({ ...source('ns-regional'), enabled: false })).toBe('Paused');
  });
});

describe('sourceLabel', () => {
  it('adds what a source covers, so same-named sources can be told apart', () => {
    expect(sourceLabel(source('ns-official'))).toBe('Official site (Liverpool)');
    expect(sourceLabel(source('ns-official-rm'))).toBe('Official site (Real Madrid)');
    expect(sourceLabel(source('ns-paper'))).toBe('National paper');
  });
});
