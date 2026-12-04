import { FollowingRail, FollowModal } from '@/components/shared';
import { AdvancedFilters, FeedFilters, FeedList, useFeed } from '@/features/feed';
import { useFollowingRail, useFollowModal } from '@/features/following';
// Live panel hidden for now; uncomment these three lines once rumors are done.
// import { LivePanel, useLivePanel } from '@/features/live-scores';
import './HomePage.scss';

/** Home: the Following rail and the news feed (the live panel is hidden for now). */
export const HomePage = () => {
  const feed = useFeed();
  const rail = useFollowingRail();
  const followModal = useFollowModal();
  // const livePanel = useLivePanel();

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

      <AdvancedFilters />
      {/* <LivePanel panel={livePanel} /> */}
      <FollowModal {...followModal} />
    </div>
  );
};
