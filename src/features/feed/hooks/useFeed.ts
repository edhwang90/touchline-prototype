import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useFollowTargets } from '@/features/following';
import { customFeedsKeys, customFeedsService } from '@/features/settings';
import { useFeedFiltersStore } from '@/store';
import { FEED_MORE_SIZE, feedService, toOwnStories } from '../services/feedService';
import type { FeedFilter, FeedState, Story } from '../types/feed.types';

/** Query keys for the feed. */
export const feedKeys = {
  all: ['feed'] as const,
  list: (filter: FeedFilter, about: readonly string[]) => ['feed', filter, about] as const,
  /** One of the user's own feeds, read through read-feed. */
  own: (url: string) => ['feed', 'own', url] as const,
};

// Own feeds are read live through read-feed, so they refresh every 15 minutes, more often than the catalog.
const OWN_FEED_STALE_MS = 15 * 60 * 1000;

/**
 * Merges the server's loaded stories with the user's own feeds' stories, newest first. An own story
 * whose URL a server story or an earlier own story already has is dropped: the server copy wins.
 * While the server has more pages, own stories older than its oldest loaded story wait, so a later
 * page never lands above what's shown. `ownTotal` counts every own story kept, shown or waiting.
 */
export const mergeStories = (
  server: Story[],
  own: Story[],
  hasMore: boolean,
): { stories: Story[]; ownTotal: number } => {
  const seen = new Set(server.map((story) => story.url));
  const unique = own.filter((story) => {
    if (seen.has(story.url)) return false;
    seen.add(story.url);
    return true;
  });
  const oldest = server.at(-1);
  const cutoff = hasMore && oldest ? Date.parse(oldest.publishedAt) : -Infinity;
  const shown = unique.filter((story) => Date.parse(story.publishedAt) >= cutoff);
  return {
    // A stable sort, so a server story stays above an own story published at the same time.
    stories: [...server, ...shown].sort(
      (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
    ),
    ownTotal: unique.length,
  };
};

/**
 * Feed stories for the current type filter and rail selection, loaded a page at a time, with the
 * stories of the user's own feeds mixed in. Everything means everything the user follows, so
 * following or unfollowing changes the key and refetches.
 */
export const useFeed = (): FeedState => {
  const filter = useFeedFiltersStore((state) => state.type);
  const scope = useFeedFiltersStore((state) => state.scope);
  const follows = useFollowTargets();
  const about = scope
    ? [scope]
    : follows.targets.filter((t) => t.followedAt !== null).map((t) => t.name);
  // Where the last Load more started, for this filter and selection only.
  const listKey = `${filter}|${about.join('|')}`;
  const [fresh, setFresh] = useState<{ listKey: string; from: number } | null>(null);
  const query = useInfiniteQuery({
    queryKey: feedKeys.list(filter, about),
    queryFn: ({ pageParam }) => feedService.getStories(filter, about, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    // Until the follows load, Everything would look empty.
    enabled: follows.status === 'ready',
  });

  const ownFeeds = useQuery({ queryKey: customFeedsKeys.all, queryFn: customFeedsService.list });
  const enabledFeeds = (ownFeeds.data ?? []).filter((feed) => feed.enabled);
  // A feed that can't be read is left out: Home shows everything else.
  const ownReads = useQueries({
    queries: enabledFeeds.map((feed) => ({
      queryKey: feedKeys.own(feed.url),
      queryFn: () => customFeedsService.getStories(feed.url),
      staleTime: OWN_FEED_STALE_MS,
    })),
  });
  const ownStories = enabledFeeds.flatMap((feed, i) =>
    toOwnStories(feed, ownReads[i]?.data ?? [], filter, about),
  );

  const { stories, ownTotal } = mergeStories(
    query.data?.pages.flatMap((page) => page.stories) ?? [],
    ownStories,
    query.hasNextPage,
  );
  const total = (query.data?.pages[0]?.total ?? 0) + ownTotal;
  const failed = follows.status === 'error' || query.isError;

  return {
    stories,
    total,
    scope,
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
