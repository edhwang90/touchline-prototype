import { Button, Chip, Pager } from '@/components/ui';
import type { CreatorSearchState } from '../../hooks/useCreatorSearch';
import type { CreatorsState } from '../../hooks/useCreators';
import { PLATFORM } from '../../schemas/creator.schema';
import { CoverTags } from '../CoverTags';
import { CreatorSearch } from '../CreatorSearch';
import { SettingsSection } from '../SettingsSection';
import './CreatorsSettings.scss';

/** Props for CreatorsSettings. */
export interface CreatorsSettingsProps {
  /** Usually the result of `useCreators()`. */
  creators: CreatorsState;
  /** Usually the result of `useCreatorSearch()`. */
  search: CreatorSearchState;
}

/** Journalists & creators: the X note, "Find people and shows", who you follow, and suggestions. */
export const CreatorsSettings = ({ creators, search }: CreatorsSettingsProps) => {
  return (
    <SettingsSection
      id="people"
      title="Journalists & creators"
      intro="Follow individual reporters, insiders and creators. Their posts appear in your feed tagged with their name and your rating."
    >
      <p className="creators-settings-note">
        <span className="creators-settings-note-icon" aria-hidden="true">
          i
        </span>
        <span>
          Bluesky, Mastodon, YouTube, podcasts and newsletters work through their public feeds. X
          (Twitter) needs a paid API key on your server, so it’s off until you add one in Server
          &amp; data.
        </span>
      </p>

      {creators.status === 'loading' && (
        <p className="creators-settings-message" role="status">
          Loading journalists and creators…
        </p>
      )}

      {creators.status === 'error' && (
        <div className="creators-settings-message" role="alert">
          <p>Couldn’t load journalists and creators.</p>
          <Button onClick={creators.retry}>Try again</Button>
        </div>
      )}

      {creators.status === 'ready' && (
        <>
          <CreatorSearch search={search} creators={creators} />

          <div className="creators-settings-head">
            <h3 className="creators-settings-title">
              You follow <span className="creators-settings-count">· {creators.followedCount}</span>
            </h3>
            {creators.followedCount > 0 && (
              <span className="creators-settings-hint">Press Following to unfollow</span>
            )}
          </div>

          {creators.followedCount === 0 ? (
            <p className="creators-settings-message">
              You don’t follow anyone yet. Search above to find people and shows.
            </p>
          ) : (
            <>
              <ul className="creators-settings-cards" aria-label="People you follow">
                {creators.followed.map((creator) => (
                  <li key={creator.id} className="creators-settings-card">
                    <span
                      aria-hidden="true"
                      className={
                        creator.platform === 'podcast' || creator.platform === 'newsletter'
                          ? 'creators-settings-avatar creators-settings-avatar-square'
                          : 'creators-settings-avatar'
                      }
                    >
                      {creator.initials}
                    </span>
                    <span className="creators-settings-about">
                      <span className="creators-settings-name">{creator.name}</span>
                      <span className="creators-settings-subtitle">{creator.subtitle}</span>
                      <span className="creators-settings-tags">
                        <span
                          className={`creators-settings-badge creators-settings-badge-${creator.platform}`}
                        >
                          {PLATFORM[creator.platform].label}
                        </span>
                        <CoverTags tags={creator.tags} />
                        <span className="creators-settings-via">{creator.via}</span>
                      </span>
                    </span>
                    <Button
                      pressed
                      aria-label={`Unfollow ${creator.name}`}
                      onClick={() => creators.unfollow(creator.id)}
                    >
                      Following
                    </Button>
                  </li>
                ))}
              </ul>
              <Pager
                label="Pages of people you follow"
                {...creators.pagination}
                onPageChange={creators.setPage}
              />
            </>
          )}

          {creators.suggestions.length > 0 && (
            <div className="creators-settings-suggested">
              <span>Suggested:</span>
              {creators.suggestions.map((s) => (
                <Chip
                  key={s.id}
                  label={s.name}
                  detail={[PLATFORM[s.platform].label, ...s.covers].join(', ')}
                  aria-label={`Follow ${s.name} on ${PLATFORM[s.platform].label}`}
                  onClick={() => creators.follow(s.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </SettingsSection>
  );
};
