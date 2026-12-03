import { Search } from 'lucide-react';
import { ClubCrest } from '@/components/shared/ClubCrest';
import { Button, Chip, Pager } from '@/components/ui';
import type { FollowingColumn, FollowingSettingsState } from '../../hooks/useFollowingSettings';
import { SettingsSection } from '../SettingsSection';
import './FollowingSettings.scss';

/** Props for FollowingSettings. */
export interface FollowingSettingsProps {
  /** Usually the result of `useFollowingSettings()`. */
  following: FollowingSettingsState;
  /** Opens the Follow modal. */
  onAddClick: () => void;
}

// One column, Clubs or Competitions, with its own pager.
const Column = ({
  id,
  title,
  column,
  pagerLabel,
  onUnfollow,
}: {
  id: string;
  title: string;
  column: FollowingColumn;
  pagerLabel: string;
  onUnfollow: (id: string) => void;
}) => (
  <div>
    <h3 id={id} className="following-settings-column-title">
      {title}
    </h3>
    <ul aria-labelledby={id} className="following-settings-list">
      {column.rows.map((row) => (
        <li key={row.id} className="following-settings-row">
          <ClubCrest {...row.crest} size="lg" />
          <span className="following-settings-name">
            {row.name}
            <span className="following-settings-detail">{row.detail}</span>
          </span>
          <Button pressed aria-label={`Unfollow ${row.name}`} onClick={() => onUnfollow(row.id)}>
            Following
          </Button>
        </li>
      ))}
      {/* {Array.from({ length: column.emptyRows }, (_, n) => (
        <li
          key={`empty-${n}`}
          className="following-settings-row following-settings-row-empty"
          aria-hidden="true"
        />
      ))} */}
    </ul>
    {column.pagination.total > 0 && (
      <Pager label={pagerLabel} {...column.pagination} onPageChange={column.setPage} />
    )}
  </div>
);

/**
 * Following: add a club or competition, the clubs and the competitions followed in two columns,
 * each paged five at a time, and suggestions.
 */
export const FollowingSettings = ({ following, onAddClick }: FollowingSettingsProps) => {
  const isEmpty = following.total === 0;

  return (
    <SettingsSection
      id="following"
      title="Following"
      intro="Everything on Home, the scores panel and the rumor tracker is filtered to these."
    >
      <button
        type="button"
        className="following-settings-add"
        aria-haspopup="dialog"
        onClick={onAddClick}
      >
        <Search size={15} aria-hidden="true" />
        Add a club or competition
      </button>

      {following.status === 'loading' && (
        <p className="following-settings-message" role="status">
          Loading what you follow…
        </p>
      )}

      {following.status === 'error' && (
        <div className="following-settings-message" role="alert">
          <p>Couldn’t load what you follow.</p>
          <Button onClick={following.retry}>Try again</Button>
        </div>
      )}

      {following.status === 'ready' && isEmpty && (
        <p className="following-settings-message">
          You don’t follow any clubs or competitions yet. Add one above.
        </p>
      )}

      {following.status === 'ready' && !isEmpty && (
        <div className="following-settings-columns">
          <Column
            id="following-clubs"
            title="Clubs"
            column={following.clubs}
            pagerLabel="Pages of clubs you follow"
            onUnfollow={following.unfollow}
          />
          <Column
            id="following-competitions"
            title="Competitions"
            column={following.competitions}
            pagerLabel="Pages of competitions you follow"
            onUnfollow={following.unfollow}
          />
        </div>
      )}

      {following.status === 'ready' && following.suggestions.length > 0 && (
        <div className="following-settings-suggested">
          <span>Suggested:</span>
          {following.suggestions.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              aria-label={`Follow ${s.name}`}
              onClick={() => following.follow(s.id)}
            />
          ))}
        </div>
      )}
    </SettingsSection>
  );
};
