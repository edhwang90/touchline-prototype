import { z } from 'zod';

/** What kind of outlet a news source is. */
export const SOURCE_KINDS = [
  'Club',
  'League',
  'Newspaper',
  'Blog',
  'Aggregator',
  'Agency',
] as const;

/** An RSS or Atom feed Touchline reads (camelCase). Services parse every row with this. */
export const newsSourceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Null for a feed added by URL that hasn't been classified yet. */
  kind: z.enum(SOURCE_KINDS).nullable(),
  url: z.url({ protocol: /^https?$/ }),
  /** Names of the clubs and leagues it covers. */
  covers: z.array(z.string().min(1)),
  enabled: z.boolean(),
  /** The user's reliability rating, 1–5. */
  rating: z.number().int().min(1).max(5),
  /** Null until ingest-feeds has read it since it was added. */
  storiesThisMonth: z.number().int().nonnegative().nullable(),
  /** Why it's suggested, e.g. "Covers Liverpool". Null when it isn't a suggestion. */
  suggestionReason: z.string().min(1).nullable(),
  /** Null when it isn't in the user's list. */
  addedAt: z.iso.datetime({ offset: true }).nullable(),
});

/** A source in a local user's list, as a guest keeps it in this browser (a `user_sources` row's columns). */
export const localSourceSchema = z.object({
  source_id: z.string().min(1),
  enabled: z.boolean(),
  rating: z.number().int().min(1).max(5),
  added_at: z.iso.datetime({ offset: true }),
});
