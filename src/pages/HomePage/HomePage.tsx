import { FollowingRail, FollowModal } from '@/components/shared';
import { AdvancedFilters, FeedFilters, FeedList, useFeed } from '@/features/feed';
import { useFollowingRail, useFollowModal } from '@/features/following';
import { LivePanel, useLivePanel } from '@/features/live-scores';
import './HomePage.scss';

/** Home: the Following rail, the news feed and the live panel. */
export const HomePage = () => {
  const feed = useFeed();
  const rail = useFollowingRail();
  const followModal = useFollowModal();
  const livePanel = useLivePanel();

  return (
    <div className="home-page">
      <FollowingRail
        items={rail.items}
        allShowing={rail.allShowing}
        onToggle={rail.toggle}
        onToggleAll={rail.toggleAll}
        onSolo={rail.solo}
        onAddClick={followModal.open}
      />

      <main className="home-page-feed">
        <div className="home-page-feed-head">
          <h1 className="home-page-title">
            {feed.scope ? `Latest from ${feed.scope}` : 'Latest from what you follow'}
          </h1>
          <FeedFilters />
        </div>
        <FeedList feed={feed} />
      </main>

      <LivePanel panel={livePanel} />
      <AdvancedFilters />
      <FollowModal {...followModal} />
    </div>
  );
};
