import { Trash2 } from 'lucide-react';
import { useId } from 'react';
import { Button, Chip, Pager, StarRating, Switch } from '@/components/ui';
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

/**
 * Journalists & creators, laid out like News sources: the X note, "Find people and shows", each
 * followed creator with its switch, rating and remove, suggestions, and Add feed for a link.
 */
export const CreatorsSettings = ({ creators, search }: CreatorsSettingsProps) => {
  const errorId = useId();
  const isReady = creators.status === 'ready';
  const { addFeed } = creators;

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
          (Twitter) needs a paid API key, so it’s off for now.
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

      {isReady && (
        <>
          <CreatorSearch search={search} />

          <h3 className="creators-settings-title">
            You follow <span className="creators-settings-count">· {creators.followedCount}</span>
          </h3>

          {creators.followedCount === 0 ? (
            <p className="creators-settings-message">
              You don’t follow anyone yet. Search above, add a suggested one, or paste a link below.
            </p>
          ) : (
            <>
              <ul className="creators-settings-list" aria-label="People you follow">
                {creators.followed.map((creator) => (
                  <li key={creator.id} className="creators-settings-row">
                    <Switch
                      label={`${creator.enabled ? 'Turn off' : 'Turn on'} ${creator.name}`}
                      checked={creator.enabled}
                      onChange={(enabled) => creators.setEnabled(creator, enabled)}
                    />
                    <span className="creators-settings-about">
                      <span className="creators-settings-line">
                        <span
                          className={
                            creator.enabled
                              ? 'creators-settings-name'
                              : 'creators-settings-name creators-settings-name-off'
                          }
                        >
                          {creator.name}
                        </span>
                        <span className="creators-settings-kind">{creator.kindLabel}</span>
                        <CoverTags tags={creator.tags} />
                      </span>
                      <span className="creators-settings-detail">{creator.detail}</span>
                    </span>
                    <StarRating
                      label={`Reliability for ${creator.name}`}
                      value={creator.rating}
                      onChange={(rating) => creators.setRating(creator, rating)}
                    />
                    <span className="creators-settings-activity">{creator.activity}</span>
                    <button
                      type="button"
                      className="creators-settings-remove"
                      aria-label={`Remove ${creator.name}`}
                      title="Remove creator"
                      onClick={() => creators.remove(creator)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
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
        </>
      )}

      {isReady && creators.suggestions.length > 0 && (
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

      <form
        className="creators-settings-add"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          addFeed.submit();
        }}
      >
        <label className="creators-settings-field">
          <span className="visually-hidden">Apple Podcasts, YouTube or feed URL</span>
          <input
            type="url"
            className="creators-settings-input"
            placeholder="Paste an Apple Podcasts, YouTube or feed URL"
            value={addFeed.url}
            onChange={(event) => addFeed.setUrl(event.target.value)}
            aria-invalid={addFeed.error !== null}
            aria-describedby={addFeed.error ? errorId : undefined}
          />
        </label>
        <label className="creators-settings-field creators-settings-field-name">
          <span className="visually-hidden">Creator name (optional)</span>
          <input
            type="text"
            className="creators-settings-input creators-settings-input-name"
            placeholder="Name (optional)"
            value={addFeed.name}
            onChange={(event) => addFeed.setName(event.target.value)}
          />
        </label>
        <StarRating
          label="Reliability for the new creator"
          value={addFeed.rating}
          onChange={addFeed.setRating}
        />
        <Button
          type="submit"
          variant="primary"
          className="creators-settings-submit"
          disabled={addFeed.isChecking}
        >
          Add feed
        </Button>
      </form>
      <p className="creators-settings-status" role="status">
        {addFeed.status}
      </p>
      {addFeed.error && (
        <p id={errorId} className="creators-settings-error" role="alert">
          {addFeed.error}
        </p>
      )}
      {addFeed.ratingError && (
        <p className="creators-settings-error" role="alert">
          {addFeed.ratingError}
        </p>
      )}
    </SettingsSection>
  );
};
