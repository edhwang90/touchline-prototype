import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import storyRows from '../mocks/stories.json';
import { storySchema } from '../schemas/story.schema';
import type { FeedFilter, FeedPage, Story } from '../types/feed.types';

type StoryRow = Database['public']['Tables']['stories']['Row'];

/** Stories in the first page of the feed. */
export const FEED_PAGE_SIZE = 10;

/** Stories each Load more adds. */
export const FEED_MORE_SIZE = 8;

const pageSize = (offset: number) => (offset === 0 ? FEED_PAGE_SIZE : FEED_MORE_SIZE);

const mockRows = storyRows as StoryRow[];

/** Maps a `stories` row (snake_case) to a parsed app `Story` (camelCase). */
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

const toPage = (rows: StoryRow[], total: number, offset: number): FeedPage => {
  const next = offset + rows.length;
  return { stories: rows.map(toStory), total, nextOffset: next < total ? next : null };
};

const getMockPage = (filter: FeedFilter, scope: string | null, offset: number): FeedPage => {
  const matching = mockRows
    .filter((row) => filter === 'all' || row.type === filter)
    .filter((row) => !scope || row.club === scope || row.competition === scope)
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
  return toPage(matching.slice(offset, offset + pageSize(offset)), matching.length, offset);
};

/** Reads feed stories from Supabase, or from mocks when `VITE_USE_MOCKS=true`. */
export const feedService = {
  /**
   * Returns one page of stories, newest first.
   * `scope` is a club or league name from the Following rail: stories about it or played in it.
   */
  async getStories(filter: FeedFilter, scope: string | null, offset: number): Promise<FeedPage> {
    if (env.useMocks) return getMockPage(filter, scope, offset);

    let query = supabase.from('stories').select('*', { count: 'exact' });
    if (filter !== 'all') query = query.eq('type', filter);
    if (scope) {
      // PostgREST or-filters need values with spaces or commas double-quoted.
      const quoted = `"${scope.replaceAll('"', '\\"')}"`;
      query = query.or(`club.eq.${quoted},competition.eq.${quoted}`);
    }
    const { data, error, count } = await query
      .order('published_at', { ascending: false })
      .range(offset, offset + pageSize(offset) - 1);
    if (error) throw error;
    return toPage(data, count ?? data.length, offset);
  },
};
