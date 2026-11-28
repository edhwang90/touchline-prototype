import { useInfiniteQuery } from '@tanstack/react-query';
import { useFollowTargets } from '@/features/following';
import { useFeedFiltersStore } from '@/store';
import { FEED_MORE_SIZE, feedService } from '../services/feedService';
import type { FeedFilter, FeedState } from '../types/feed.types';

/** Query keys for the feed. */
export const feedKeys = {
  all: ['feed'] as const,
  list: (filter: FeedFilter, about: readonly string[]) => ['feed', filter, about] as const,
};

/**
 * Feed stories for the current type filter and rail selection, loaded a page at a time. Everything
 * means everything the user follows, so following or unfollowing changes the key and refetches.
 */
export const useFeed = (): FeedState => {
  const filter = useFeedFiltersStore((state) => state.type);
  const scope = useFeedFiltersStore((state) => state.scope);
  const follows = useFollowTargets();
  const about = scope
    ? [scope]
    : follows.targets.filter((t) => t.followedAt !== null).map((t) => t.name);
  const query = useInfiniteQuery({
    queryKey: feedKeys.list(filter, about),
    queryFn: ({ pageParam }) => feedService.getStories(filter, about, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    // Until the follows load, Everything would look empty.
    enabled: follows.status === 'ready',
  });

  const stories = query.data?.pages.flatMap((page) => page.stories) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;
  const failed = follows.status === 'error' || query.isError;

  return {
    stories,
    total,
    scope,
    status: failed ? 'error' : query.isPending ? 'loading' : 'ready',
    hasMore: query.hasNextPage,
    nextCount: Math.min(FEED_MORE_SIZE, total - stories.length),
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
    retry: () => (follows.status === 'error' ? follows.retry() : void query.refetch()),
  };
};
