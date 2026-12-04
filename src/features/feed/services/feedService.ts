import { env } from '@/config/env';
import { isGuest } from '@/features/auth';
import {
  type CustomFeed,
  type CustomFeedStory,
  type NewsSource,
  newsSourcesService,
} from '@/features/settings';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import storyRows from '../mocks/stories.json';
import { storySchema } from '../schemas/story.schema';
import type { FeedPage, FeedQuery, Story } from '../types/feed.types';

/** A `stories` table row, as the mock JSON and a guest's query hold it. */
export type StoryTableRow = Database['public']['Tables']['stories']['Row'];

/** A `my_stories` row: a story from a source the user lists and has on, with their rating. */
export type StoryRow = Database['public']['Views']['my_stories']['Row'];

/** Stories in the first page of the feed. */
export const FEED_PAGE_SIZE = 10;

/** Stories each Load more adds. */
export const FEED_MORE_SIZE = 8;

const pageSize = (offset: number) => (offset === 0 ? FEED_PAGE_SIZE : FEED_MORE_SIZE);

/** Maps a `my_stories` row (snake_case) to a parsed app `Story` (camelCase). */
export const toStory = (row: StoryRow): Story => {
  return storySchema.parse({
    id: row.id,
    publishedAt: row.published_at,
    type: row.type,
    headline: row.headline,
    url: row.url,
    club: row.club,
    competition: row.competition,
    source: { name: row.source_name, rating: row.source_rating },
  });
};

/**
 * What the `my_stories` view does, for mocks and guests: keeps stories from sources the user
 * lists and has switched on, named and rated the user's way.
 */
export const toMyStories = (rows: StoryTableRow[], sources: NewsSource[]): StoryRow[] =>
  rows.flatMap((row) => {
    const source = sources.find((s) => s.id === row.source_id);
    if (!source?.addedAt || !source.enabled) return [];
    return [{ ...row, source_name: source.name, source_rating: source.rating }];
  });

/** Whether any of `fields` contains `search`, ignoring case. An empty search matches everything. */
const matchesSearch = (search: string, fields: ReadonlyArray<string | null>) => {
  const term = search.toLowerCase();
  return term === '' || fields.some((field) => field?.toLowerCase().includes(term));
};

/** Whether `publishedAt` falls in the query's date range: at or after `since`, before `before`. */
const inDateRange = (publishedAt: string, query: FeedQuery) => {
  const at = Date.parse(publishedAt);
  return (
    (query.since === null || at >= Date.parse(query.since)) &&
    (query.before === null || at < Date.parse(query.before))
  );
};

/**
 * One of the user's own feeds' or followed creators' stories as parsed feed stories, under the
 * feed's name and rating, kept to the query's type, clubs and leagues, search and dates, and none
 * at all when the query leaves out the feed's name, as a server page is.
 */
export const toOwnStories = (
  feed: Pick<CustomFeed, 'id' | 'name' | 'rating'>,
  rows: CustomFeedStory[],
  query: FeedQuery,
): Story[] =>
  query.excludedSources.includes(feed.name)
    ? []
    : rows
        .filter((row) => query.type === 'all' || row.type === query.type)
        .filter((row) => query.about.includes(row.club) || query.about.includes(row.competition))
        .filter((row) =>
          matchesSearch(query.search, [row.headline, feed.name, row.club, row.competition]),
        )
        .filter((row) => inDateRange(row.publishedAt, query))
        .map((row) =>
          storySchema.parse({
            ...row,
            id: `${feed.id}:${row.url}`,
            source: { name: feed.name, rating: feed.rating },
          }),
        );

const toPage = (rows: StoryRow[], total: number, offset: number): FeedPage => {
  const next = offset + rows.length;
  return { stories: rows.map(toStory), total, nextOffset: next < total ? next : null };
};

const EMPTY_PAGE: FeedPage = { stories: [], total: 0, nextOffset: null };

const getMockPage = async (query: FeedQuery, offset: number): Promise<FeedPage> => {
  const sources = await newsSourcesService.getSources();
  // Sorted as table rows, whose dates can't be null, before becoming view rows.
  const sorted = (storyRows as StoryTableRow[]).toSorted((a, b) =>
    query.sort === 'newest'
      ? b.published_at.localeCompare(a.published_at)
      : a.published_at.localeCompare(b.published_at),
  );
  const matching = toMyStories(sorted, sources)
    .filter((row) => query.type === 'all' || row.type === query.type)
    .filter((row) =>
      [row.club, row.competition].some((name) => name !== null && query.about.includes(name)),
    )
    .filter((row) =>
      matchesSearch(query.search, [row.headline, row.source_name, row.club, row.competition]),
    )
    .filter((row) => row.published_at !== null && inDateRange(row.published_at, query))
    .filter((row) => !query.excludedSources.includes(row.source_name ?? ''));
  return toPage(matching.slice(offset, offset + pageSize(offset)), matching.length, offset);
};

/** Values for a PostgREST `in` list. PostgREST needs values with spaces or commas double-quoted. */
const quoted = (values: readonly string[]) =>
  values.map((value) => `"${value.replaceAll('"', '\\"')}"`).join(',');

/** A PostgREST or-filter for stories about any of `about`, or played in any of them. */
const aboutFilter = (about: readonly string[]) =>
  `club.in.(${quoted(about)}),competition.in.(${quoted(about)})`;

/**
 * A PostgREST or-filter for rows whose `columns` contain `search`, any case. The value is quoted,
 * so commas and brackets stay literal. The LIKE wildcards % and * and the quote's own \ and " turn
 * into _, which matches any one character.
 */
const searchFilter = (search: string, columns: readonly string[]) => {
  const pattern = `"*${search.replace(/[%*\\"]/g, '_')}*"`;
  return columns.map((column) => `${column}.ilike.${pattern}`).join(',');
};

/** A guest's feed: what `my_stories` does, with the guest's list from this browser. */
const getGuestPage = async (query: FeedQuery, offset: number): Promise<FeedPage> => {
  const sources = (await newsSourcesService.getSources()).filter((s) => s.addedAt && s.enabled);
  const ids = sources.filter((s) => !query.excludedSources.includes(s.name)).map((s) => s.id);
  if (ids.length === 0) return EMPTY_PAGE;

  // shortcut: the source ids travel in the URL, which tops out around a few hundred ids. Move the
  // filter into an RPC that takes the ids in its body if guests can list that many sources.
  let request = supabase
    .from('stories')
    .select('*', { count: 'exact' })
    .in('source_id', ids)
    .or(aboutFilter(query.about));
  if (query.type !== 'all') request = request.eq('type', query.type);
  if (query.since) request = request.gte('published_at', query.since);
  if (query.before) request = request.lt('published_at', query.before);
  if (query.search) {
    // Source names live in this browser's list, so a name match becomes its sources' ids.
    const named = sources.filter((s) => matchesSearch(query.search, [s.name])).map((s) => s.id);
    const bySource = named.length > 0 ? `,source_id.in.(${quoted(named)})` : '';
    request = request.or(
      searchFilter(query.search, ['headline', 'club', 'competition']) + bySource,
    );
  }
  const { data, error, count } = await request
    .order('published_at', { ascending: query.sort === 'oldest' })
    .range(offset, offset + pageSize(offset) - 1);
  if (error) throw error;
  return toPage(toMyStories(data, sources), count ?? data.length, offset);
};

/**
 * Reads the user's feed: the admin's from Supabase's `my_stories`, a guest's from `stories` with
 * their list from this browser, or from mocks when `VITE_USE_MOCKS=true`.
 */
export const feedService = {
  /**
   * Returns one page of stories from the sources the user has on, for `query`: its type, in its
   * order, matching its search, date range and sources, about the clubs and leagues it names or
   * played in them (the one picked in the Following rail, or everything the user follows). An
   * empty `about` is an empty feed.
   */
  async getStories(query: FeedQuery, offset: number): Promise<FeedPage> {
    if (query.about.length === 0) return EMPTY_PAGE;
    if (env.useMocks) return getMockPage(query, offset);
    if (isGuest()) return getGuestPage(query, offset);

    let request = supabase
      .from('my_stories')
      .select('*', { count: 'exact' })
      .or(aboutFilter(query.about));
    if (query.type !== 'all') request = request.eq('type', query.type);
    if (query.since) request = request.gte('published_at', query.since);
    if (query.before) request = request.lt('published_at', query.before);
    if (query.excludedSources.length > 0) {
      request = request.not('source_name', 'in', `(${quoted(query.excludedSources)})`);
    }
    if (query.search) {
      request = request.or(
        searchFilter(query.search, ['headline', 'source_name', 'club', 'competition']),
      );
    }
    const { data, error, count } = await request
      .order('published_at', { ascending: query.sort === 'oldest' })
      .range(offset, offset + pageSize(offset) - 1);
    if (error) throw error;
    return toPage(data, count ?? data.length, offset);
  },
};
