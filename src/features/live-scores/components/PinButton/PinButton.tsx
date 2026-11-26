import { Pin } from 'lucide-react';
import './PinButton.scss';

/** Props for PinButton. */
export interface PinButtonProps {
  pinned: boolean;
  /** The match, e.g. "Liverpool v Chelsea". */
  matchName: string;
  onClick: () => void;
}

/** Pins a match to the top of the live panel, or unpins it. */
export const PinButton = ({ pinned, matchName, onClick }: PinButtonProps) => {
  return (
    <button
      type="button"
      className={pinned ? 'pin-button pin-button-pinned' : 'pin-button'}
      aria-pressed={pinned}
      aria-label={`${pinned ? 'Unpin' : 'Pin'} ${matchName}`}
      onClick={onClick}
    >
      <Pin size={14} aria-hidden="true" fill={pinned ? 'currentColor' : 'none'} />
    </button>
  );
};
