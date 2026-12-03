import { Search } from 'lucide-react';
import { useId } from 'react';
import { Button, Modal, Pager, Tabs } from '@/components/ui';
import type { CreatorSearchState } from '../../hooks/useCreatorSearch';
import type { CreatorsState } from '../../hooks/useCreators';
import { PLATFORM } from '../../schemas/creator.schema';
import type { CreatorResult } from '../../types/settings.types';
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

/**
 * "Find people and shows": a search box that opens the search in a modal, the way the Follow modal
 * works for clubs, and "Have a link?" for the admin. The modal searches Apple Podcasts and
 * YouTube, filters by platform, and follows from the results.
 */
export const CreatorSearch = ({ search, creators }: CreatorSearchProps) => {
  const linkErrorId = useId();

  return (
    <div className="creator-search">
      <div className="creator-search-head">
        <h3 className="creator-search-title">Find people and shows</h3>
        <span className="creator-search-note">Results show active soccer shows only</span>
      </div>

      <button
        type="button"
        className="creator-search-field creator-search-open"
        aria-haspopup="dialog"
        onClick={search.open}
      >
        <Search size={15} aria-hidden="true" className="creator-search-icon" />
        Search podcasts, YouTube channels, reporters…
      </button>

      <Modal
        open={search.isOpen}
        onClose={search.close}
        title="Find people and shows"
        description="Search Apple Podcasts and YouTube. Results show active soccer shows only."
      >
        <form
          role="search"
          className="creator-search-form"
          onSubmit={(event) => {
            event.preventDefault();
            search.run();
          }}
        >
          <label className="creator-search-field">
            <Search size={13} aria-hidden="true" className="creator-search-icon" />
            <span className="visually-hidden">Search podcasts, channels and reporters</span>
            <input
              type="search"
              className="creator-search-input"
              placeholder="Podcast, channel or reporter"
              value={search.query}
              onChange={(event) => search.setQuery(event.target.value)}
              autoFocus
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
                Results for <strong>{search.label}</strong> · {search.pagination.total}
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
              {/* Narrow to is hidden for now: its club filter doesn't work correctly yet. Uncomment
                  this block to bring it back; useCreatorSearch still works out the pills.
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
              </div> */}

              <ul className="creator-search-results" aria-label="Search results">
                {search.results.map((result) => (
                  <li key={result.id} className="creator-search-result">
                    <span className="creator-search-about">
                      <span className="creator-search-name">{result.name}</span>
                      <span className="creator-search-detail">
                        {[
                          PLATFORM[result.platform].label,
                          result.handle,
                          result.stat,
                          result.freshness,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    {result.followedAt !== null ? (
                      <button
                        type="button"
                        className="creator-search-unfollow"
                        aria-label={`Unfollow ${result.name}`}
                        onClick={() => search.setFollowed(result.id, false)}
                      >
                        Unfollow
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="creator-search-follow"
                        aria-label={`Follow ${result.name}`}
                        onClick={() => search.setFollowed(result.id, true)}
                      >
                        + Follow
                      </button>
                    )}
                  </li>
                ))}
                {search.results.length === 0 && (
                  <li className="creator-search-empty">
                    {search.found === 0
                      ? 'No active soccer podcasts or channels match this search.'
                      : 'No matches for this filter yet. Try another platform.'}
                  </li>
                )}
              </ul>
              {search.results.length > 0 && (
                <Pager
                  label="Pages of search results"
                  {...search.pagination}
                  onPageChange={search.setPage}
                />
              )}
            </Tabs>
          </>
        )}
      </Modal>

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
