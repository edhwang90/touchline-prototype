import { describe, expect, it } from 'vitest';
import appleSearch from '../mocks/appleSearch.json';
import youtubeSearch from '../mocks/youtubeSearch.json';
import {
  classifyLink,
  creatorSearchService,
  MOCK_NOW,
  toChannelResults,
  toPodcastResults,
} from './creatorSearchService';

const podcast = (overrides: Record<string, unknown>) => ({
  collectionName: 'Show',
  artistName: 'Host',
  feedUrl: 'https://feeds.example.com/show',
  trackCount: 10,
  releaseDate: '2026-11-27T12:00:00Z',
  genreIds: ['1546', '26'],
  ...overrides,
});

describe('toPodcastResults', () => {
  it('keeps active soccer podcasts, with their episodes and how new the latest is', () => {
    expect(
      toPodcastResults(appleSearch, MOCK_NOW).map((r) => [r.name, r.handle, r.stat, r.freshness]),
    ).toEqual([
      [
        'Kop End Weekly: a Liverpool FC podcast',
        'Kop End Media',
        '312 episodes',
        'New episode 2 days ago',
      ],
      [
        'Bernabéu Bulletin: Real Madrid in English',
        'Bulletin Audio',
        '96 episodes',
        'New episode yesterday',
      ],
      ['The Anfield Hour', 'Liverpool Echo', '1 episode', 'New episode today'],
      ['The Premier League Debrief', 'Debrief Audio', '2,000 episodes', 'New episode 2 weeks ago'],
    ]);
    // Dropped: a music podcast, and one with no episode since May.
  });

  it('counts in weeks from 7 days, and drops a show quiet for more than 90 days', () => {
    const fresh = (releaseDate: string) =>
      toPodcastResults({ results: [podcast({ releaseDate })] }, MOCK_NOW)[0]?.freshness;
    expect(fresh('2026-11-21T09:00:00Z')).toBe('New episode last week');
    expect(fresh('2026-08-30T12:00:00Z')).toBe('New episode 12 weeks ago');
    expect(fresh('2026-08-29T11:00:00Z')).toBeUndefined();
    // A clock a little ahead is today.
    expect(fresh('2026-11-28T13:00:00Z')).toBe('New episode today');
  });

  it('skips results it can’t use without losing the rest', () => {
    const results = [
      podcast({ feedUrl: 'ftp://feeds.example.com/show' }),
      podcast({ feedUrl: undefined }),
      podcast({ collectionName: '  ' }),
      'not a podcast',
      podcast({ artistName: undefined, trackCount: undefined }),
    ];
    expect(toPodcastResults({ results }, MOCK_NOW)).toEqual([
      {
        feedUrl: 'https://feeds.example.com/show',
        name: 'Show',
        platform: 'podcast',
        handle: null,
        about: null,
        stat: null,
        freshness: 'New episode yesterday',
        foundVia: 'Apple Podcasts',
      },
    ]);
    expect(toPodcastResults('<html>', MOCK_NOW)).toEqual([]);
  });
});

describe('toChannelResults', () => {
  it('shows each channel’s first line and its subscribers in short', () => {
    expect(toChannelResults(youtubeSearch).map((r) => [r.name, r.handle, r.about, r.stat])).toEqual(
      [
        [
          'Merseyside Matchday',
          '@merseysidematchday',
          'Liverpool post-match analysis and press conferences.',
          '210K subscribers',
        ],
        [
          'Kop Talk TV',
          '@koptalktv',
          'The Liverpool fan channel: reaction, debate and transfer talk.',
          '45.3K subscribers',
        ],
        [
          'Bernabéu Breakdown',
          '@bernabeubreakdown',
          'Real Madrid tactics, one match at a time.',
          null,
        ],
        [
          'The Tactics Board',
          '@thetacticsboard',
          'Premier League tactics, explained on a whiteboard.',
          '1.2M subscribers',
        ],
      ],
    );
  });

  it('has no description line for a channel without one, and refuses another shape', () => {
    const channel = { ...youtubeSearch.channels[0]!, description: ' \n ' };
    expect(toChannelResults({ channels: [channel] })[0]?.about).toBeNull();
    expect(() => toChannelResults({ items: [] })).toThrow();
  });
});

describe('creatorSearchService on mocks', () => {
  it('finds podcasts and channels naming every word searched, podcasts first', async () => {
    const { results, failed } = await creatorSearchService.search('Kop');
    expect(results.map((r) => [r.name, r.foundVia])).toEqual([
      ['Kop End Weekly: a Liverpool FC podcast', 'Apple Podcasts'],
      ['Kop Talk TV', 'YouTube'],
    ]);
    expect(failed).toEqual([]);
    expect((await creatorSearchService.search('liverpool fan')).results.map((r) => r.name)).toEqual(
      ['Kop Talk TV'],
    );
  });

  it('keeps the podcasts when YouTube fails', async () => {
    expect(await creatorSearchService.search('broken')).toEqual({
      results: [],
      failed: ['YouTube'],
    });
  });
});

describe('creatorSearchService.resolveLink on mocks', () => {
  it('names an Apple Podcasts page link after the show, with its feed', async () => {
    const show = await creatorSearchService.resolveLink(
      'https://podcasts.apple.com/gb/podcast/the-premier-league-debrief/id1000004',
    );
    expect(show).toMatchObject({
      name: 'The Premier League Debrief',
      platform: 'podcast',
      foundVia: null,
    });
    expect(show.feedUrl).toMatch(/^https:\/\//);
  });

  it('finds a YouTube channel by its @handle', async () => {
    expect(
      await creatorSearchService.resolveLink('https://www.youtube.com/@KopTalkTV'),
    ).toMatchObject({ name: 'Kop Talk TV', platform: 'youtube', handle: '@koptalktv' });
  });

  it('reads any other link as a feed, named by its title', async () => {
    expect(await creatorSearchService.resolveLink('https://feeds.example.com/wire')).toMatchObject({
      name: 'Matchday Wire',
      feedUrl: 'https://feeds.example.com/wire',
      platform: 'podcast',
    });
  });

  it('says when a link leads nowhere usable', async () => {
    await expect(
      creatorSearchService.resolveLink('https://podcasts.apple.com/gb/podcast/gone/id999'),
    ).rejects.toThrow('Couldn’t find an active soccer podcast at that Apple Podcasts link.');
    await expect(
      creatorSearchService.resolveLink('https://www.youtube.com/@nobody'),
    ).rejects.toThrow('Couldn’t find an active soccer channel at that YouTube link.');
    await expect(
      creatorSearchService.resolveLink('https://broken.example.com/rss'),
    ).rejects.toThrow('The feed answered HTTP 404.');
    await expect(
      creatorSearchService.resolveLink('https://www.youtube.com/playlist?list=PL123'),
    ).rejects.toThrow('That YouTube link isn’t a channel or a video.');
  });

  it('finds a YouTube channel by an older custom name, bare or under /c/ or /user/', async () => {
    for (const url of [
      'https://www.youtube.com/KopTalkTV',
      'https://www.youtube.com/c/KopTalkTV/videos',
      'https://m.youtube.com/user/koptalktv',
    ]) {
      expect(await creatorSearchService.resolveLink(url)).toMatchObject({
        name: 'Kop Talk TV',
        handle: '@koptalktv',
      });
    }
  });

  it('follows the channel of a YouTube video link', async () => {
    // On mocks every video belongs to Kop Talk TV.
    for (const url of [
      'https://www.youtube.com/watch?v=abc123',
      'https://youtu.be/abc123',
      'https://www.youtube.com/shorts/abc123',
    ]) {
      expect(await creatorSearchService.resolveLink(url)).toMatchObject({ name: 'Kop Talk TV' });
    }
  });

  it('reads a /channel/ link through the channel’s own feed', async () => {
    expect(
      await creatorSearchService.resolveLink(
        'https://www.youtube.com/channel/UC9LQwHZoucFT94I2h6JOcjw',
      ),
    ).toMatchObject({
      feedUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC9LQwHZoucFT94I2h6JOcjw',
      platform: 'youtube',
    });
  });
});

describe('classifyLink', () => {
  const kind = (url: string) => classifyLink(new URL(url));

  it('never reads a YouTube channel page as a feed', () => {
    expect(kind('https://www.youtube.com/TheRedmenTV')).toEqual({
      kind: 'youtube-name',
      name: 'TheRedmenTV',
    });
    expect(kind('https://www.youtube.com/@theredmentv/videos')).toEqual({
      kind: 'youtube-name',
      name: 'theredmentv',
    });
    expect(kind('https://www.youtube.com/channel/UC9LQwHZoucFT94I2h6JOcjw/featured')).toEqual({
      kind: 'youtube-channel',
      id: 'UC9LQwHZoucFT94I2h6JOcjw',
    });
    expect(kind('https://www.youtube.com/watch?v=abc123&t=30s')).toMatchObject({
      kind: 'youtube-video',
    });
    expect(kind('https://www.youtube.com/playlist?list=PL123')).toEqual({ kind: 'youtube-other' });
    expect(kind('https://www.youtube.com/watch')).toEqual({ kind: 'youtube-other' });
  });

  it('reads YouTube’s own channel feeds, and every other site, as feeds', () => {
    expect(kind('https://www.youtube.com/feeds/videos.xml?channel_id=UC1')).toEqual({
      kind: 'feed',
    });
    expect(kind('https://feeds.megaphone.fm/COMG5530220765/')).toEqual({ kind: 'feed' });
    expect(kind('https://podcasts.apple.com/gb/podcast/x/id1750784179')).toEqual({
      kind: 'apple',
      id: '1750784179',
    });
  });
});
