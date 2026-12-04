import { describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { type CustomFeed, customFeedsService, newsSourcesService } from '@/features/settings';
import { feedService, toOwnStories } from './feedService';
import type { FeedQuery } from '../types/feed.types';

// What the mock admin follows: every mock story is about one of these.
const MOCK_FOLLOWS = ['Liverpool', 'Real Madrid', 'Premier League', 'La Liga', 'Champions League'];

/** A feed query for `type` and `about`, newest first with no search unless `rest` says otherwise. */
const feedQuery = (
  type: FeedQuery['type'],
  about: readonly string[],
  rest: Partial<FeedQuery> = {},
): FeedQuery => ({
  type,
  about,
  sort: 'newest',
  search: '',
  since: null,
  before: null,
  excludedSources: [],
  ...rest,
});

const rumorSources = async () =>
  (await feedService.getStories(feedQuery('rumor', MOCK_FOLLOWS), 0)).stories
    .map((s) => `${s.source.name} ${s.source.rating}`)
    .toSorted();

const source = async (id: string) => {
  const found = (await newsSourcesService.getSources()).find((s) => s.id === id);
  if (!found) throw new Error(`No source ${id}`);
  return found;
};

describe('feedService on mocks', () => {
  it('builds a guest’s feed from the guest’s list, not the admin’s', async () => {
    guestSession.start();
    await newsSourcesService.update('ns-blog', { ...(await source('ns-blog')), rating: 5 });
    await newsSourcesService.update('ns-paper', { ...(await source('ns-paper')), enabled: false });
    expect(await rumorSources()).toEqual(['Transfer blog 5', 'Transfer blog 5', 'Transfer blog 5']);

    guestSession.stop();
    expect(await rumorSources()).toEqual([
      'National paper 4',
      'National paper 4',
      'National paper 4',
      'Transfer blog 2',
      'Transfer blog 2',
      'Transfer blog 2',
    ]);
  });

  it('keeps only stories about the clubs and leagues given, or played in them', async () => {
    const { stories, total } = await feedService.getStories(feedQuery('all', ['Real Madrid']), 0);
    expect(total).toBeGreaterThan(0);
    expect(stories.every((s) => s.club === 'Real Madrid' || s.competition === 'Real Madrid')).toBe(
      true,
    );
    expect(total).toBeLessThan(
      (await feedService.getStories(feedQuery('all', MOCK_FOLLOWS), 0)).total,
    );
  });

  it('pages newest first, or oldest first when asked', async () => {
    const times = async (sort: 'newest' | 'oldest') =>
      (await feedService.getStories(feedQuery('all', MOCK_FOLLOWS, { sort }), 0)).stories.map((s) =>
        Date.parse(s.publishedAt),
      );
    const newest = await times('newest');
    const oldest = await times('oldest');
    expect(newest).toEqual(newest.toSorted((a, b) => b - a));
    expect(oldest).toEqual(oldest.toSorted((a, b) => a - b));
    // A first page from each end of the feed.
    expect(Math.min(...oldest)).toBeLessThan(Math.min(...newest));
  });

  it('finds stories by headline, source, club or league, in any case', async () => {
    const find = async (search: string) =>
      (await feedService.getStories(feedQuery('all', MOCK_FOLLOWS, { search }), 0)).stories;
    expect((await find('HAMSTRING')).map((s) => s.headline)).toEqual([
      'Winger out for three weeks with a hamstring strain',
    ]);
    for (const term of ['transfer blog', 'real madrid', 'la liga']) {
      const found = await find(term);
      expect(found.length).toBeGreaterThan(0);
      for (const s of found) {
        expect(
          [s.headline, s.source.name, s.club, s.competition].join(' ').toLowerCase(),
        ).toContain(term);
      }
    }
    expect(await find('no story says this')).toEqual([]);
  });

  it('keeps stories published in the date range, from its start up to its end', async () => {
    const since = '2026-11-26T00:00:00Z';
    const before = '2026-11-27T00:00:00Z';
    const { stories, total } = await feedService.getStories(
      feedQuery('all', MOCK_FOLLOWS, { since, before }),
      0,
    );
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThan(
      (await feedService.getStories(feedQuery('all', MOCK_FOLLOWS), 0)).total,
    );
    for (const s of stories) {
      expect(Date.parse(s.publishedAt)).toBeGreaterThanOrEqual(Date.parse(since));
      expect(Date.parse(s.publishedAt)).toBeLessThan(Date.parse(before));
    }
  });

  it('leaves out the stories of the sources the query excludes, by name', async () => {
    const all = await feedService.getStories(feedQuery('all', MOCK_FOLLOWS), 0);
    const excludedSources = ['Transfer blog', 'Official site'];
    const some = await feedService.getStories(
      feedQuery('all', MOCK_FOLLOWS, { excludedSources }),
      0,
    );
    expect(some.total).toBeGreaterThan(0);
    expect(some.total).toBeLessThan(all.total);
    for (const s of some.stories) expect(excludedSources).not.toContain(s.source.name);
  });

  it('is empty when given nothing to show', async () => {
    expect((await feedService.getStories(feedQuery('all', []), 0)).total).toBe(0);
  });
});

describe('toOwnStories', () => {
  it('names and rates an own feed’s stories the user’s way, kept to the type and the follows', async () => {
    const feed: CustomFeed = {
      id: 'custom:1',
      url: 'https://matchday-wire.example/rss',
      name: 'My wire',
      kind: null,
      rating: 2,
      enabled: true,
      addedAt: '2026-11-28T09:00:00Z',
    };
    const rows = await customFeedsService.getStories(feed.url);
    expect(toOwnStories(feed, rows, feedQuery('rumor', MOCK_FOLLOWS))).toEqual([
      {
        id: 'custom:1:https://matchday-wire.example/real-madrid-full-back',
        publishedAt: '2026-11-28T10:20:00Z',
        type: 'rumor',
        headline: 'Real Madrid weigh a January move for a Serie A full-back',
        url: 'https://matchday-wire.example/real-madrid-full-back',
        club: 'Real Madrid',
        competition: 'La Liga',
        source: { name: 'My wire', rating: 2 },
      },
    ]);
    expect(toOwnStories(feed, rows, feedQuery('all', ['Serie A'])).map((s) => s.club)).toEqual([
      'Napoli',
    ]);
    expect(toOwnStories(feed, rows, feedQuery('all', []))).toEqual([]);
    // A search matches the feed's own name, and the headline, club or league.
    expect(
      toOwnStories(feed, rows, feedQuery('rumor', MOCK_FOLLOWS, { search: 'MY WIRE' })),
    ).toHaveLength(1);
    expect(
      toOwnStories(feed, rows, feedQuery('all', MOCK_FOLLOWS, { search: 'full-back' })).map(
        (s) => s.club,
      ),
    ).toEqual(['Real Madrid']);
    expect(
      toOwnStories(feed, rows, feedQuery('all', MOCK_FOLLOWS, { search: 'nothing like this' })),
    ).toEqual([]);
    // A feed whose name the query excludes adds nothing.
    expect(
      toOwnStories(feed, rows, feedQuery('all', MOCK_FOLLOWS, { excludedSources: ['My wire'] })),
    ).toEqual([]);
    // A date range keeps a story published at its start, and drops one at its end.
    const at = '2026-11-28T10:20:00Z'; // the Real Madrid rumor
    expect(toOwnStories(feed, rows, feedQuery('rumor', MOCK_FOLLOWS, { since: at }))).toHaveLength(
      1,
    );
    expect(toOwnStories(feed, rows, feedQuery('rumor', MOCK_FOLLOWS, { before: at }))).toEqual([]);
  });
});
