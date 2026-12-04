import { Button } from '@/components/ui';
import type { FeedState } from '../../types/feed.types';
import { StoryRow } from '../StoryRow';
import './FeedList.scss';

/** Props for FeedList. */
export interface FeedListProps {
  /** Usually the result of `useFeed()`. */
  feed: FeedState;
}

/** The Home news feed: stories, then Load more and a count. Handles loading, error and empty states. */
export const FeedList = ({ feed }: FeedListProps) => {
  if (feed.status === 'loading') {
    return (
      <p className="feed-list-message" role="status">
        Loading stories…
      </p>
    );
  }

  if (feed.status === 'error') {
    return (
      <div className="feed-list-message" role="alert">
        <p>Couldn’t load stories.</p>
        <Button onClick={feed.retry}>Try again</Button>
      </div>
    );
  }

  if (feed.allHidden) {
    return (
      <p className="feed-list-message">
        Everything you follow is hidden. Show a club or league on the left to see its stories.
      </p>
    );
  }

  if (feed.stories.length === 0 && feed.filtered) {
    return <p className="feed-list-message">No stories match these filters.</p>;
  }

  if (feed.stories.length === 0) {
    return (
      <p className="feed-list-message">
        Nothing from {feed.scope ?? 'what you follow'} yet. New stories will show up here as they
        are published.
      </p>
    );
  }

  return (
    <>
      <ol className="feed-list">
        {feed.stories.map((story, index) => (
          <StoryRow
            key={story.id}
            story={story}
            fresh={feed.freshFrom !== null && index >= feed.freshFrom}
          />
        ))}
      </ol>
      <div className="feed-list-footer">
        {feed.hasMore && (
          <Button className="feed-list-more" onClick={feed.loadMore} disabled={feed.isLoadingMore}>
            {feed.isLoadingMore ? 'Loading…' : `Load ${feed.nextCount} more`}
          </Button>
        )}
        <span>
          Showing {feed.stories.length} of {feed.total}
        </span>
        {!feed.hasMore && <span>You’re all caught up.</span>}
      </div>
    </>
  );
};
