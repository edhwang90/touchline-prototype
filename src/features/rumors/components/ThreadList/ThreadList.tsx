import { ClubCrest } from '@/components/shared/ClubCrest';
import { Button } from '@/components/ui';
import type { RumorTrackerState } from '../../hooks/useRumorTracker';
import { ThreadCard } from '../ThreadCard';
import './ThreadList.scss';

/** Props for ThreadList. */
export interface ThreadListProps {
  /** Usually the result of `useRumorTracker()`. */
  tracker: RumorTrackerState;
  /** Opens the Follow modal. */
  onFollowClick: () => void;
}

/** The tracker's left column: club chips, Follow, and rumor threads, newest first, with Show more. */
export const ThreadList = ({ tracker, onFollowClick }: ThreadListProps) => {
  const isReady = tracker.status === 'ready';

  return (
    <aside className="thread-list" aria-label="Tracked rumors">
      <div className="thread-list-head">
        <h1 className="thread-list-title">Rumor tracker</h1>
        {isReady && <span className="thread-list-count">{tracker.trackedCount} tracked</span>}
      </div>
      <p className="thread-list-intro">
        Rumor tracker does its best to tie rumors together; however, mistakes can be made. We’ll do
        our best to refine the experience as errors are found. Thank you for your understanding!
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
          Loading rumors…
        </p>
      )}

      {tracker.status === 'error' && (
        <div className="thread-list-message" role="alert">
          <p>Couldn’t load rumors.</p>
          <Button onClick={tracker.retry}>Try again</Button>
        </div>
      )}

      {isReady && tracker.threads.length === 0 && (
        <p className="thread-list-message">
          No rumors about {tracker.club ?? 'the clubs and leagues you follow'} yet. New reports will
          be grouped here as they come in.
        </p>
      )}

      {isReady && tracker.threads.length > 0 && (
        <ul className="thread-list-threads" aria-label="Rumors">
          {tracker.threads.map((summary) => (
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
      )}

      {isReady && tracker.moreCount > 0 && (
        <Button
          className="thread-list-more"
          aria-expanded={tracker.showAll}
          onClick={tracker.toggleShowAll}
        >
          {tracker.showAll ? 'Show less' : `Show ${tracker.moreCount} more`}
        </Button>
      )}
    </aside>
  );
};
