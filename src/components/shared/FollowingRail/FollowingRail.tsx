import { Eye, EyeOff } from 'lucide-react';
import { type MouseEvent, useId } from 'react';
import { Tooltip } from '@/components/ui';
import { ClubCrest, type ClubCrestProps } from '../ClubCrest';
import './FollowingRail.scss';

/** One followed club or league in the rail. */
export interface FollowingRailItem {
  name: string;
  crest: Pick<ClubCrestProps, 'code' | 'kind' | 'tone'>;
  /** Just followed: tagged NEW. */
  isNew?: boolean;
  /** In the Home feed. A hidden one is muted, with a slashed eye. */
  showing: boolean;
}

/** Props for FollowingRail. */
export interface FollowingRailProps {
  items: FollowingRailItem[];
  /** Every item shows: Everything is on. */
  allShowing: boolean;
  /** Shows or hides one club or league in the feed. */
  onToggle: (name: string) => void;
  /** Everything: hides them all when they all show, else shows them all. */
  onToggleAll: () => void;
  /** Double-click: shows only this club or league, and hides the rest. */
  onSolo: (name: string) => void;
  /** Opens the Follow modal. */
  onAddClick: () => void;
}

const EVERYTHING: Pick<FollowingRailItem, 'name' | 'crest'> = {
  name: 'Everything',
  crest: { code: 'ALL', kind: 'league', tone: 'strong' },
};

/**
 * The left rail on Home: Follow a club or league, then Everything and each followed club and
 * league. Each is a toggle, with an eye while it shows in the feed and a slashed eye while hidden,
 * so the feed can show any mix of them. Double-clicking one shows only that one.
 */
export const FollowingRail = ({
  items,
  allShowing,
  onToggle,
  onToggleAll,
  onSolo,
  onAddClick,
}: FollowingRailProps) => {
  const headingId = useId();
  const rows = [
    // Everything has no double-click, so it offers no hint.
    { ...EVERYTHING, showing: allShowing, onClick: onToggleAll, hint: undefined },
    ...items.map((item) => ({
      ...item,
      hint: 'Double-click for exclusive filter',
      // A double-click's second click counts 2: the first toggled, this one shows only this one.
      onClick: (event: MouseEvent<HTMLButtonElement>) =>
        event.detail > 1 ? onSolo(item.name) : onToggle(item.name),
    })),
  ];

  return (
    <aside className="following-rail" aria-labelledby={headingId}>
      <h2 id={headingId} className="following-rail-label">
        Following
      </h2>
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
      <ul className="following-rail-list">
        {rows.map((row) => (
          <li key={row.name}>
            <button
              type="button"
              className={
                row.showing
                  ? 'following-rail-item'
                  : 'following-rail-item following-rail-item-hidden'
              }
              aria-pressed={row.showing}
              title={row.showing ? 'Showing in your feed' : 'Hidden from your feed'}
              onClick={row.onClick}
            >
              <ClubCrest {...row.crest} size="md" />
              {/* NEW sits in the name, so it wraps under a long name instead of pushing the eye out. */}
              <span className="following-rail-name">
                {row.name}
                {'isNew' in row && row.isNew && (
                  <>
                    {' '}
                    <span className="following-rail-new">New</span>
                  </>
                )}
              </span>
              {/* The hint is for a mouse gesture, so screen readers skip it with the icon. */}
              <span className="following-rail-eye" aria-hidden="true">
                {row.hint ? (
                  <Tooltip
                    trigger={row.showing ? <Eye size={15} /> : <EyeOff size={15} />}
                    align="end"
                  >
                    {row.hint}
                  </Tooltip>
                ) : row.showing ? (
                  <Eye size={15} />
                ) : (
                  <EyeOff size={15} />
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
};
