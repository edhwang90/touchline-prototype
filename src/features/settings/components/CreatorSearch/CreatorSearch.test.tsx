import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import {
  type CreatorSearchState,
  type FoundCreator,
  SEARCH_PER_PAGE,
  searchCreators,
  toFoundCreators,
} from '../../hooks/useCreatorSearch';
import { paginate } from '../../hooks/usePager';
import { creatorFixtures, creatorResultFixtures } from '../../mocks/fixtures';
import type { Discovery } from '../../types/settings.types';
import { CreatorSearch } from './CreatorSearch';

// Everything the mock directories find, as the mock admin sees it.
const everything = toFoundCreators(creatorResultFixtures, creatorFixtures, followTargetFixtures);

const makeSearch = (
  discovery: Partial<Discovery> = {},
  state: Partial<CreatorSearchState> = {},
  found: FoundCreator[] = everything,
  page = 0,
): CreatorSearchState => {
  const current: Discovery = {
    query: 'reds',
    submitted: 'reds',
    platform: 'all',
    club: null,
    ...discovery,
  };
  const results = searchCreators(found, followTargetFixtures, current);
  const pagination = paginate(results.results.length, page, SEARCH_PER_PAGE);
  return {
    ...current,
    ...results,
    status: current.submitted === null ? 'idle' : 'ready',
    failed: [],
    retry: vi.fn(),
    results: results.results
      .slice(pagination.from - 1, pagination.to)
      .map((c) => ({ ...c, tags: [] })),
    pagination,
    setPage: vi.fn(),
    isOpen: true,
    open: vi.fn(),
    close: vi.fn(),
    setQuery: vi.fn(),
    run: vi.fn(),
    clear: vi.fn(),
    setPlatform: vi.fn(),
    setClub: vi.fn(),
    setFollowed: vi.fn(),
    ...state,
  };
};

const NOT_SEARCHED = { query: '', submitted: null };

const makeLink = (linkError: string | null = null, canAddByLink = true) => ({
  link: '',
  setLink: vi.fn(),
  linkError,
  submitLink: vi.fn(),
  canAddByLink,
});

describe('CreatorSearch', () => {
  it('opens the search modal from the search box', async () => {
    const search = makeSearch(NOT_SEARCHED, { isOpen: false });
    render(<CreatorSearch search={search} creators={makeLink()} />);
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Search podcasts, YouTube channels, reporters…' }),
    );
    expect(search.open).toHaveBeenCalledOnce();
  });

  it('searches what is typed in the modal, and closes', async () => {
    const search = makeSearch(NOT_SEARCHED);
    render(<CreatorSearch search={search} creators={makeLink()} />);
    const modal = screen.getByRole('dialog', { name: 'Find people and shows' });
    expect(within(modal).getByRole('searchbox')).toHaveFocus();
    expect(within(modal).queryByRole('tablist')).not.toBeInTheDocument();
    expect(within(modal).queryByRole('status')).not.toBeInTheDocument();
    await userEvent.type(within(modal).getByRole('searchbox'), 'k');
    expect(search.setQuery).toHaveBeenCalledWith('k');
    await userEvent.click(within(modal).getByRole('button', { name: 'Search' }));
    expect(search.run).toHaveBeenCalledOnce();
    await userEvent.click(within(modal).getByRole('button', { name: 'Close' }));
    expect(search.close).toHaveBeenCalled();
  });

  it('says it is searching both directories', () => {
    render(<CreatorSearch search={makeSearch({}, { status: 'loading' })} creators={makeLink()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Searching Apple Podcasts and YouTube…');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('says when it couldn’t search, and tries again', async () => {
    const search = makeSearch({}, { status: 'error' });
    render(<CreatorSearch search={search} creators={makeLink()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t search right now.');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(search.retry).toHaveBeenCalledOnce();
  });

  it('lists results with platform tabs and counts, and Unfollow on followed ones', () => {
    render(<CreatorSearch search={makeSearch()} creators={makeLink()} />);
    expect(screen.getByText(/Results for/)).toHaveTextContent('Results for “reds” · 8');
    expect(screen.getByRole('tab', { name: 'All 8' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Podcasts 4' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'YouTube 4' })).toBeInTheDocument();
    const [kopEnd, , anfieldHour] = within(
      screen.getByRole('list', { name: 'Search results' }),
    ).getAllByRole('listitem');
    expect(kopEnd).toHaveTextContent(
      'Kop End Weekly: a Liverpool FC podcast' +
        'Podcast · Kop End Media · 312 episodes · New episode 2 days ago' +
        'Unfollow',
    );
    expect(
      within(kopEnd!).getByRole('button', {
        name: 'Unfollow Kop End Weekly: a Liverpool FC podcast',
      }),
    ).toBeInTheDocument();
    expect(
      within(anfieldHour!).getByRole('button', { name: 'Follow The Anfield Hour' }),
    ).toHaveTextContent('+ Follow');
  });

  it('shows seven results a page, with a pager to the rest', async () => {
    const search = makeSearch();
    const { rerender } = render(<CreatorSearch search={search} creators={makeLink()} />);
    const results = screen.getByRole('list', { name: 'Search results' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(7);
    const pager = screen.getByRole('navigation', { name: 'Pages of search results' });
    expect(pager).toHaveTextContent('Showing 1–7 of 8');
    await userEvent.click(within(pager).getByRole('button', { name: 'Next page' }));
    expect(search.setPage).toHaveBeenCalledWith(1);

    rerender(<CreatorSearch search={makeSearch({}, {}, everything, 1)} creators={makeLink()} />);
    expect(
      within(results)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual([expect.stringContaining('The Tactics Board')]);
    expect(screen.getByText(/Results for/)).toHaveTextContent('Results for “reds” · 8');
  });

  it('filters by platform, follows, and clears', async () => {
    const search = makeSearch();
    render(<CreatorSearch search={search} creators={makeLink()} />);
    await userEvent.click(screen.getByRole('tab', { name: 'YouTube 4' }));
    // Narrow to is hidden for now (see CreatorSearch.tsx). Uncomment with it.
    // const clubs = screen.getByRole('group', { name: 'Narrow to' });
    // expect(
    //   within(clubs)
    //     .getAllByRole('button')
    //     .map((pill) => pill.textContent),
    // ).toEqual(['Everything I follow', 'Liverpool', 'Real Madrid', 'Premier League']);
    // await userEvent.click(within(clubs).getByRole('button', { name: 'Real Madrid' }));
    expect(screen.queryByRole('group', { name: 'Narrow to' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Follow The Anfield Hour' }));
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(search.setPlatform).toHaveBeenCalledWith('youtube');
    // expect(search.setClub).toHaveBeenCalledWith('Real Madrid');
    expect(search.setFollowed).toHaveBeenCalledWith(
      'result:https://feeds.example.com/anfield-hour',
      true,
    );
    expect(search.clear).toHaveBeenCalledOnce();
  });

  it('says when a filter has no matches', () => {
    const podcasts = everything.filter((c) => c.platform === 'podcast');
    render(
      <CreatorSearch
        search={makeSearch({ platform: 'youtube' }, {}, podcasts)}
        creators={makeLink()}
      />,
    );
    expect(
      screen.getByText('No matches for this filter yet. Try another platform.'),
    ).toBeInTheDocument();
  });

  it('says when the search found nothing at all', () => {
    render(<CreatorSearch search={makeSearch({}, {}, [])} creators={makeLink()} />);
    expect(screen.getByText(/Results for/)).toHaveTextContent('Results for “reds” · 0');
    expect(
      screen.getByText('No active soccer podcasts or channels match this search.'),
    ).toBeInTheDocument();
  });

  it('says which directory it couldn’t reach, and shows the other’s results', () => {
    const podcasts = everything.filter((c) => c.platform === 'podcast');
    const { unmount } = render(
      <CreatorSearch
        search={makeSearch({}, { failed: ['YouTube'] }, podcasts)}
        creators={makeLink()}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Couldn’t reach YouTube this time, so these are podcasts only.',
    );
    expect(screen.getByRole('tab', { name: 'Podcasts 4' })).toBeInTheDocument();
    unmount();

    render(
      <CreatorSearch
        search={makeSearch({}, { failed: ['Apple Podcasts'] })}
        creators={makeLink()}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Couldn’t reach Apple Podcasts this time, so these are YouTube channels only.',
    );
  });

  it('adds a pasted link, and shows why one was refused', async () => {
    const creators = makeLink('Enter a link that starts with http:// or https://.');
    render(
      <CreatorSearch search={makeSearch(NOT_SEARCHED, { isOpen: false })} creators={creators} />,
    );
    const field = screen.getByRole('textbox', {
      name: 'Podcast feed, YouTube channel or profile URL',
    });
    expect(field).toHaveAccessibleDescription('Enter a link that starts with http:// or https://.');
    await userEvent.type(field, 'h');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(creators.setLink).toHaveBeenCalledWith('h');
    expect(creators.submitLink).toHaveBeenCalledOnce();
  });

  it('has no "Have a link?" for anyone but the admin', () => {
    render(
      <CreatorSearch
        search={makeSearch(NOT_SEARCHED, { isOpen: false })}
        creators={makeLink(null, false)}
      />,
    );
    expect(screen.queryByText('Have a link?')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Podcast feed, YouTube channel or profile URL' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Search podcasts, YouTube channels, reporters…' }),
    ).toBeInTheDocument();
  });
});
