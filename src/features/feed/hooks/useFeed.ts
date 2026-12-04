import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useFollowTargets } from '@/features/following';
import {
  creatorsKeys,
  creatorsService,
  customFeedsKeys,
  customFeedsService,
} from '@/features/settings';
import { useDebounce } from '@/hooks';
import { useFeedFiltersStore } from '@/store';
import { FEED_MORE_SIZE, feedService, toOwnStories } from '../services/feedService';
import type { FeedQuery, FeedSort, FeedState, Story } from '../types/feed.types';
import { msToFeedRefresh } from './useFeedUpdated';

// How long typing in the search waits before the feed asks again.
const SEARCH_DEBOUNCE_MS = 300;

/** Query keys for the feed. */
export const feedKeys = {
  all: ['feed'] as const,
  list: (query: FeedQuery) => ['feed', query] as const,
  /** One of the user's own feeds, or a followed creator's, read through read-feed. */
  own: (url: string) => ['feed', 'own', url] as const,
};

// ingest-feeds reads the catalog every 15 minutes, so the user's own feeds are read as often.
const OWN_FEED_STALE_MS = 15 * 60 * 1000;

/**
 * Merges the server's loaded stories with the user's own feeds' stories, in `sort` order. An own
 * story whose URL a server story or an earlier own story already has is dropped: the server copy
 * wins. While the server has more pages, own stories that sort after its last loaded story wait,
 * so a later page never lands above what's shown. `ownTotal` counts every own story kept, shown or
 * waiting.
 */
export const mergeStories = (
  server: Story[],
  own: Story[],
  hasMore: boolean,
  sort: FeedSort = 'newest',
): { stories: Story[]; ownTotal: number } => {
  const seen = new Set(server.map((story) => story.url));
  const unique = own.filter((story) => {
    if (seen.has(story.url)) return false;
    seen.add(story.url);
    return true;
  });
  // Positive when `a` belongs below `b`.
  const order = (a: Story, b: Story) =>
    (Date.parse(a.publishedAt) - Date.parse(b.publishedAt)) * (sort === 'newest' ? -1 : 1);
  const last = hasMore ? server.at(-1) : undefined;
  const shown = last ? unique.filter((story) => order(story, last) <= 0) : unique;
  return {
    // A stable sort, so a server story stays above an own story published at the same time.
    stories: [...server, ...shown].sort(order),
    ownTotal: unique.length,
  };
};

/** Days of stories the feed keeps: the prune-stories job deletes stories older than this. */
export const STORY_DAYS = 14;

/**
 * The first and last days a date range can pick, as date inputs take them (YYYY-MM-DD, on the
 * device's calendar): the oldest day stories are kept for, and today. Nothing lies past either.
 */
export const selectableDays = (now: Date): { earliest: string; latest: string } => {
  // en-CA writes dates as YYYY-MM-DD.
  const day = (date: Date) =>
    new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(
      date,
    );
  const earliest = new Date(now);
  earliest.setDate(earliest.getDate() - STORY_DAYS);
  return { earliest: day(earliest), latest: day(now) };
};

/**
 * A date range's first and last days (YYYY-MM-DD, as date inputs give them; '' for open) as the
 * instants a story's publish time must fall between: midnight at the start of `from`, and midnight
 * after `to`, so the whole last day counts. Days are the device's, as story rows show them.
 */
export const toDayRange = (from: string, to: string): Pick<FeedQuery, 'since' | 'before'> => {
  // No Z: a date and time without a zone is read as the device's local time.
  const midnight = (day: string, daysOn = 0) => {
    const date = new Date(`${day}T00:00`);
    date.setDate(date.getDate() + daysOn); // calendar days, right across a clock change
    return date.toISOString();
  };
  return { since: from ? midnight(from) : null, before: to ? midnight(to, 1) : null };
};

/**
 * The feeds Home reads itself, through read-feed: the user's switched-on own feeds (platform null),
 * then every switched-on followed creator with a feed, each under its name and at the user's
 * rating. A list that can't load is left out, like a feed that can't be read.
 */
export const useOwnReads = () => {
  const ownFeeds = useQuery({ queryKey: customFeedsKeys.all, queryFn: customFeedsService.list });
  const creators = useQuery({ queryKey: creatorsKeys.all, queryFn: creatorsService.getCreators });
  return [
    ...(ownFeeds.data ?? [])
      .filter((feed) => feed.enabled)
      .map((feed) => ({ ...feed, platform: null })),
    ...(creators.data ?? []).flatMap((c) =>
      c.followedAt !== null && c.enabled && c.feedUrl !== null
        ? [{ id: c.id, url: c.feedUrl, name: c.name, rating: c.rating, platform: c.platform }]
        : [],
    ),
  ];
};

/**
 * Feed stories for the current type filter, sort, search, date range and sources, and the clubs
 * and leagues the rail shows, loaded a page at a time, with the stories of the user's own feeds and
 * followed creators mixed in. Following, unfollowing, hiding, showing or filtering changes the key
 * and refetches.
 */
export const useFeed = (): FeedState => {
  const type = useFeedFiltersStore((state) => state.type);
  const sort = useFeedFiltersStore((state) => state.sort);
  const search = useDebounce(
    useFeedFiltersStore((state) => state.search).trim(),
    SEARCH_DEBOUNCE_MS,
  );
  const from = useFeedFiltersStore((state) => state.from);
  const to = useFeedFiltersStore((state) => state.to);
  const excludedSources = useFeedFiltersStore((state) => state.excludedSources);
  const hidden = useFeedFiltersStore((state) => state.hidden);
  const follows = useFollowTargets();
  const followed = follows.targets.filter((t) => t.followedAt !== null).map((t) => t.name);
  const about = followed.filter((name) => !hidden.includes(name));
  const feedQuery: FeedQuery = {
    type,
    about,
    sort,
    search,
    ...toDayRange(from, to),
    excludedSources,
  };
  // Where the last Load more started, for this exact query only.
  const listKey = JSON.stringify(feedQuery);
  const [fresh, setFresh] = useState<{ listKey: string; from: number } | null>(null);
  const query = useInfiniteQuery({
    queryKey: feedKeys.list(feedQuery),
    queryFn: ({ pageParam }) => feedService.getStories(feedQuery, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    // Until the follows load, Everything would look empty.
    enabled: follows.status === 'ready',
    // Fetch the new stories just after each ingest-feeds run, as the header says they are.
    refetchInterval: msToFeedRefresh,
  });

  const reads = useOwnReads();
  // One read per address, however many entries share it.
  const urls = [...new Set(reads.map((feed) => feed.url))];
  const ownReads = useQueries({
    queries: urls.map((url) => ({
      queryKey: feedKeys.own(url),
      queryFn: () => customFeedsService.getStories(url),
      staleTime: OWN_FEED_STALE_MS,
      refetchInterval: msToFeedRefresh,
    })),
  });
  const ownStories = reads.flatMap((feed) =>
    toOwnStories(feed, ownReads[urls.indexOf(feed.url)]?.data ?? [], feedQuery),
  );

  const { stories, ownTotal } = mergeStories(
    query.data?.pages.flatMap((page) => page.stories) ?? [],
    ownStories,
    query.hasNextPage,
    sort,
  );
  const total = (query.data?.pages[0]?.total ?? 0) + ownTotal;
  const failed = follows.status === 'error' || query.isError;

  return {
    stories,
    total,
    scope: about.length === 1 && followed.length > 1 ? (about[0] ?? null) : null,
    allHidden: followed.length > 0 && about.length === 0,
    filtered:
      type !== 'all' || search !== '' || from !== '' || to !== '' || excludedSources.length > 0,
    status: failed ? 'error' : query.isPending ? 'loading' : 'ready',
    hasMore: query.hasNextPage,
    nextCount: Math.min(FEED_MORE_SIZE, total - stories.length),
    isLoadingMore: query.isFetchingNextPage,
    freshFrom: fresh?.listKey === listKey ? fresh.from : null,
    loadMore: () => {
      setFresh({ listKey, from: stories.length });
      void query.fetchNextPage();
    },
    retry: () => (follows.status === 'error' ? follows.retry() : void query.refetch()),
  };
};
