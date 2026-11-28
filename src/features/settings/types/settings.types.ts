import type { z } from 'zod';
import type { Crest } from '@/features/following';
import type { creatorSchema } from '../schemas/creator.schema';
import type { newsSourceSchema } from '../schemas/newsSource.schema';

/** An RSS or Atom feed Touchline reads, listed or suggested. */
export type NewsSource = z.infer<typeof newsSourceSchema>;

/** The columns of a news source the app changes. Every change sends all three. */
export type NewsSourcePatch = Pick<NewsSource, 'enabled' | 'rating' | 'addedAt'>;

/** A journalist, creator or show, followed or not. */
export type Creator = z.infer<typeof creatorSchema>;

/** Where a creator publishes. */
export type CreatorPlatform = Creator['platform'];

/** Find people and shows: the search box and the filters on its results. */
export interface Discovery {
  query: string;
  /** Results show once the user has searched, until Clear. */
  searched: boolean;
  platform: CreatorPlatform | 'all';
  /** The club or league picked under "Narrow to", or null for everything followed. */
  club: string | null;
}

/** A club or league named on a source or creator, with its crest when it's in the catalog. */
export interface CoverTag {
  name: string;
  crest: Crest | null;
}
