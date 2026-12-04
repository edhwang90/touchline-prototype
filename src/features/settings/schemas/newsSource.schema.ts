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

/** One of the user's own RSS or Atom feeds, kept in their browser rather than the catalog. */
export const customFeedSchema = z.object({
  /** "custom:" and a random UUID, so it can't clash with a catalog source's id. */
  id: z.string().startsWith('custom:'),
  /** The feed's URL, as the browser normalises it. */
  url: z.url({ protocol: /^https?$/ }),
  /** What the user typed, else the feed's own title, else its host. */
  name: z.string().min(1),
  /** What kind of outlet it is, picked when it's added. Null for a feed saved before feeds had one. */
  kind: z.enum(SOURCE_KINDS).nullable().default(null),
  /** The user's reliability rating, 1–5. */
  rating: z.number().int().min(1).max(5),
  enabled: z.boolean(),
  addedAt: z.iso.datetime({ offset: true }),
});

const count = z.number().int().nonnegative();

/**
 * What the read-feed Edge Function answers for a feed, mapped to camelCase: its title, the stories
 * that name a club or league in the catalog, and how many recent items it skipped for naming none.
 */
export const feedCheckSchema = z
  .object({
    title: z.string().min(1).nullable(),
    stories: z.array(
      z.object({
        published_at: z.iso.datetime({ offset: true }),
        type: z.enum(['news', 'transfer', 'rumor']),
        headline: z.string().min(1),
        url: z.url({ protocol: /^https?$/ }),
        club: z.string().min(1),
        competition: z.string().min(1),
      }),
    ),
    skipped: z.object({ untagged: count }),
  })
  .transform(({ title, stories, skipped }) => ({
    title,
    stories: stories.map(({ published_at, ...story }) => ({ ...story, publishedAt: published_at })),
    skipped,
  }));
