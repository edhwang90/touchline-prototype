// Finds soccer channels with the YouTube Data API v3: search.list for channels (100 quota units),
// then channels.list for their topics and subscriber counts (1 unit). Pure apart from the fetch
// it's handed, so the tests stub it.

/** A soccer channel found by search: what the app shows, and the feed Home reads for it. */
export interface Channel {
  id: string;
  title: string;
  /** May be empty. */
  description: string;
  /** e.g. "@theredmentv", or null when the channel has none. */
  handle: string | null;
  /** Null when the channel hides its count. */
  subscribers: number | null;
  feed_url: string;
}

/** A failed search, with the status code and message the app is given. */
export class SearchError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** What a search uses to reach YouTube. Tests swap it. */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const API = 'https://www.googleapis.com/youtube/v3';
const SOCCER_TOPIC = 'https://en.wikipedia.org/wiki/Association_football';
// Below this, measured on a real search, channels are abandoned or not really about soccer.
const MIN_SUBSCRIBERS = 1_000;
const QUOTA_REASONS = ['quotaExceeded', 'dailyLimitExceeded'];

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const records = (value: unknown): Json[] => (Array.isArray(value) ? value.filter(isRecord) : []);
const field = (value: unknown, key: string): unknown => (isRecord(value) ? value[key] : undefined);
const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

// The URL holds the key, so callers never log or return it, or an error that may quote it.
const get = async (path: string, params: Record<string, string>, key: string, fetch: Fetch) => {
  const url = `${API}/${path}?${new URLSearchParams({ ...params, key })}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  const body: unknown = await res.json().catch(() => null);
  if (res.ok) return body;
  const reasons = records(field(field(body, 'error'), 'errors')).map((e) => e.reason);
  if (reasons.some((reason) => QUOTA_REASONS.includes(String(reason)))) {
    throw new SearchError(503, "YouTube search has reached today's limit. Try again tomorrow.");
  }
  throw new SearchError(502, `YouTube search failed (HTTP ${res.status}).`);
};

/**
 * The soccer channels in a channels.list answer, in the order of `ids` (search order). Drops
 * channels without the Association football topic, auto-generated " - Topic" channels, and
 * channels showing fewer than 1,000 subscribers. A hidden count keeps the channel.
 */
export const toChannels = (ids: string[], answer: unknown): Channel[] => {
  const items = records(field(answer, 'items'));
  return ids.flatMap((id) => {
    const item = items.find((i) => i.id === id);
    const title = text(field(item?.snippet, 'title'))?.trim();
    const topics = field(item?.topicDetails, 'topicCategories');
    if (!item || !title || title.endsWith(' - Topic')) return [];
    if (!Array.isArray(topics) || !topics.includes(SOCCER_TOPIC)) return [];
    // Counts are strings in the API.
    const count =
      field(item.statistics, 'hiddenSubscriberCount') === true
        ? null
        : text(field(item.statistics, 'subscriberCount'));
    const subscribers = count !== null && /^\d+$/.test(count) ? Number(count) : null;
    if (subscribers !== null && subscribers < MIN_SUBSCRIBERS) return [];
    return [
      {
        id,
        title,
        description: text(field(item.snippet, 'description')) ?? '',
        handle: text(field(item.snippet, 'customUrl')) || null,
        subscribers,
        feed_url: `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(id)}`,
      },
    ];
  });
};

/**
 * Up to 25 soccer channels matching `query`, best match first. Throws a SearchError when YouTube
 * refuses (its daily quota, or any other error status), and lets a network failure through.
 */
export const searchChannels = async (
  query: string,
  key: string,
  fetch: Fetch = (url, init) => globalThis.fetch(url, init),
): Promise<Channel[]> => {
  const found = await get(
    'search',
    { part: 'snippet', type: 'channel', maxResults: '25', q: query },
    key,
    fetch,
  );
  const ids = records(field(found, 'items'))
    .map((item) => text(field(item.id, 'channelId')))
    .filter((id): id is string => id !== null);
  if (ids.length === 0) return [];
  const details = await get(
    'channels',
    { part: 'snippet,statistics,topicDetails', id: ids.join(',') },
    key,
    fetch,
  );
  return toChannels(ids, details);
};
