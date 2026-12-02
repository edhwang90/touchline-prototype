import { Search } from 'lucide-react';
import { useId } from 'react';
import { Button, Tabs } from '@/components/ui';
import type { CreatorSearchState } from '../../hooks/useCreatorSearch';
import type { CreatorsState } from '../../hooks/useCreators';
import { PLATFORM } from '../../schemas/creator.schema';
import type { CreatorPlatform, CreatorResult } from '../../types/settings.types';
import { CoverTags } from '../CoverTags';
import './CreatorSearch.scss';

// What a search shows when one directory couldn't be reached.
const ONLY_THE_OTHER: Record<CreatorResult['foundVia'], string> = {
  YouTube: 'Couldn’t reach YouTube this time, so these are podcasts only.',
  'Apple Podcasts': 'Couldn’t reach Apple Podcasts this time, so these are YouTube channels only.',
};

/** Props for CreatorSearch. */
export interface CreatorSearchProps {
  /** Usually the result of `useCreatorSearch()`. */
  search: CreatorSearchState;
  /** "Have a link?", from `useCreators()`. Shown only when `canAddByLink`. */
  creators: Pick<CreatorsState, 'link' | 'setLink' | 'linkError' | 'submitLink' | 'canAddByLink'>;
}

const isSquare = (platform: CreatorPlatform) => platform === 'podcast' || platform === 'newsletter';

/**
 * "Find people and shows": search Apple Podcasts and YouTube, filter by platform and club, follow,
 * or paste a link.
 */
export const CreatorSearch = ({ search, creators }: CreatorSearchProps) => {
  const linkErrorId = useId();

  return (
    <div className="creator-search">
      <div className="creator-search-head">
        <h3 className="creator-search-title">Find people and shows</h3>
        <span className="creator-search-note">Results show active soccer shows only</span>
      </div>

      <form
        role="search"
        className="creator-search-form"
        onSubmit={(event) => {
          event.preventDefault();
          search.run();
        }}
      >
        <label className="creator-search-field">
          <Search size={15} aria-hidden="true" className="creator-search-icon" />
          <span className="visually-hidden">Search podcasts, channels and reporters</span>
          <input
            type="search"
            className="creator-search-input"
            placeholder="Search podcasts, YouTube channels, reporters…"
            value={search.query}
            onChange={(event) => search.setQuery(event.target.value)}
          />
        </label>
        <Button type="submit" variant="primary" className="creator-search-submit">
          Search
        </Button>
      </form>

      {search.status === 'loading' && (
        <p className="creator-search-message" role="status">
          Searching Apple Podcasts and YouTube…
        </p>
      )}

      {search.status === 'error' && (
        <div className="creator-search-message" role="alert">
          <p>Couldn’t search right now.</p>
          <Button onClick={search.retry}>Try again</Button>
        </div>
      )}

      {search.status === 'ready' && (
        <>
          <div className="creator-search-summary">
            <p aria-live="polite">
              Results for <strong>{search.label}</strong> · {search.results.length}
            </p>
            <button type="button" className="creator-search-clear" onClick={search.clear}>
              Clear
            </button>
          </div>
          {search.failed.map((directory) => (
            <p key={directory} className="creator-search-message" role="status">
              {ONLY_THE_OTHER[directory]}
            </p>
          ))}

          <Tabs
            label="Platform"
            variant="pill"
            tabs={search.tabs}
            value={search.platform}
            onChange={search.setPlatform}
          >
            <div role="group" aria-label="Narrow to" className="creator-search-clubs">
              <span aria-hidden="true">Narrow to:</span>
              {search.clubs.map((pill) => (
                <Button
                  key={pill.label}
                  variant="pill"
                  pressed={pill.isPressed}
                  onClick={() => search.setClub(pill.club)}
                >
                  {pill.label}
                </Button>
              ))}
            </div>

            <ul className="creator-search-results" aria-label="Search results">
              {search.results.map((result) => {
                const isFollowed = result.followedAt !== null;
                return (
                  <li key={result.id} className="creator-search-result">
                    <span
                      aria-hidden="true"
                      className={
                        isSquare(result.platform)
                          ? 'creator-search-avatar creator-search-avatar-square'
                          : 'creator-search-avatar'
                      }
                    >
                      {result.initials}
                    </span>
                    <span className="creator-search-about">
                      <span className="creator-search-name-line">
                        <span className="creator-search-name">{result.name}</span>
                        <span
                          className={`creator-search-badge creator-search-badge-${result.platform}`}
                        >
                          {PLATFORM[result.platform].label}
                        </span>
                        <CoverTags tags={result.tags} />
                      </span>
                      {result.about && (
                        <span className="creator-search-description">{result.about}</span>
                      )}
                      <span className="creator-search-meta">
                        {result.stat && <span>{result.stat}</span>}
                        {result.freshness && <span>{result.freshness}</span>}
                        <span>via {result.foundVia}</span>
                      </span>
                    </span>
                    <Button
                      pressed={isFollowed}
                      aria-label={`${isFollowed ? 'Unfollow' : 'Follow'} ${result.name}`}
                      onClick={() => search.setFollowed(result.id, !isFollowed)}
                    >
                      {isFollowed ? 'Following' : 'Follow'}
                    </Button>
                  </li>
                );
              })}
              {search.results.length === 0 && (
                <li className="creator-search-empty">
                  {search.found === 0
                    ? 'No active soccer podcasts or channels match this search.'
                    : 'No matches for this filter yet. Try another platform or club.'}
                </li>
              )}
            </ul>
          </Tabs>
        </>
      )}

      {creators.canAddByLink && (
        <form
          className="creator-search-link"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            creators.submitLink();
          }}
        >
          <span className="creator-search-note" aria-hidden="true">
            Have a link?
          </span>
          <label className="creator-search-link-field">
            <span className="visually-hidden">Podcast feed, YouTube channel or profile URL</span>
            <input
              type="url"
              className="creator-search-link-input"
              placeholder="Paste a podcast feed, YouTube channel or profile URL"
              value={creators.link}
              onChange={(event) => creators.setLink(event.target.value)}
              aria-invalid={creators.linkError !== null}
              aria-describedby={creators.linkError ? linkErrorId : undefined}
            />
          </label>
          <Button type="submit">Add</Button>
        </form>
      )}
      {creators.canAddByLink && creators.linkError && (
        <p id={linkErrorId} className="creator-search-error" role="alert">
          {creators.linkError}
        </p>
      )}
    </div>
  );
};
