import { Search } from 'lucide-react';
import { Modal } from '@/components/ui';
import './FollowModal.scss';

/** One club or league in the list, followed or not. */
export interface FollowModalSuggestion {
  id: string;
  name: string;
  /** e.g. "Club · Premier League". */
  kindLabel: string;
  /** Already followed: offers Unfollow instead of Follow. */
  followed: boolean;
}

/** Props for FollowModal. */
export interface FollowModalProps {
  isOpen: boolean;
  close: () => void;
  query: string;
  setQuery: (query: string) => void;
  suggestions: FollowModalSuggestion[];
  follow: (id: string) => void;
  unfollow: (id: string) => void;
}

/**
 * Search for a club or league to follow; ones already followed show Unfollow instead.
 * Usually spread from `useFollowModal()`.
 */
export const FollowModal = ({
  isOpen,
  close,
  query,
  setQuery,
  suggestions,
  follow,
  unfollow,
}: FollowModalProps) => {
  return (
    <Modal
      open={isOpen}
      onClose={close}
      title="Follow a club or league"
      description="Search, or pick from the suggestions."
    >
      <label className="follow-modal-search">
        <Search size={13} aria-hidden="true" className="follow-modal-search-icon" />
        <span className="visually-hidden">Search clubs or leagues</span>
        <input
          className="follow-modal-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Club or league"
          autoFocus
        />
      </label>
      {suggestions.length > 0 ? (
        <ul className="follow-modal-list">
          {suggestions.map((s) => (
            <li key={s.id} className="follow-modal-item">
              <span className="follow-modal-about">
                <span className="follow-modal-name">{s.name}</span>
                <span className="follow-modal-kind">{s.kindLabel}</span>
              </span>
              {s.followed ? (
                <button
                  type="button"
                  className="follow-modal-unfollow"
                  aria-label={`Unfollow ${s.name}`}
                  onClick={() => unfollow(s.id)}
                >
                  Unfollow
                </button>
              ) : (
                <button
                  type="button"
                  className="follow-modal-follow"
                  aria-label={`Follow ${s.name}`}
                  onClick={() => follow(s.id)}
                >
                  + Follow
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="follow-modal-empty">No matches. Try Settings for the full list.</p>
      )}
    </Modal>
  );
};
