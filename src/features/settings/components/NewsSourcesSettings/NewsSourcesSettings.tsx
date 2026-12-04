import { Trash2 } from 'lucide-react';
import { useId } from 'react';
import { Button, Chip, Pager, StarRating, Switch } from '@/components/ui';
import { FEED_TYPES, type NewsSourcesState } from '../../hooks/useNewsSources';
import { CoverTags } from '../CoverTags';
import { SettingsSection } from '../SettingsSection';
import './NewsSourcesSettings.scss';

/** Props for NewsSourcesSettings. */
export interface NewsSourcesSettingsProps {
  /** Usually the result of `useNewsSources()`. */
  sources: NewsSourcesState;
}

/**
 * News sources: each catalog source and each of the user's own feeds with its switch, rating and
 * activity, suggestions, and Add feed with its check.
 */
export const NewsSourcesSettings = ({ sources }: NewsSourcesSettingsProps) => {
  const errorId = useId();
  const isReady = sources.status === 'ready';
  const { addFeed } = sources;

  return (
    <SettingsSection
      id="sources"
      title="News sources"
      intro="RSS feeds Touchline reads for news, transfers and rumors. Your star rating shows on every story and weights rumor confidence."
    >
      {sources.status === 'loading' && (
        <p className="news-sources-settings-message" role="status">
          Loading news sources…
        </p>
      )}

      {sources.status === 'error' && (
        <div className="news-sources-settings-message" role="alert">
          <p>Couldn’t load news sources.</p>
          <Button onClick={sources.retry}>Try again</Button>
        </div>
      )}

      {isReady && sources.pagination.total === 0 && (
        <p className="news-sources-settings-message">
          No news sources yet. Add a suggested one or paste a feed URL below.
        </p>
      )}

      {isReady && sources.pagination.total > 0 && (
        <>
          <ul className="news-sources-settings-list" aria-label="News sources">
            {sources.sources.map((source) => (
              <li key={source.id} className="news-sources-settings-row">
                <Switch
                  label={`${source.enabled ? 'Turn off' : 'Turn on'} ${source.label}`}
                  checked={source.enabled}
                  onChange={(enabled) => sources.setEnabled(source, enabled)}
                />
                <span className="news-sources-settings-about">
                  <span className="news-sources-settings-head">
                    <span
                      className={
                        source.enabled
                          ? 'news-sources-settings-name'
                          : 'news-sources-settings-name news-sources-settings-name-off'
                      }
                    >
                      {source.name}
                    </span>
                    <span className="news-sources-settings-kind">{source.kindLabel}</span>
                    <CoverTags tags={source.tags} />
                  </span>
                  <span className="news-sources-settings-url">{source.url}</span>
                </span>
                <StarRating
                  label={`Reliability for ${source.label}`}
                  value={source.rating}
                  onChange={(rating) => sources.setRating(source, rating)}
                />
                <span className="news-sources-settings-activity">{source.activity}</span>
                {source.removable ? (
                  <button
                    type="button"
                    className="news-sources-settings-remove"
                    aria-label={`Remove ${source.label}`}
                    title="Remove source"
                    onClick={() => sources.remove(source)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                ) : (
                  // Guests can only switch catalog sources off; this keeps the columns lined up.
                  <span className="news-sources-settings-remove-spacer" aria-hidden="true" />
                )}
              </li>
            ))}
          </ul>
          <Pager label="News source pages" {...sources.pagination} onPageChange={sources.setPage} />
        </>
      )}

      {isReady && sources.suggestions.length > 0 && (
        <div className="news-sources-settings-suggested">
          <span>Suggested:</span>
          {sources.suggestions.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              detail={s.suggestionReason ?? undefined}
              aria-label={`Add ${s.name} as a news source`}
              onClick={() => sources.add(s)}
            />
          ))}
        </div>
      )}

      <form
        className="news-sources-settings-add"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          addFeed.submit();
        }}
      >
        <label className="news-sources-settings-field">
          <span className="visually-hidden">RSS feed URL</span>
          <input
            type="url"
            className="news-sources-settings-input"
            placeholder="Paste an RSS or Atom feed URL"
            value={addFeed.url}
            onChange={(event) => addFeed.setUrl(event.target.value)}
            aria-invalid={addFeed.error !== null}
            aria-describedby={addFeed.error ? errorId : undefined}
          />
        </label>
        <div className="news-sources-settings-add-row">
          <label className="news-sources-settings-field">
            <span className="visually-hidden">Feed name (optional)</span>
            <input
              type="text"
              className="news-sources-settings-input news-sources-settings-input-name"
              placeholder="Name (optional)"
              value={addFeed.name}
              onChange={(event) => addFeed.setName(event.target.value)}
            />
          </label>
          <label>
            <span className="visually-hidden">Feed type</span>
            <select
              className="news-sources-settings-type"
              required
              value={addFeed.kind}
              onChange={(event) => addFeed.setKind(event.target.value)}
              aria-invalid={addFeed.kindError !== null}
            >
              <option value="" disabled>
                Type
              </option>
              {FEED_TYPES.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
          </label>
          <StarRating
            label="Reliability for the new feed"
            value={addFeed.rating}
            onChange={addFeed.setRating}
          />
          <Button
            type="submit"
            variant="primary"
            className="news-sources-settings-submit"
            disabled={addFeed.isChecking}
          >
            Add feed
          </Button>
        </div>
      </form>
      <p className="news-sources-settings-status" role="status">
        {addFeed.status}
      </p>
      {addFeed.error && (
        <p id={errorId} className="news-sources-settings-error" role="alert">
          {addFeed.error}
        </p>
      )}
      {addFeed.kindError && (
        <p className="news-sources-settings-error" role="alert">
          {addFeed.kindError}
        </p>
      )}
      {addFeed.ratingError && (
        <p className="news-sources-settings-error" role="alert">
          {addFeed.ratingError}
        </p>
      )}
    </SettingsSection>
  );
};
