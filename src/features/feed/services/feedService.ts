import { env } from '@/config/env';
import { isGuest } from '@/features/auth';
import { type NewsSource, newsSourcesService } from '@/features/settings';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import storyRows from '../mocks/stories.json';
import { storySchema } from '../schemas/story.schema';
import type { FeedFilter, FeedPage, Story } from '../types/feed.types';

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

const toPage = (rows: StoryRow[], total: number, offset: number): FeedPage => {
  const next = offset + rows.length;
  return { stories: rows.map(toStory), total, nextOffset: next < total ? next : null };
};

const getMockPage = async (
  filter: FeedFilter,
  scope: string | null,
  offset: number,
): Promise<FeedPage> => {
  const sources = await newsSourcesService.getSources();
  // Newest first. Sorted as table rows, whose dates can't be null, before becoming view rows.
  const newestFirst = (storyRows as StoryTableRow[]).toSorted((a, b) =>
    b.published_at.localeCompare(a.published_at),
  );
  const matching = toMyStories(newestFirst, sources)
    .filter((row) => filter === 'all' || row.type === filter)
    .filter((row) => !scope || row.club === scope || row.competition === scope);
  return toPage(matching.slice(offset, offset + pageSize(offset)), matching.length, offset);
};

/** A PostgREST or-filter for stories about `scope` or played in it. */
const scopeFilter = (scope: string) => {
  // PostgREST or-filters need values with spaces or commas double-quoted.
  const quoted = `"${scope.replaceAll('"', '\\"')}"`;
  return `club.eq.${quoted},competition.eq.${quoted}`;
};

/** A guest's feed: what `my_stories` does, with the guest's list from this browser. */
const getGuestPage = async (
  filter: FeedFilter,
  scope: string | null,
  offset: number,
): Promise<FeedPage> => {
  const sources = await newsSourcesService.getSources();
  const ids = sources.filter((s) => s.addedAt && s.enabled).map((s) => s.id);
  if (ids.length === 0) return { stories: [], total: 0, nextOffset: null };

  // shortcut: the source ids travel in the URL, which tops out around a few hundred ids. Move the
  // filter into an RPC that takes the ids in its body if guests can list that many sources.
  let query = supabase.from('stories').select('*', { count: 'exact' }).in('source_id', ids);
  if (filter !== 'all') query = query.eq('type', filter);
  if (scope) query = query.or(scopeFilter(scope));
  const { data, error, count } = await query
    .order('published_at', { ascending: false })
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
   * Returns one page of stories, newest first, from the sources the user has on.
   * `scope` is a club or league name from the Following rail: stories about it or played in it.
   */
  async getStories(filter: FeedFilter, scope: string | null, offset: number): Promise<FeedPage> {
    if (env.useMocks) return getMockPage(filter, scope, offset);
    if (isGuest()) return getGuestPage(filter, scope, offset);

    let query = supabase.from('my_stories').select('*', { count: 'exact' });
    if (filter !== 'all') query = query.eq('type', filter);
    if (scope) query = query.or(scopeFilter(scope));
    const { data, error, count } = await query
      .order('published_at', { ascending: false })
      .range(offset, offset + pageSize(offset) - 1);
    if (error) throw error;
    return toPage(data, count ?? data.length, offset);
  },
};
