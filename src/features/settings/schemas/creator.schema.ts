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

/** A journalist, creator or show the user can follow (camelCase). Services parse every row with this. */
export const creatorSchema = z.object({
  id: z.string().min(1),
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
  /** The directory they were found in, e.g. "Podcast Index". Non-null ones show up in search. */
  foundVia: z.string().min(1).nullable(),
  /** Names of the clubs and leagues they cover. */
  covers: z.array(z.string().min(1)),
  /** Offered as a suggestion under "You follow". */
  suggested: z.boolean(),
  /** Null when not followed. */
  followedAt: z.iso.datetime({ offset: true }).nullable(),
});

/** A local user's creator follow, as a guest keeps it in this browser (a `user_creators` row's columns). */
export const localCreatorFollowSchema = z.object({
  creator_id: z.string().min(1),
  followed_at: z.iso.datetime({ offset: true }),
});
