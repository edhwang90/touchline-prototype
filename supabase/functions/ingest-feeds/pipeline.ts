// Turns one feed's items into stories rows. Pure: index.ts does the fetching and writing.
import { classify, type StoryType } from './classify.ts';
import type { FeedItem } from './feed.ts';
import type { Tag } from './tagger.ts';

/** A `news_sources` row, as ingest-feeds needs it. */
export interface Source {
  id: string;
  name: string;
  url: string;
}

/** A `stories` row, ready to insert. */
export interface StoryRow {
  published_at: string;
  type: StoryType;
  headline: string;
  url: string;
  club: string;
  competition: string;
  source_id: string;
}

/** Why a feed item didn't become a story. */
export type SkipReason = 'no_link' | 'no_title' | 'too_old' | 'untagged';

/** The stories built from one feed, and how many of its items were skipped for each reason. */
export interface FeedStories {
  rows: StoryRow[];
  skipped: Record<SkipReason, number>;
}

/** A story built from a feed item: a `stories` row without its source. */
export type FeedStory = Omit<StoryRow, 'source_id'>;

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Builds the stories for one feed's items. Skips items with no link or title, items older than
 * 30 days, and items the tagger can't tag. An item with no date, a date that doesn't parse, or a
 * date in the future is published `now`.
 */
export const toStories = (
  items: FeedItem[],
  tag: (item: FeedItem) => Tag | null,
  now: Date,
): { stories: FeedStory[]; skipped: Record<SkipReason, number> } => {
  const skipped: Record<SkipReason, number> = { no_link: 0, no_title: 0, too_old: 0, untagged: 0 };
  const stories: FeedStory[] = [];
  for (const item of items) {
    if (!item.url) {
      skipped.no_link++;
      continue;
    }
    if (!item.title) {
      skipped.no_title++;
      continue;
    }
    const dated = Date.parse(item.publishedAt ?? '');
    const published = Number.isNaN(dated) ? now.getTime() : Math.min(dated, now.getTime());
    if (published < now.getTime() - MAX_AGE_MS) {
      skipped.too_old++;
      continue;
    }
    const storyTag = tag(item);
    if (!storyTag) {
      skipped.untagged++;
      continue;
    }
    stories.push({
      published_at: new Date(published).toISOString(),
      type: classify(item),
      headline: item.title,
      url: item.url,
      club: storyTag.club,
      competition: storyTag.competition,
    });
  }
  return { stories, skipped };
};

/** Builds the stories rows for one source's feed items, skipping the items `toStories` skips. */
export const toStoryRows = (
  items: FeedItem[],
  source: Source,
  tag: (item: FeedItem) => Tag | null,
  now: Date,
): FeedStories => {
  const { stories, skipped } = toStories(items, tag, now);
  return { rows: stories.map((story) => ({ ...story, source_id: source.id })), skipped };
};

/** Narrows `news_sources` rows read from the database into sources. */
export const parseSources = (rows: unknown): Source[] => {
  if (!Array.isArray(rows)) throw new Error('news_sources: expected rows');
  return rows.map((row: unknown) => {
    const { id, name, url } = (row ?? {}) as Record<string, unknown>;
    if (typeof id !== 'string' || typeof name !== 'string' || typeof url !== 'string') {
      throw new Error(`news_sources: unexpected row ${JSON.stringify(row)}`);
    }
    return { id, name, url };
  });
};
