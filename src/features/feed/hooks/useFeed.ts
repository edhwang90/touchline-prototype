import { useInfiniteQuery } from '@tanstack/react-query';
import { useFeedFiltersStore } from '@/store';
import { feedService } from '../services/feedService';
import type { FeedFilter, FeedState } from '../types/feed.types';

/** Query keys for the feed. */
export const feedKeys = {
  all: ['feed'] as const,
  list: (filter: FeedFilter) => ['feed', filter] as const,
};

/** Feed stories for the current type filter, loaded a page at a time. */
export function useFeed(): FeedState {
  const filter = useFeedFiltersStore((state) => state.type);
  const query = useInfiniteQuery({
    queryKey: feedKeys.list(filter),
    queryFn: ({ pageParam }) => feedService.getStories(filter, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
  });

  return {
    stories: query.data?.pages.flatMap((page) => page.stories) ?? [],
    total: query.data?.pages[0]?.total ?? 0,
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
    retry: () => void query.refetch(),
  };
}
