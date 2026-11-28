import { describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { type CustomFeed, customFeedsService, newsSourcesService } from '@/features/settings';
import { feedService, toOwnStories } from './feedService';

// What the mock admin follows: every mock story is about one of these.
const MOCK_FOLLOWS = ['Liverpool', 'Real Madrid', 'Premier League', 'La Liga', 'Champions League'];

const rumourSources = async () =>
  (await feedService.getStories('rumour', MOCK_FOLLOWS, 0)).stories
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
    expect(await rumourSources()).toEqual([
      'Transfer blog 5',
      'Transfer blog 5',
      'Transfer blog 5',
    ]);

    guestSession.stop();
    expect(await rumourSources()).toEqual([
      'National paper 4',
      'National paper 4',
      'National paper 4',
      'Transfer blog 2',
      'Transfer blog 2',
      'Transfer blog 2',
    ]);
  });

  it('keeps only stories about the clubs and leagues given, or played in them', async () => {
    const { stories, total } = await feedService.getStories('all', ['Real Madrid'], 0);
    expect(total).toBeGreaterThan(0);
    expect(stories.every((s) => s.club === 'Real Madrid' || s.competition === 'Real Madrid')).toBe(
      true,
    );
    expect(total).toBeLessThan((await feedService.getStories('all', MOCK_FOLLOWS, 0)).total);
  });

  it('is empty when given nothing to show', async () => {
    expect((await feedService.getStories('all', [], 0)).total).toBe(0);
  });
});

describe('toOwnStories', () => {
  it('names and rates an own feed’s stories the user’s way, kept to the type and the follows', async () => {
    const feed: CustomFeed = {
      id: 'custom:1',
      url: 'https://matchday-wire.example/rss',
      name: 'My wire',
      rating: 2,
      enabled: true,
      addedAt: '2026-11-28T09:00:00Z',
    };
    const rows = await customFeedsService.getStories(feed.url);
    expect(toOwnStories(feed, rows, 'rumour', MOCK_FOLLOWS)).toEqual([
      {
        id: 'custom:1:https://matchday-wire.example/real-madrid-full-back',
        publishedAt: '2026-11-28T10:20:00Z',
        type: 'rumour',
        headline: 'Real Madrid weigh a January move for a Serie A full-back',
        url: 'https://matchday-wire.example/real-madrid-full-back',
        club: 'Real Madrid',
        competition: 'La Liga',
        source: { name: 'My wire', rating: 2 },
      },
    ]);
    expect(toOwnStories(feed, rows, 'all', ['Serie A']).map((s) => s.club)).toEqual(['Napoli']);
    expect(toOwnStories(feed, rows, 'all', [])).toEqual([]);
  });
});
