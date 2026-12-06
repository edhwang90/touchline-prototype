import { ExternalLink } from 'lucide-react';
import { ClubCrest } from '@/components/shared/ClubCrest';
import { formatStoryDate } from '@/utils';
import { matchAnchorId, matchSearchUrl } from '../../hooks/useLivePanel';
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

/** A pinned live match: the teams, score and minute. */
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

      <a
        className="live-match-card-teams"
        href={matchSearchUrl(match)}
        target="_blank"
        rel="noopener noreferrer"
      >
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
              {key === 'away' && (
                <ExternalLink className="live-match-card-new-tab" size={14} aria-hidden="true" />
              )}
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
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>
    </article>
  );
};
