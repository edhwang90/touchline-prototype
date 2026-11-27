import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { followTargetFixtures } from '@/features/following';
import { type CreatorSearchState, searchCreators } from '../../hooks/useCreatorSearch';
import { creatorFixtures } from '../../mocks/fixtures';
import type { Discovery } from '../../types/settings.types';
import { CreatorSearch } from './CreatorSearch';

const makeSearch = (discovery: Partial<Discovery> = {}): CreatorSearchState => {
  const state: Discovery = { query: '', searched: true, platform: 'all', club: null, ...discovery };
  const results = searchCreators(creatorFixtures, followTargetFixtures, state);
  return {
    ...state,
    ...results,
    results: results.results.map((c) => ({ ...c, tags: [] })),
    setQuery: vi.fn(),
    run: vi.fn(),
    clear: vi.fn(),
    setPlatform: vi.fn(),
    setClub: vi.fn(),
    setFollowed: vi.fn(),
  };
};

const makeLink = (linkError: string | null = null, canAddByLink = true) => ({
  link: '',
  setLink: vi.fn(),
  linkError,
  submitLink: vi.fn(),
  canAddByLink,
});

describe('CreatorSearch', () => {
  it('hides results until the user searches', async () => {
    const search = makeSearch({ searched: false });
    render(<CreatorSearch search={search} creators={makeLink()} />);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox'), 'k');
    expect(search.setQuery).toHaveBeenCalledWith('k');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(search.run).toHaveBeenCalledOnce();
  });

  it('lists results with platform tabs and counts', () => {
    render(<CreatorSearch search={makeSearch({ query: 'kop' })} creators={makeLink()} />);
    expect(screen.getByText(/Results for/)).toHaveTextContent('Results for “kop” · 1');
    expect(screen.getByRole('tab', { name: 'Podcasts 1' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'All 1' })).toHaveAttribute('aria-selected', 'true');
    const result = within(screen.getByRole('list', { name: 'Search results' })).getByRole(
      'listitem',
    );
    expect(result).toHaveTextContent('Kop End WeeklyPodcast');
    expect(result).toHaveTextContent('312 episodesNew episode 2 days agovia Podcast Index');
    expect(within(result).getByRole('button', { name: 'Unfollow Kop End Weekly' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('filters by platform and club, follows, and clears', async () => {
    const search = makeSearch();
    render(<CreatorSearch search={search} creators={makeLink()} />);
    await userEvent.click(screen.getByRole('tab', { name: 'YouTube 2' }));
    const clubs = screen.getByRole('group', { name: 'Narrow to' });
    expect(within(clubs).getByRole('button', { name: 'Everything I follow' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(within(clubs).getByRole('button', { name: 'Real Madrid' }));
    await userEvent.click(screen.getByRole('button', { name: 'Follow Red Pass' }));
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(search.setPlatform).toHaveBeenCalledWith('youtube');
    expect(search.setClub).toHaveBeenCalledWith('Real Madrid');
    expect(search.setFollowed).toHaveBeenCalledWith('cr-redpass', true);
    expect(search.clear).toHaveBeenCalledOnce();
  });

  it('says when a filter has no matches', () => {
    render(
      <CreatorSearch
        search={makeSearch({ club: 'La Liga', platform: 'youtube' })}
        creators={makeLink()}
      />,
    );
    expect(screen.getByText(/No matches for this filter yet/)).toBeInTheDocument();
  });

  it('adds a pasted link, and shows why one was refused', async () => {
    const creators = makeLink('Enter a link that starts with http:// or https://.');
    render(<CreatorSearch search={makeSearch({ searched: false })} creators={creators} />);
    const field = screen.getByRole('textbox', {
      name: 'Podcast feed, YouTube channel or profile URL',
    });
    expect(field).toHaveAccessibleDescription('Enter a link that starts with http:// or https://.');
    await userEvent.type(field, 'h');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(creators.setLink).toHaveBeenCalledWith('h');
    expect(creators.submitLink).toHaveBeenCalledOnce();
  });

  it('has no "Have a link?" for a guest', () => {
    render(
      <CreatorSearch search={makeSearch({ searched: false })} creators={makeLink(null, false)} />,
    );
    expect(screen.queryByText('Have a link?')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Podcast feed, YouTube channel or profile URL' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});
