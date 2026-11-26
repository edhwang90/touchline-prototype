import { FeedFilters, FeedList, useFeed } from '@/features/feed';
import './HomePage.scss';

/** Home: the Following rail, the news feed, and the live panel. */
export function HomePage() {
  const feed = useFeed();

  return (
    <div className="home-page">
      <aside className="home-page-rail" aria-labelledby="home-following">
        <h2 id="home-following" className="home-page-label">
          Following
        </h2>
        <p className="home-page-todo">Following rail and Follow modal: not built yet.</p>
      </aside>

      <main className="home-page-feed">
        <div className="home-page-feed-head">
          <h1 className="home-page-title">Latest from what you follow</h1>
          <FeedFilters />
        </div>
        <FeedList feed={feed} />
      </main>

      <aside className="home-page-live" aria-labelledby="home-live">
        <h2 id="home-live" className="home-page-title">
          Live now
        </h2>
        <p className="home-page-todo">Pinned matches, leagues, Next up and Results: not built yet.</p>
      </aside>
    </div>
  );
}
