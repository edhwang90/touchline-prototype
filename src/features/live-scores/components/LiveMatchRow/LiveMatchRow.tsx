import { formatStoryDate } from '@/utils';
import { matchAnchorId } from '../../hooks/useLivePanel';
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
        <span className="visually-hidden">
          {home.name} {score} {away.name}
        </span>
        <span className="live-match-row-score" aria-hidden="true">
          {home.code} <strong>{score}</strong> {away.code}
        </span>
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
