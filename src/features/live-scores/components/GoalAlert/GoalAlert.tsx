import { X } from 'lucide-react';
import { formatAgo } from '@/utils';
import { matchAnchorId } from '../../hooks/useLivePanel';
import type { PanelSide, PanelUpdate } from '../../types/liveScores.types';
import './GoalAlert.scss';

/** Props for GoalAlert. */
export interface GoalAlertProps {
  update: PanelUpdate;
  now: Date;
  /** Runs before the browser jumps to the match, e.g. to switch to the tab that shows it. */
  onView: () => void;
  onDismiss: () => void;
}

/** The GOAL alert at the top of the live panel: new score, what it means, View match and Dismiss. */
export const GoalAlert = ({ update, now, onView, onDismiss }: GoalAlertProps) => {
  const { match, scorer } = update;
  const score = (side: 'home' | 'away') => (
    <span className={side === scorer ? 'goal-alert-scored' : undefined}>
      {match[side].score ?? 0}
    </span>
  );
  const team = (side: PanelSide) => (
    <span className={side.followed ? 'goal-alert-followed' : undefined}>{side.name}</span>
  );

  return (
    <div className="goal-alert">
      <div className="goal-alert-top">
        <span className="goal-alert-tags">
          <span className="goal-alert-badge">Goal</span>
          <span className="goal-alert-time">
            {match.clock} · {formatAgo(update.receivedAt, now)}
          </span>
        </span>
        <button
          type="button"
          className="goal-alert-close"
          aria-label="Dismiss update"
          onClick={onDismiss}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <p className="goal-alert-score">
        {team(match.home)}
        <span className="goal-alert-numbers">
          {score('home')}–{score('away')}
        </span>
        {team(match.away)}
      </p>
      <p className="goal-alert-detail">
        {[match.competition, match.venue, update.summary].filter(Boolean).join(' · ')}
      </p>
      <div className="goal-alert-actions">
        <a className="goal-alert-view" href={`#${matchAnchorId(match.id)}`} onClick={onView}>
          View match
        </a>
        <button type="button" className="goal-alert-dismiss" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
};
