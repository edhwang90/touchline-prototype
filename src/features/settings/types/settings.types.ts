import type { z } from 'zod';
import type { Crest } from '@/features/following';
import type {
  creatorResultSchema,
  creatorSchema,
  ownCreatorSchema,
} from '../schemas/creator.schema';
import type {
  customFeedSchema,
  feedCheckSchema,
  newsSourceSchema,
} from '../schemas/newsSource.schema';

/** An RSS or Atom feed Touchline reads, listed or suggested. */
export type NewsSource = z.infer<typeof newsSourceSchema>;

/** The columns of a news source the app changes. Every change sends all three. */
export type NewsSourcePatch = Pick<NewsSource, 'enabled' | 'rating' | 'addedAt'>;

/** One of the user's own RSS or Atom feeds, kept in their browser. */
export type CustomFeed = z.infer<typeof customFeedSchema>;

/** What the user can change on one of their own feeds. */
export type CustomFeedPatch = Partial<Pick<CustomFeed, 'enabled' | 'rating' | 'name'>>;

/** What read-feed found in a feed: its title, its usable stories and what it skipped. */
export type FeedCheck = z.output<typeof feedCheckSchema>;

/** A story in one of the user's own feeds, about a club or league in the catalog. */
export type CustomFeedStory = FeedCheck['stories'][number];

/** A journalist, creator or show, followed or not. */
export type Creator = z.infer<typeof creatorSchema>;

/** Where a creator publishes. */
export type CreatorPlatform = Creator['platform'];

/** A podcast or channel a standard user follows in this browser only. */
export type OwnCreator = z.infer<typeof ownCreatorSchema>;

/** A podcast or channel found by searching Apple Podcasts or YouTube. */
export type CreatorResult = z.infer<typeof creatorResultSchema>;

/** A platform "Find people and shows" searches. */
export type SearchPlatform = CreatorResult['platform'];

/** Find people and shows: the search box and the filters on its results. */
export interface Discovery {
  query: string;
  /** The trimmed text last searched for. Results show while it's set, until Clear. */
  submitted: string | null;
  platform: SearchPlatform | 'all';
  /** The club or league picked under "Narrow to", or null for everything followed. */
  club: string | null;
}

/** A club or league named on a source or creator, with its crest when it's in the catalog. */
export interface CoverTag {
  name: string;
  crest: Crest | null;
}
