import { describe, expect, it } from 'vitest';
import { guestSession } from '@/features/auth';
import { customFeedsService } from './customFeedsService';

const NEW_FEED = { url: 'https://feeds.example.com/rss', name: 'Example feed', rating: 4 };

const savedKeys = () => Object.keys(localStorage).filter((key) => key.startsWith('touchline.'));

describe('customFeedsService on mocks', () => {
  it('keeps the mock admin’s feeds in memory, and switches, rates, renames and removes them', async () => {
    expect(await customFeedsService.list()).toEqual([]);

    const feed = await customFeedsService.add(NEW_FEED);
    expect(feed).toMatchObject({ ...NEW_FEED, enabled: true });
    expect(feed.id).toMatch(/^custom:[0-9a-f-]{36}$/);
    expect(await customFeedsService.list()).toEqual([feed]);
    expect(savedKeys()).toEqual([]);

    await customFeedsService.update(feed.id, { enabled: false, rating: 2, name: 'Renamed' });
    expect(await customFeedsService.list()).toEqual([
      { ...feed, enabled: false, rating: 2, name: 'Renamed' },
    ]);

    await customFeedsService.remove(feed.id);
    expect(await customFeedsService.list()).toEqual([]);
  });

  it('keeps a guest’s feeds in this browser through sign out, and Delete my data erases them', async () => {
    guestSession.start();
    const feed = await customFeedsService.add(NEW_FEED);
    expect(JSON.parse(localStorage.getItem('touchline.guest.feeds') ?? 'null')).toEqual([feed]);

    guestSession.stop();
    expect(await customFeedsService.list()).toEqual([]); // the mock admin's
    guestSession.start();
    expect(await customFeedsService.list()).toEqual([feed]);

    guestSession.erase();
    expect(localStorage.getItem('touchline.guest.feeds')).toBeNull();
    guestSession.start();
    expect(await customFeedsService.list()).toEqual([]);
  });

  it('reads a guest’s feeds that no longer parse as none', async () => {
    guestSession.start();
    localStorage.setItem('touchline.guest.feeds', '{not json');
    expect(await customFeedsService.list()).toEqual([]);
    localStorage.setItem(
      'touchline.guest.feeds',
      JSON.stringify([{ id: 'custom:1', url: 'ftp://x' }]),
    );
    expect(await customFeedsService.list()).toEqual([]);
  });

  it('checks a feed against the mock feed, and fails a broken one like a 404', async () => {
    const check = await customFeedsService.check('https://feeds.example.com/rss');
    expect(check.title).toBe('Matchday Wire');
    expect(check.skipped).toEqual({ untagged: 2 });
    expect(check.stories[0]).toEqual({
      publishedAt: '2026-11-28T12:45:00Z',
      type: 'news',
      headline: 'Five quotes that mattered from the Liverpool press conference',
      url: 'https://matchday-wire.example/liverpool-press-conference',
      club: 'Liverpool',
      competition: 'Premier League',
    });
    expect(await customFeedsService.getStories('https://feeds.example.com/rss')).toEqual(
      check.stories,
    );
    await expect(customFeedsService.check('https://broken.example/rss')).rejects.toThrow(
      'The feed answered HTTP 404.',
    );
  });
});
