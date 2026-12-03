import { z } from 'zod';
import { env } from '@/config/env';
import { api, toApiError } from '@/lib/axios';
import appleSearch from '../mocks/appleSearch.json';
import youtubeOembed from '../mocks/youtubeOembed.json';
import youtubeSearch from '../mocks/youtubeSearch.json';
import { creatorResultSchema } from '../schemas/creator.schema';
import { customFeedsService } from './customFeedsService';
import type { CreatorResult } from '../types/settings.types';

/** What one search found, and which directory it couldn't reach, if any. */
export interface CreatorSearchAnswer {
  /** Podcasts first, then channels. */
  results: CreatorResult[];
  failed: CreatorResult['foundVia'][];
}

/** The "now" mock searches are dated against, so mock freshness never goes stale. */
export const MOCK_NOW = new Date('2026-11-28T12:00:00Z');

const APPLE_SEARCH = 'https://itunes.apple.com/search';
const APPLE_LOOKUP = 'https://itunes.apple.com/lookup';
// Names a video's channel, and answers browsers directly.
const YOUTUBE_OEMBED = 'https://www.youtube.com/oembed';
// Apple's genre id for Soccer.
const SOCCER_GENRE = '1546';
const DAY_MS = 24 * 60 * 60 * 1000;
// A show with no new episode for this long has stopped.
const ACTIVE_DAYS = 90;

// One iTunes Search API result. Each is parsed on its own, so one odd entry doesn't sink the rest.
const applePodcastSchema = z.object({
  collectionName: z.string().trim().min(1),
  artistName: z.string().trim().min(1).optional(),
  feedUrl: z.string(),
  trackCount: z.number().int().nonnegative().optional(),
  releaseDate: z.iso.datetime({ offset: true }),
  genreIds: z.array(z.string()),
});

// search-youtube's answer.
const channelsSchema = z.object({
  channels: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(1),
      description: z.string(),
      handle: z.string().min(1).nullable(),
      subscribers: z.number().int().nonnegative().nullable(),
      feed_url: z.url({ protocol: /^https?$/ }),
    }),
  ),
});

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

// "today", "yesterday", "3 days ago", then weeks from 7 days: "last week", "2 weeks ago".
const ago = (days: number) =>
  days < 7 ? relative.format(-days, 'day') : relative.format(-Math.floor(days / 7), 'week');

/**
 * The soccer podcasts in an iTunes Search API answer that have a new episode in the 90 days before
 * `now` and an http(s) feed, as search results.
 */
export const toPodcastResults = (answer: unknown, now: Date): CreatorResult[] => {
  const parsed = z.object({ results: z.array(z.unknown()) }).safeParse(answer);
  return (parsed.success ? parsed.data.results : []).flatMap((raw) => {
    const podcast = applePodcastSchema.safeParse(raw);
    if (!podcast.success || !podcast.data.genreIds.includes(SOCCER_GENRE)) return [];
    const { collectionName, artistName, feedUrl, trackCount, releaseDate } = podcast.data;
    // A date a little in the future is today.
    const days = Math.max(0, Math.floor((now.getTime() - Date.parse(releaseDate)) / DAY_MS));
    if (days > ACTIVE_DAYS) return [];
    const result = creatorResultSchema.safeParse({
      feedUrl,
      name: collectionName,
      platform: 'podcast',
      handle: artistName ?? null,
      about: null,
      stat:
        trackCount === undefined
          ? null
          : `${trackCount.toLocaleString('en')} ${trackCount === 1 ? 'episode' : 'episodes'}`,
      freshness: `New episode ${ago(days)}`,
      foundVia: 'Apple Podcasts',
    });
    return result.success ? [result.data] : [];
  });
};

/** search-youtube's channels as search results. Throws when the answer isn't that shape. */
export const toChannelResults = (answer: unknown): CreatorResult[] =>
  channelsSchema.parse(answer).channels.map((channel): CreatorResult => ({
    feedUrl: channel.feed_url,
    name: channel.title,
    platform: 'youtube',
    handle: channel.handle,
    about:
      channel.description
        .split('\n')
        .map((line) => line.trim())
        .find(Boolean) ?? null,
    stat:
      channel.subscribers === null ? null : `${compact.format(channel.subscribers)} subscribers`,
    freshness: null,
    foundVia: 'YouTube',
  }));

// Mocks keep the results that name every word searched.
const mentionsAll = (result: CreatorResult, query: string) => {
  const text = [result.name, result.handle, result.about].join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

const searchApple = async (query: string): Promise<CreatorResult[]> => {
  if (env.useMocks) {
    return toPodcastResults(appleSearch, MOCK_NOW).filter((r) => mentionsAll(r, query));
  }
  const params = new URLSearchParams({
    term: query,
    media: 'podcast',
    entity: 'podcast',
    limit: '50',
  });
  const res = await fetch(`${APPLE_SEARCH}?${params}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Apple Podcasts answered HTTP ${res.status}.`);
  // Apple labels its JSON text/javascript, which res.json() reads all the same.
  return toPodcastResults(await res.json(), new Date());
};

const searchYouTube = async (query: string): Promise<CreatorResult[]> => {
  if (env.useMocks) {
    if (query.toLowerCase().includes('broken')) {
      throw new Error('YouTube search failed (HTTP 502).');
    }
    return toChannelResults(youtubeSearch).filter((r) => mentionsAll(r, query));
  }
  let data: unknown;
  try {
    ({ data } = await api.post<unknown>('search-youtube', { query }));
  } catch (error) {
    throw toApiError(error);
  }
  return toChannelResults(data);
};

// The show a podcast page link names, e.g. podcasts.apple.com/gb/podcast/1905-…/id1750784179.
const lookupApple = async (id: string): Promise<CreatorResult[]> => {
  if (env.useMocks) {
    const answer = { results: appleSearch.results.filter((r) => String(r.collectionId) === id) };
    return toPodcastResults(answer, MOCK_NOW);
  }
  const params = new URLSearchParams({ id, entity: 'podcast' });
  const res = await fetch(`${APPLE_LOOKUP}?${params}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Apple Podcasts answered HTTP ${res.status}.`);
  return toPodcastResults(await res.json(), new Date());
};

/** A creator a pasted link points to, named after the show itself. */
export type LinkedCreator = Omit<CreatorResult, 'foundVia'> & { foundVia: null };

/** The catalog clubs and leagues named in `text` as whole words, ignoring case. */
export const coversIn = (text: string, names: string[]): string[] =>
  names.filter((name) =>
    // Whole words, so "Inter" isn't found in "International".
    new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, 'iu').test(text),
  );

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** What a pasted link points to, as far as the link itself says. */
export type LinkKind =
  | { kind: 'apple'; id: string | null }
  /** An @handle, or an older /c/, /user/ or bare custom name such as /TheRedmenTV. */
  | { kind: 'youtube-name'; name: string }
  | { kind: 'youtube-channel'; id: string }
  /** A watch, youtu.be, shorts, live or embed link: its channel is the creator. */
  | { kind: 'youtube-video'; url: string }
  /** Any other YouTube page, such as a playlist or search: not a creator. */
  | { kind: 'youtube-other' }
  /** Anything else, YouTube's own channel feeds included: read as an RSS or Atom feed. */
  | { kind: 'feed' };

// First path segments of YouTube pages that aren't a channel's custom name.
const YOUTUBE_PAGES = new Set([
  'watch',
  'shorts',
  'live',
  'embed',
  'feeds',
  'feed',
  'playlist',
  'results',
  'hashtag',
  'gaming',
  'premium',
  'account',
]);

/**
 * Sorts a pasted link by what it points to. YouTube channel pages are never read as feeds: their
 * HTML runs to megabytes and holds no RSS.
 */
export const classifyLink = (link: URL): LinkKind => {
  const host = link.hostname.replace(/^(www|m)\./, '');
  const [first = '', second = ''] = link.pathname.split('/').filter(Boolean);
  if (host === 'podcasts.apple.com') {
    return { kind: 'apple', id: /\/id(\d+)/.exec(link.pathname)?.[1] ?? null };
  }
  if (host === 'youtu.be') {
    return first ? { kind: 'youtube-video', url: link.href } : { kind: 'youtube-other' };
  }
  if (host !== 'youtube.com') return { kind: 'feed' };
  if (first === 'feeds') return { kind: 'feed' };
  if (first === 'watch' && link.searchParams.get('v')) {
    return { kind: 'youtube-video', url: link.href };
  }
  if (['shorts', 'live', 'embed'].includes(first) && second) {
    return { kind: 'youtube-video', url: link.href };
  }
  if (first === 'channel' && /^UC[\w-]+$/.test(second))
    return { kind: 'youtube-channel', id: second };
  if ((first === 'c' || first === 'user') && second) return { kind: 'youtube-name', name: second };
  if (first.startsWith('@') && first.length > 1)
    return { kind: 'youtube-name', name: first.slice(1) };
  if (/^[\w.-]+$/.test(first) && !YOUTUBE_PAGES.has(first.toLowerCase())) {
    return { kind: 'youtube-name', name: first };
  }
  return { kind: 'youtube-other' };
};

// "The Redmen TV", "@theredmentv" and "TheRedmenTV" all read "theredmentv".
const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// The channel a custom name or handle belongs to, among search-youtube's soccer channels.
const findYouTubeName = async (name: string): Promise<CreatorResult | undefined> => {
  const wanted = simplify(name);
  return (await searchYouTube(name)).find(
    (r) => simplify(r.handle ?? '') === wanted || simplify(r.name) === wanted,
  );
};

// YouTube's oEmbed names no channel for a live or upcoming stream, nor for a private video.
const NO_VIDEO_CHANNEL =
  'YouTube doesn’t say whose channel that video is on (live streams don’t). Paste the channel’s link instead.';

// The channel page a video belongs to, from YouTube's oEmbed answer.
const videoChannel = async (url: string): Promise<string> => {
  let answer: unknown = youtubeOembed;
  if (!env.useMocks) {
    const params = new URLSearchParams({ url, format: 'json' });
    const res = await fetch(`${YOUTUBE_OEMBED}?${params}`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(NO_VIDEO_CHANNEL);
    answer = await res.json();
  }
  const parsed = z.object({ author_url: z.url({ protocol: /^https?$/ }) }).safeParse(answer);
  if (!parsed.success) throw new Error(NO_VIDEO_CHANNEL);
  return parsed.data.author_url;
};

const NOT_A_CHANNEL = 'Couldn’t find an active soccer channel at that YouTube link.';

/**
 * Finds soccer podcasts and YouTube channels for "Find people and shows". Apple's podcast search
 * answers browsers directly with no key. YouTube's needs one, so the search-youtube Edge Function
 * asks it. On mocks, both read seed JSON, and a search containing "broken" fails YouTube's half.
 */
export const creatorSearchService = {
  /**
   * The show a pasted link points to, named the way its directory or feed names it: an Apple
   * Podcasts page, a YouTube channel (@handle or /channel/ id), or else any RSS or Atom feed, read
   * through read-feed. Apple and YouTube links must be active soccer shows, as in search. Throws
   * a message for the user when the link can't be resolved.
   */
  async resolveLink(url: string): Promise<LinkedCreator> {
    const link = new URL(url);
    let found = classifyLink(link);
    // A video's creator is its channel.
    if (found.kind === 'youtube-video')
      found = classifyLink(new URL(await videoChannel(found.url)));

    switch (found.kind) {
      case 'apple': {
        const [show] = found.id ? await lookupApple(found.id) : [];
        if (!show)
          throw new Error('Couldn’t find an active soccer podcast at that Apple Podcasts link.');
        return { ...show, foundVia: null };
      }
      case 'youtube-name': {
        const channel = await findYouTubeName(found.name);
        if (!channel) throw new Error(NOT_A_CHANNEL);
        return { ...channel, foundVia: null };
      }
      case 'youtube-video':
      case 'youtube-other':
        throw new Error('That YouTube link isn’t a channel or a video.');
      case 'youtube-channel':
      case 'feed': {
        // A channel id names its small RSS feed, read like any other.
        const feedUrl =
          found.kind === 'youtube-channel'
            ? `https://www.youtube.com/feeds/videos.xml?channel_id=${found.id}`
            : link.href;
        const feed = await customFeedsService.check(feedUrl);
        const isYouTube = new URL(feedUrl).hostname.endsWith('youtube.com');
        return {
          feedUrl,
          // A feed with no title of its own is named after its site.
          name: feed.title ?? link.hostname.replace(/^www\./, ''),
          platform: isYouTube ? 'youtube' : 'podcast',
          handle: null,
          about: null,
          stat: null,
          freshness: null,
          foundVia: null,
        };
      }
    }
  },

  /**
   * Searches both directories at once. When one fails, `failed` names it and the other's results
   * stand. Throws, with YouTube's message, when both fail.
   */
  async search(query: string): Promise<CreatorSearchAnswer> {
    const [apple, youtube] = await Promise.allSettled([searchApple(query), searchYouTube(query)]);
    if (apple.status === 'rejected' && youtube.status === 'rejected') {
      throw youtube.reason instanceof Error
        ? youtube.reason
        : new Error('Couldn’t search right now.');
    }
    const found = [
      ...(apple.status === 'fulfilled' ? apple.value : []),
      ...(youtube.status === 'fulfilled' ? youtube.value : []),
    ];
    return {
      // A show listed twice is shown once.
      results: found.filter((r, i) => found.findIndex((o) => o.feedUrl === r.feedUrl) === i),
      failed: [
        ...(apple.status === 'rejected' ? (['Apple Podcasts'] as const) : []),
        ...(youtube.status === 'rejected' ? (['YouTube'] as const) : []),
      ],
    };
  },
};
