import { useInfiniteQuery } from '@tanstack/react-query';
import { useFeedFiltersStore } from '@/store';
import { FEED_MORE_SIZE, feedService } from '../services/feedService';
import type { FeedFilter, FeedState } from '../types/feed.types';

/** Query keys for the feed. */
export const feedKeys = {
  all: ['feed'] as const,
  list: (filter: FeedFilter, scope: string | null) => ['feed', filter, scope] as const,
};

/** Feed stories for the current type filter and rail selection, loaded a page at a time. */
export const useFeed = (): FeedState => {
  const filter = useFeedFiltersStore((state) => state.type);
  const scope = useFeedFiltersStore((state) => state.scope);
  const query = useInfiniteQuery({
    queryKey: feedKeys.list(filter, scope),
    queryFn: ({ pageParam }) => feedService.getStories(filter, scope, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
  });

  const stories = query.data?.pages.flatMap((page) => page.stories) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;

  return {
    stories,
    total,
    scope,
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    hasMore: query.hasNextPage,
    nextCount: Math.min(FEED_MORE_SIZE, total - stories.length),
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
    retry: () => void query.refetch(),
  };
};
