import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guestSession } from '@/features/auth';
import { followTargetFixtures } from '@/features/following';
import { useSettingsStore } from '@/store';
import { createQueryWrapper } from '@/test/renderWithProviders';
import { creatorFixtures, creatorResultFixtures } from '../mocks/fixtures';
import { creatorSearchService } from '../services/creatorSearchService';
import { creatorsService } from '../services/creatorsService';
import type { Creator, CreatorResult, Discovery } from '../types/settings.types';
import { searchCreators, toFoundCreators, useCreatorSearch } from './useCreatorSearch';

const found = toFoundCreators(creatorResultFixtures, creatorFixtures, followTargetFixtures);
const search = (discovery: Partial<Discovery> = {}) =>
  searchCreators(found, followTargetFixtures, {
    query: 'reds',
    submitted: 'reds',
    platform: 'all',
    club: null,
    ...discovery,
  });
const names = (discovery: Partial<Discovery>) => search(discovery).results.map((c) => c.name);
const counts = (discovery: Partial<Discovery>) =>
  Object.fromEntries(search(discovery).tabs.map((t) => [t.label, t.count]));
const result = (overrides: Partial<CreatorResult>): CreatorResult => ({
  feedUrl: 'https://feeds.example.com/show',
  name: 'Show',
  platform: 'podcast',
  handle: null,
  about: null,
  stat: null,
  freshness: null,
  foundVia: 'Apple Podcasts',
  ...overrides,
});

describe('toFoundCreators', () => {
  it('is the creator Touchline knows by the same feed, else a new result', () => {
    expect(found.map((c) => [c.name, c.id, c.followedAt])).toEqual([
      ['Kop End Weekly: a Liverpool FC podcast', 'cr-kop', '2026-11-20T18:30:00Z'],
      ['Bernabéu Bulletin: Real Madrid in English', 'cr-bulletin', null],
      ['The Anfield Hour', 'result:https://feeds.example.com/anfield-hour', null],
      [
        'The Premier League Debrief',
        'result:https://feeds.example.com/premier-league-debrief',
        null,
      ],
      ['Merseyside Matchday', 'cr-mersey', null],
      [
        'Kop Talk TV',
        'result:https://www.youtube.com/feeds/videos.xml?channel_id=UCmockKopTalkTelevision0',
        null,
      ],
      [
        'Bernabéu Breakdown',
        'result:https://www.youtube.com/feeds/videos.xml?channel_id=UCmockBernabeuBreakdown0',
        null,
      ],
      [
        'The Tactics Board',
        'result:https://www.youtube.com/feeds/videos.xml?channel_id=UCmockTheTacticsBoard000',
        null,
      ],
    ]);
    expect(found.map((c) => c.initials)).toEqual(['KE', 'BB', 'AH', 'PL', 'MM', 'KT', 'BB', 'TB']);
  });

  it('prefers a followed creator, and forgets an own one the user just unfollowed', () => {
    const feedUrl = 'https://feeds.example.com/bernabeu-bulletin';
    const own: Creator = {
      ...creatorFixtures.find((c) => c.id === 'cr-bulletin')!,
      id: 'own:1',
      kind: 'own',
      suggested: false,
      followedAt: '2026-11-29T10:00:00Z',
    };
    const [followedOwn] = toFoundCreators([result({ feedUrl })], [...creatorFixtures, own], []);
    expect(followedOwn).toMatchObject({ id: 'own:1', followedAt: '2026-11-29T10:00:00Z' });

    const unfollowed = { ...own, followedAt: null };
    const [catalog] = toFoundCreators([result({ feedUrl })], [unfollowed, ...creatorFixtures], []);
    expect(catalog).toMatchObject({ id: 'cr-bulletin', followedAt: null });
    const [unknown] = toFoundCreators([result({ feedUrl })], [unfollowed], []);
    expect(unknown?.id).toBe(`result:${feedUrl}`);
  });

  it('covers the catalog clubs and leagues it names as whole words, in any case', () => {
    const covers = (overrides: Partial<CreatorResult>) =>
      toFoundCreators([result(overrides)], [], followTargetFixtures)[0]?.covers;
    expect(covers({ name: 'The Anfield Hour', handle: 'Liverpool Echo' })).toEqual(['Liverpool']);
    expect(covers({ name: 'Forza napoli', about: 'Serie A, every week' })).toEqual([
      'Napoli',
      'Serie A',
    ]);
    expect(covers({ name: 'Arsenalistas', about: 'Liverpoolish' })).toEqual([]);
  });
});

describe('searchCreators', () => {
  it('names the search and counts each platform tab after the club filter', () => {
    expect(search().label).toBe('“reds”');
    expect(search().found).toBe(8);
    expect(counts({})).toEqual({ All: 8, Podcasts: 4, YouTube: 4 });
    expect(counts({ club: 'Liverpool' })).toEqual({ All: 4, Podcasts: 2, YouTube: 2 });
    expect(search({ club: 'Liverpool' }).found).toBe(8);
  });

  it('filters by club, then by the platform tab', () => {
    expect(names({ club: 'Real Madrid', platform: 'youtube' })).toEqual(['Bernabéu Breakdown']);
    expect(names({ club: 'La Liga', platform: 'youtube' })).toEqual([]);
  });

  it('offers the followed clubs and leagues some result covers, in follow order', () => {
    expect(search({ club: 'Real Madrid' }).clubs).toEqual([
      { club: null, label: 'Everything I follow', isPressed: false },
      { club: 'Liverpool', label: 'Liverpool', isPressed: false },
      { club: 'Real Madrid', label: 'Real Madrid', isPressed: true },
      { club: 'Premier League', label: 'Premier League', isPressed: false },
    ]);
  });
});

describe('useCreatorSearch on mocks', () => {
  beforeEach(() => {
    useSettingsStore.setState(useSettingsStore.getInitialState());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const render = () => renderHook(() => useCreatorSearch(), { wrapper: createQueryWrapper() });

  it('searches the trimmed text once, on All and every club, and not while typing', async () => {
    const searched = vi.spyOn(creatorSearchService, 'search');
    const { result: hook } = render();
    act(() => hook.current.run());
    expect(hook.current.status).toBe('idle');

    act(() => {
      hook.current.setQuery('  kop ');
      hook.current.setPlatform('youtube');
      hook.current.setClub('Liverpool');
    });
    act(() => hook.current.run());
    expect(hook.current).toMatchObject({ submitted: 'kop', platform: 'all', club: null });
    expect(hook.current.status).toBe('loading');
    await waitFor(() => expect(hook.current.status).toBe('ready'));
    expect(hook.current.results.map((c) => c.name)).toEqual([
      'Kop End Weekly: a Liverpool FC podcast',
      'Kop Talk TV',
    ]);

    act(() => hook.current.setQuery('kop talk'));
    expect(hook.current.results).toHaveLength(2);
    expect(searched).toHaveBeenCalledOnce();

    act(() => hook.current.clear());
    expect(hook.current).toMatchObject({ query: '', submitted: null, status: 'idle' });
  });

  it('shows seven results a page, and starts a new search or filter on the first', async () => {
    const ten = Array.from({ length: 10 }, (_, i) =>
      result({ feedUrl: `https://feeds.example.com/show-${i}`, name: `Show ${i}` }),
    );
    vi.spyOn(creatorSearchService, 'search').mockResolvedValue({ results: ten, failed: [] });
    const { result: hook } = render();
    act(() => hook.current.setQuery('show'));
    act(() => hook.current.run());
    await waitFor(() => expect(hook.current.status).toBe('ready'));
    expect(hook.current.results).toHaveLength(7);
    expect(hook.current.pagination).toEqual({ page: 0, pageCount: 2, from: 1, to: 7, total: 10 });

    act(() => hook.current.setPage(1));
    expect(hook.current.results.map((c) => c.name)).toEqual(['Show 7', 'Show 8', 'Show 9']);
    act(() => hook.current.setQuery('show 9'));
    expect(hook.current.pagination.page).toBe(1);

    act(() => hook.current.setPlatform('podcast'));
    expect(hook.current.pagination.page).toBe(0);
    act(() => hook.current.setPage(1));
    act(() => hook.current.run());
    expect(hook.current.pagination.page).toBe(0);
  });

  it('opens and closes the search modal, keeping the search', async () => {
    const { result: hook } = render();
    expect(hook.current.isOpen).toBe(false);
    act(() => hook.current.open());
    expect(hook.current.isOpen).toBe(true);
    act(() => hook.current.setQuery('kop'));
    act(() => hook.current.run());
    await waitFor(() => expect(hook.current.status).toBe('ready'));
    act(() => hook.current.close());
    expect(hook.current).toMatchObject({ isOpen: false, submitted: 'kop', status: 'ready' });
    expect(hook.current.results).toHaveLength(2);
  });

  it('names the directory it couldn’t reach', async () => {
    const { result: hook } = render();
    act(() => hook.current.setQuery('broken'));
    act(() => hook.current.run());
    await waitFor(() => expect(hook.current.status).toBe('ready'));
    expect(hook.current.failed).toEqual(['YouTube']);
    expect(hook.current.found).toBe(0);
  });

  it('adds a result the admin follows to the catalog, without searching again', async () => {
    const searched = vi.spyOn(creatorSearchService, 'search');
    const { result: hook } = render();
    act(() => hook.current.setQuery('tactics board'));
    act(() => hook.current.run());
    await waitFor(() => expect(hook.current.status).toBe('ready'));
    const [board] = hook.current.results;
    expect(board?.id).toMatch(/^result:/);

    // Held until the test lets it through, to see the result while it's being added.
    const addToCatalog = creatorsService.addToCatalog;
    let letThrough = () => {};
    vi.spyOn(creatorsService, 'addToCatalog').mockImplementation(async (creator) => {
      await new Promise<void>((resolve) => (letThrough = resolve));
      return addToCatalog(creator);
    });
    act(() => hook.current.setFollowed(board!.id, true));
    await waitFor(() => expect(hook.current.results[0]?.followedAt).not.toBeNull());
    expect(hook.current.results[0]?.id).toBe(board!.id);

    act(() => letThrough());
    await waitFor(() => expect(hook.current.results[0]?.id).toMatch(/^cr-added-/));
    const added = (await creatorsService.getCreators()).find((c) => c.name === 'The Tactics Board');
    expect(added).toMatchObject({ kind: 'catalog', suggested: true, covers: ['Premier League'] });
    expect(added?.followedAt).not.toBeNull();
    expect(searched).toHaveBeenCalledOnce();
    await creatorsService.setFollowedAt(added!.id, null);
  });

  it('keeps a result a guest follows in this browser, and unfollowing deletes it', async () => {
    guestSession.start();
    const { result: hook } = render();
    act(() => hook.current.setQuery('anfield'));
    act(() => hook.current.run());
    await waitFor(() => expect(hook.current.status).toBe('ready'));
    act(() => hook.current.setFollowed('result:https://feeds.example.com/anfield-hour', true));
    await waitFor(() => expect(hook.current.results[0]?.id).toMatch(/^own:/));
    expect(JSON.parse(localStorage.getItem('touchline.guest.own-creators') ?? '[]')).toEqual([
      expect.objectContaining({
        feedUrl: 'https://feeds.example.com/anfield-hour',
        name: 'The Anfield Hour',
        handle: 'Liverpool Echo',
        covers: ['Liverpool'],
      }),
    ]);

    act(() => hook.current.setFollowed(hook.current.results[0]!.id, false));
    await waitFor(() => expect(localStorage.getItem('touchline.guest.own-creators')).toBe('[]'));
    expect(hook.current.results[0]?.id).toBe('result:https://feeds.example.com/anfield-hour');
  });
});
