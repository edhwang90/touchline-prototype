import { ExternalLink } from 'lucide-react';
import { formatStoryDate } from '@/utils';
import { matchAnchorId, matchSearchUrl } from '../../hooks/useLivePanel';
import type { PanelMatch } from '../../types/liveScores.types';
import { PinButton } from '../PinButton';
import './LiveMatchRow.scss';

/** Props for LiveMatchRow. */
export interface LiveMatchRowProps {
  match: PanelMatch;
  onTogglePin: () => void;
}

/** A compact live match in a league group: minute, "AVL 0–0 MCI", kick-off, and a pin button. */
export const LiveMatchRow = ({ match, onTogglePin }: LiveMatchRowProps) => {
  const { home, away } = match;
  const score = `${home.score ?? 0}–${away.score ?? 0}`;

  return (
    <li id={matchAnchorId(match.id)} className="live-match-row">
      <span className="live-match-row-clock">{match.clock}</span>
      <span className="live-match-row-body">
        <a
          className="live-match-row-link"
          href={matchSearchUrl(match)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="visually-hidden">
            {home.name} {score} {away.name}
          </span>
          <span className="live-match-row-score" aria-hidden="true">
            {home.code} <strong>{score}</strong> {away.code}
          </span>
          <ExternalLink className="live-match-row-new-tab" size={12} aria-hidden="true" />
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        <span className="live-match-row-ko">KO {formatStoryDate(match.kickoffAt).time}</span>
      </span>
      <PinButton
        pinned={match.pinned}
        matchName={`${home.name} v ${away.name}`}
        onClick={onTogglePin}
      />
    </li>
  );
};
