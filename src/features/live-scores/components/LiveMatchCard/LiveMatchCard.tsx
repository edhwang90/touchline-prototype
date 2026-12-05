import { ClubCrest } from '@/components/shared/ClubCrest';
import { formatStoryDate } from '@/utils';
import { matchAnchorId } from '../../hooks/useLivePanel';
import type { PanelMatch } from '../../types/liveScores.types';
import { PinButton } from '../PinButton';
import './LiveMatchCard.scss';

/** Props for LiveMatchCard. */
export interface LiveMatchCardProps {
  match: PanelMatch;
  onTogglePin: () => void;
  /** The side that just scored, while the GOAL alert is up. Highlights the card and that score. */
  scorer?: 'home' | 'away' | null;
}

const percentOf90 = (minute: number) => `${(Math.min(minute, 90) / 90) * 100}%`;

/** A pinned live match: score, minute, a timeline with goals marked, and the latest event. */
export const LiveMatchCard = ({ match, onTogglePin, scorer = null }: LiveMatchCardProps) => {
  const name = `${match.home.name} v ${match.away.name}`;
  const sides = [
    { key: 'home', side: match.home },
    { key: 'away', side: match.away },
  ] as const;

  return (
    <article
      id={matchAnchorId(match.id)}
      className={scorer ? 'live-match-card live-match-card-updated' : 'live-match-card'}
      aria-label={name}
    >
      <div className="live-match-card-top">
        <div className="live-match-card-meta">
          <div className="live-match-card-round">
            {match.competition} · {match.round}
          </div>
          <div>
            {[`KO ${formatStoryDate(match.kickoffAt).time}`, match.venue]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
        <div className="live-match-card-actions">
          <span className="live-match-card-clock">{match.clock}</span>
          <PinButton pinned={match.pinned} matchName={name} onClick={onTogglePin} />
        </div>
      </div>

      <div className="live-match-card-teams">
        {sides.map(({ key, side }) => (
          <div key={key} className="live-match-card-team">
            <ClubCrest {...side.crest} size="lg" />
            <span
              className={
                side.followed
                  ? 'live-match-card-name live-match-card-name-followed'
                  : 'live-match-card-name'
              }
            >
              {side.name}
            </span>
            <span
              className={
                key === scorer
                  ? 'live-match-card-score live-match-card-score-new'
                  : 'live-match-card-score'
              }
            >
              {side.score ?? 0}
            </span>
          </div>
        ))}
      </div>

      <svg
        className="live-match-card-bar"
        role="img"
        aria-label={`${match.clock} played, goals marked`}
        width="100%"
        height="12"
      >
        <rect className="live-match-card-track" x="0" y="3" width="100%" height="6" rx="3" />
        <rect
          className="live-match-card-played"
          x="0.5"
          y="3.5"
          width={percentOf90(match.minute ?? 0)}
          height="5"
          rx="2.5"
        />
        {match.goalMinutes.map((minute, i) => (
          <rect
            key={i}
            className="live-match-card-goal"
            x={percentOf90(minute)}
            y="0"
            width="4"
            height="12"
            rx="2"
            transform="translate(-2 0)"
          />
        ))}
      </svg>
      <div className="live-match-card-ticks" aria-hidden="true">
        <span>0′</span>
        <span>45′</span>
        <span>90′</span>
      </div>

      {match.lastEvent && <p className="live-match-card-event">{match.lastEvent}</p>}
    </article>
  );
};
