import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import storyRows from '../mocks/stories.json';
import { storySchema } from '../schemas/story.schema';
import type { FeedFilter, FeedPage, Story } from '../types/feed.types';

type StoryRow = Database['public']['Tables']['stories']['Row'];

/** Stories per page in the feed. */
export const FEED_PAGE_SIZE = 10;

const mockRows = storyRows as StoryRow[];

/** Maps a `stories` row (snake_case) to a parsed app `Story` (camelCase). */
export function toStory(row: StoryRow): Story {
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
}

function toPage(rows: StoryRow[], total: number, offset: number): FeedPage {
  const next = offset + rows.length;
  return { stories: rows.map(toStory), total, nextOffset: next < total ? next : null };
}

function getMockPage(filter: FeedFilter, offset: number): FeedPage {
  const matching = mockRows
    .filter((row) => filter === 'all' || row.type === filter)
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
  return toPage(matching.slice(offset, offset + FEED_PAGE_SIZE), matching.length, offset);
}

/** Reads feed stories from Supabase, or from mocks when `VITE_USE_MOCKS=true`. */
export const feedService = {
  /** Returns one page of stories for a filter, newest first. */
  async getStories(filter: FeedFilter, offset: number): Promise<FeedPage> {
    if (env.useMocks) return getMockPage(filter, offset);

    const base = supabase.from('stories').select('*', { count: 'exact' });
    const filtered = filter === 'all' ? base : base.eq('type', filter);
    const { data, error, count } = await filtered
      .order('published_at', { ascending: false })
      .range(offset, offset + FEED_PAGE_SIZE - 1);
    if (error) throw error;
    return toPage(data, count ?? data.length, offset);
  },
};
