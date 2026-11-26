import { ClubCrest } from '@/components/shared/ClubCrest';
import { Button } from '@/components/ui';
import type { RumourTrackerState } from '../../hooks/useRumourTracker';
import { ThreadCard } from '../ThreadCard';
import './ThreadList.scss';

/** Props for ThreadList. */
export interface ThreadListProps {
  /** Usually the result of `useRumourTracker()`. */
  tracker: RumourTrackerState;
  /** Opens the Follow modal. */
  onFollowClick: () => void;
}

/** The tracker's left column: club chips, Follow, and rumour threads grouped by club with Show more. */
export const ThreadList = ({ tracker, onFollowClick }: ThreadListProps) => {
  const isReady = tracker.status === 'ready';

  return (
    <aside className="thread-list" aria-label="Tracked rumours">
      <div className="thread-list-head">
        <h1 className="thread-list-title">Rumour tracker</h1>
        {isReady && <span className="thread-list-count">{tracker.trackedCount} tracked</span>}
      </div>
      <p className="thread-list-intro">
        Rumours about the clubs you follow are tracked automatically. Reports about the same move
        are grouped into one thread, weighted by your source ratings.
      </p>

      {isReady && (
        <div role="group" aria-label="Filter by club" className="thread-list-chips">
          {tracker.chips.map((chip) => (
            <Button
              key={chip.label}
              variant="pill"
              pressed={chip.isSelected}
              onClick={() => tracker.setClub(chip.club)}
            >
              {chip.crest && <ClubCrest {...chip.crest} size="xs" />}
              {chip.label}
              <span className="thread-list-chip-count">{chip.count}</span>
            </Button>
          ))}
        </div>
      )}

      <button
        type="button"
        className="thread-list-follow"
        aria-haspopup="dialog"
        onClick={onFollowClick}
      >
        <span className="thread-list-follow-icon" aria-hidden="true">
          +
        </span>
        Follow a club or league
      </button>

      {tracker.status === 'loading' && (
        <p className="thread-list-message" role="status">
          Loading rumours…
        </p>
      )}

      {tracker.status === 'error' && (
        <div className="thread-list-message" role="alert">
          <p>Couldn’t load rumours.</p>
          <Button onClick={tracker.retry}>Try again</Button>
        </div>
      )}

      {isReady && tracker.groups.length === 0 && (
        <p className="thread-list-message">
          No rumours about {tracker.club ?? 'the clubs you follow'} yet. New reports will be grouped
          here as they come in.
        </p>
      )}

      {isReady &&
        tracker.groups.map((group) => (
          <section
            key={group.club}
            className="thread-list-group"
            aria-label={`${group.club} rumours`}
          >
            <h2 className="thread-list-group-head">
              <ClubCrest {...group.crest} size="xs" />
              {group.club}
              <span className="thread-list-group-count">· {group.count}</span>
              <span className="thread-list-following">Following</span>
            </h2>
            <ul className="thread-list-threads">
              {group.threads.map((summary) => (
                <li key={summary.thread.id}>
                  <ThreadCard
                    summary={summary}
                    now={tracker.now}
                    isSelected={summary.thread.id === tracker.selected?.thread.id}
                    onSelect={() => tracker.selectThread(summary.thread.id)}
                  />
                </li>
              ))}
            </ul>
            {group.moreCount > 0 && (
              <Button
                className="thread-list-more"
                aria-expanded={group.isExpanded}
                onClick={() => tracker.toggleExpanded(group.club)}
              >
                {group.isExpanded ? 'Show less' : `Show ${group.moreCount} more`}
              </Button>
            )}
          </section>
        ))}
    </aside>
  );
};
