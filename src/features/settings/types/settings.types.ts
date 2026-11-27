import type { z } from 'zod';
import type { Crest } from '@/features/following';
import type { creatorSchema } from '../schemas/creator.schema';
import type { newsSourceSchema } from '../schemas/newsSource.schema';
import type { scoresSettingsSchema } from '../schemas/scoresSettings.schema';

/** An RSS or Atom feed Touchline reads, listed or suggested. */
export type NewsSource = z.infer<typeof newsSourceSchema>;

/** The columns of a news source the app changes. Every change sends all three. */
export type NewsSourcePatch = Pick<NewsSource, 'enabled' | 'rating' | 'addedAt'>;

/** A journalist, creator or show, followed or not. */
export type Creator = z.infer<typeof creatorSchema>;

/** Where a creator publishes. */
export type CreatorPlatform = Creator['platform'];

/** The scores provider setup. */
export type ScoresSettings = z.infer<typeof scoresSettingsSchema>;

/** A scores provider poll-scores can call. */
export type ScoresProvider = NonNullable<ScoresSettings['provider']>;

/** A live refresh interval, in seconds. */
export type RefreshSeconds = ScoresSettings['refreshSeconds'];

/** The scores provider form while it's open. The key lives only here until it's saved. */
export interface ProviderDraft {
  /** Null until the user picks one: there is no default provider. */
  provider: ScoresProvider | null;
  /** Empty keeps the stored key. */
  key: string;
  refreshSeconds: RefreshSeconds;
}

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
