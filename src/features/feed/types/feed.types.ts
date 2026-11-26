import type { z } from 'zod';
import type { storySchema } from '../schemas/story.schema';

/** A feed story: news, a transfer or a rumour. */
export type Story = z.infer<typeof storySchema>;

/** Kind of story. */
export type StoryType = Story['type'];

/** Feed filter: one story type, or everything. */
export type FeedFilter = StoryType | 'all';

/** One page of the feed, as returned by the feed service. */
export interface FeedPage {
  stories: Story[];
  /** Total stories for this filter, across all pages. */
  total: number;
  /** Offset of the next page, or null when this is the last one. */
  nextOffset: number | null;
}

/** Everything the feed UI needs, as returned by `useFeed`. */
export interface FeedState {
  stories: Story[];
  total: number;
  /** The club or league picked in the Following rail, or null for Everything. */
  scope: string | null;
  status: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  /** How many stories the next Load more adds. */
  nextCount: number;
  isLoadingMore: boolean;
  loadMore: () => void;
  retry: () => void;
}
