import { useId } from 'react';
import { ClubCrest, type ClubCrestProps } from '../ClubCrest';
import './FollowingRail.scss';

/** One followed club or league in the rail. */
export interface FollowingRailItem {
  name: string;
  crest: Pick<ClubCrestProps, 'code' | 'kind' | 'tone'>;
  /** Just followed: tagged NEW. */
  isNew?: boolean;
}

/** Props for FollowingRail. */
export interface FollowingRailProps {
  items: FollowingRailItem[];
  /** The selected name, or null for Everything. */
  selected: string | null;
  onSelect: (name: string | null) => void;
  /** Opens the Follow modal. */
  onAddClick: () => void;
}

const EVERYTHING: FollowingRailItem = {
  name: 'Everything',
  crest: { code: 'ALL', kind: 'league', tone: 'strong' },
};

/** The left rail on Home: Everything, then each followed club and league, then Follow a club or league. */
export const FollowingRail = ({ items, selected, onSelect, onAddClick }: FollowingRailProps) => {
  const headingId = useId();
  const rows = [EVERYTHING, ...items];

  return (
    <aside className="following-rail" aria-labelledby={headingId}>
      <h2 id={headingId} className="following-rail-label">
        Following
      </h2>
      <ul className="following-rail-list">
        {rows.map((item) => {
          const value = item === EVERYTHING ? null : item.name;
          const current = selected === value;
          return (
            <li key={item.name}>
              <button
                type="button"
                className={
                  current
                    ? 'following-rail-item following-rail-item-current'
                    : 'following-rail-item'
                }
                aria-current={current}
                onClick={() => onSelect(value)}
              >
                <ClubCrest {...item.crest} size="md" />
                <span className="following-rail-name">{item.name}</span>
                {item.isNew && <span className="following-rail-new">New</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="following-rail-add"
        aria-haspopup="dialog"
        onClick={onAddClick}
      >
        <span className="following-rail-add-icon" aria-hidden="true">
          +
        </span>
        Follow a club or league
      </button>
    </aside>
  );
};
