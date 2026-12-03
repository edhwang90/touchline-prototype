import { z } from 'zod';

/** Where a journalist or creator publishes. */
export const CREATOR_PLATFORMS = [
  'bluesky',
  'mastodon',
  'youtube',
  'podcast',
  'newsletter',
  'x',
] as const;

/** Display names, the search tab name, and how Touchline reads each platform. */
export const PLATFORM = {
  bluesky: { label: 'Bluesky', tab: 'Bluesky', feedVia: 'via public feed' },
  mastodon: { label: 'Mastodon', tab: 'Mastodon', feedVia: 'via public feed' },
  youtube: { label: 'YouTube', tab: 'YouTube', feedVia: 'via channel RSS' },
  podcast: { label: 'Podcast', tab: 'Podcasts', feedVia: 'via RSS' },
  newsletter: { label: 'Newsletter', tab: 'Newsletters', feedVia: 'via RSS' },
  x: { label: 'X', tab: 'X', feedVia: 'needs API key' },
} as const satisfies Record<
  (typeof CREATOR_PLATFORMS)[number],
  { label: string; tab: string; feedVia: string }
>;

/** The platforms "Find people and shows" searches, in tab order: Apple Podcasts and YouTube. */
export const SEARCH_PLATFORMS = [
  'podcast',
  'youtube',
] as const satisfies readonly (typeof CREATOR_PLATFORMS)[number][];

const httpUrl = z.url({ protocol: /^https?$/ });

/** A creator's rating until someone picks stars: the catalog's default, as in creators.default_rating. */
export const CREATOR_DEFAULT_RATING = 3;

const rating = z.number().int().min(1).max(5);

/** A journalist, creator or show the user can follow (camelCase). Services parse every row with this. */
export const creatorSchema = z.object({
  id: z.string().min(1),
  /** catalog: a `creators` row anyone can follow. own: one the user follows in this browser only. */
  kind: z.enum(['catalog', 'own']),
  /** The podcast or channel feed Home reads, or null when there is none (Bluesky, X, …). */
  feedUrl: httpUrl.nullable(),
  name: z.string().min(1),
  initials: z.string().min(1).max(3),
  platform: z.enum(CREATOR_PLATFORMS),
  /** e.g. "@beatwriter.example" or "Tactics Weekly". */
  handle: z.string().min(1).nullable(),
  /** e.g. "Match analysis". */
  focus: z.string().min(1).nullable(),
  /** One line about them, shown in search results. */
  about: z.string().min(1).nullable(),
  /** e.g. "312 episodes" or "18K followers". */
  stat: z.string().min(1).nullable(),
  /** e.g. "New episode 2 days ago". */
  freshness: z.string().min(1).nullable(),
  /** The directory they were found in, e.g. "Apple Podcasts". Null for one added by link. */
  foundVia: z.string().min(1).nullable(),
  /** Names of the clubs and leagues they cover. */
  covers: z.array(z.string().min(1)),
  /** Offered as a suggestion under "You follow". */
  suggested: z.boolean(),
  /** Null when not followed. */
  followedAt: z.iso.datetime({ offset: true }).nullable(),
  /** Off pauses their stories on Home, as a news source's switch does. On when not followed. */
  enabled: z.boolean(),
  /** 1–5: the follower's own rating, else the catalog's default. Their stories show it on Home. */
  rating,
});

/**
 * A podcast or channel a standard user followed from search or by link, kept in this browser
 * (camelCase, like their own feeds). Being saved is being followed: removing it deletes it.
 */
export const ownCreatorSchema = z.object({
  /** "own:" and a random UUID, so it can't clash with a catalog creator's id. */
  id: z.string().startsWith('own:'),
  feedUrl: httpUrl,
  name: z.string().min(1),
  platform: z.enum(SEARCH_PLATFORMS),
  handle: z.string().min(1).nullable(),
  covers: z.array(z.string().min(1)),
  followedAt: z.iso.datetime({ offset: true }),
  // Defaults keep creators saved before switches and stars existed.
  enabled: z.boolean().default(true),
  rating: rating.default(CREATOR_DEFAULT_RATING),
});

/** A podcast or channel a directory search found, followed or not. */
export const creatorResultSchema = z.object({
  feedUrl: httpUrl,
  name: z.string().min(1),
  platform: z.enum(SEARCH_PLATFORMS),
  /** The podcast's author, or the channel's @handle. */
  handle: z.string().min(1).nullable(),
  /** The first line of a channel's description. Apple's search has none. */
  about: z.string().min(1).nullable(),
  /** e.g. "544 episodes" or "1.2M subscribers". */
  stat: z.string().min(1).nullable(),
  /** e.g. "New episode yesterday". */
  freshness: z.string().min(1).nullable(),
  foundVia: z.enum(['Apple Podcasts', 'YouTube']),
});

/** A local user's creator follow, as a guest keeps it in this browser (a `user_creators` row's columns). */
export const localCreatorFollowSchema = z.object({
  creator_id: z.string().min(1),
  followed_at: z.iso.datetime({ offset: true }),
  // Defaults keep follows saved before switches and stars existed.
  enabled: z.boolean().default(true),
  /** Null: the catalog's default rating. */
  rating: rating.nullable().default(null),
});
