import type { z } from 'zod';
import type { storySchema } from '../schemas/story.schema';

/** A feed story: news, a transfer or a rumor. */
export type Story = z.infer<typeof storySchema>;

/** Kind of story. */
export type StoryType = Story['type'];

/** Feed filter: one story type, or everything. */
export type FeedFilter = StoryType | 'all';

/** Feed order by publish time. */
export type FeedSort = 'newest' | 'oldest';

/** Which stories the Home feed shows, and in what order. */
export interface FeedQuery {
  type: FeedFilter;
  /** The clubs and leagues a story must be about or played in. Empty shows nothing. */
  about: readonly string[];
  sort: FeedSort;
  /** Text the headline, source, club or league must contain, any case. Empty matches all. */
  search: string;
  /** Earliest publish time shown, an ISO instant, or null for no limit. */
  since: string | null;
  /** Publish time every story shown is before, an ISO instant, or null for no limit. */
  before: string | null;
  /** Source names whose stories don't show, as story rows name them. Empty shows every source. */
  excludedSources: readonly string[];
}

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
  /** The one club or league the Following rail narrows the feed to, or null when it shows more. */
  scope: string | null;
  /** The rail hides every club and league the user follows, so the feed has nothing to show. */
  allHidden: boolean;
  /** A type, search, date range or source narrows the feed: what Clear filters would undo. */
  filtered: boolean;
  status: 'loading' | 'error' | 'ready';
  hasMore: boolean;
  /** How many stories the next Load more adds. */
  nextCount: number;
  isLoadingMore: boolean;
  /** Index of the first story the last Load more added, so those can be highlighted; null before one. */
  freshFrom: number | null;
  loadMore: () => void;
  retry: () => void;
}
