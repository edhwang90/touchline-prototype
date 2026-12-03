import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { FollowingSettingsState } from '../../hooks/useFollowingSettings';
import { FollowingSettings } from './FollowingSettings';

const makeFollowing = (
  overrides: Partial<FollowingSettingsState> = {},
): FollowingSettingsState => ({
  status: 'ready',
  retry: vi.fn(),
  total: 2,
  clubs: {
    rows: [
      {
        id: 'ft-liverpool',
        name: 'Liverpool',
        detail: 'Premier League',
        crest: { code: 'LI', kind: 'club' },
      },
    ],
    emptyRows: 4,
    pagination: { page: 0, pageCount: 1, from: 1, to: 1, total: 1 },
    setPage: vi.fn(),
  },
  competitions: {
    rows: [
      {
        id: 'ft-la-liga',
        name: 'La Liga',
        detail: 'Spain',
        crest: { code: 'LL', kind: 'league' },
      },
    ],
    emptyRows: 4,
    pagination: { page: 0, pageCount: 1, from: 1, to: 1, total: 1 },
    setPage: vi.fn(),
  },
  suggestions: [{ id: 'ft-chelsea', name: 'Chelsea' }],
  follow: vi.fn(),
  unfollow: vi.fn(),
  ...overrides,
});

describe('FollowingSettings', () => {
  it('lists followed clubs and competitions in their own columns', () => {
    render(<FollowingSettings following={makeFollowing()} onAddClick={vi.fn()} />);
    const clubs = screen.getByRole('list', { name: 'Clubs' });
    expect(clubs).toHaveTextContent('LiverpoolPremier League');
    expect(screen.getByRole('list', { name: 'Competitions' })).toHaveTextContent('La LigaSpain');
    // Each column pages on its own.
    expect(screen.getByRole('navigation', { name: 'Pages of clubs you follow' })).toHaveTextContent(
      'Showing 1–1 of 1',
    );
    expect(
      screen.getByRole('navigation', { name: 'Pages of competitions you follow' }),
    ).toHaveTextContent('Showing 1–1 of 1');
  });

  it('fills each column to five rows with blanks screen readers skip, so the pagers line up', () => {
    render(<FollowingSettings following={makeFollowing()} onAddClick={vi.fn()} />);
    for (const name of ['Clubs', 'Competitions']) {
      const list = screen.getByRole('list', { name });
      expect(list.querySelectorAll('li')).toHaveLength(5);
      expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    }
  });

  it('turns each column’s pages on its own', async () => {
    const following = makeFollowing({
      total: 7,
      clubs: {
        ...makeFollowing().clubs,
        pagination: { page: 0, pageCount: 2, from: 1, to: 5, total: 6 },
      },
    });
    render(<FollowingSettings following={following} onAddClick={vi.fn()} />);
    const clubPages = screen.getByRole('navigation', { name: 'Pages of clubs you follow' });
    await userEvent.click(within(clubPages).getByRole('button', { name: 'Next page' }));
    expect(following.clubs.setPage).toHaveBeenCalledWith(1);
    expect(following.competitions.setPage).not.toHaveBeenCalled();
  });

  it('unfollows from a row and follows a suggestion', async () => {
    const following = makeFollowing();
    render(<FollowingSettings following={following} onAddClick={vi.fn()} />);
    const row = within(screen.getByRole('list', { name: 'Clubs' })).getByRole('listitem');
    const unfollow = within(row).getByRole('button', { name: 'Unfollow Liverpool' });
    expect(unfollow).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(unfollow);
    await userEvent.click(screen.getByRole('button', { name: 'Follow Chelsea' }));
    expect(following.unfollow).toHaveBeenCalledWith('ft-liverpool');
    expect(following.follow).toHaveBeenCalledWith('ft-chelsea');
  });

  it('opens the Follow modal from the add field', async () => {
    const onAddClick = vi.fn();
    render(<FollowingSettings following={makeFollowing()} onAddClick={onAddClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a club or competition' }));
    expect(onAddClick).toHaveBeenCalledOnce();
  });

  it('says when nothing is followed', () => {
    const empty = { page: 0, pageCount: 1, from: 0, to: 0, total: 0 };
    const following = makeFollowing({
      total: 0,
      clubs: { rows: [], emptyRows: 5, pagination: empty, setPage: vi.fn() },
      competitions: { rows: [], emptyRows: 5, pagination: empty, setPage: vi.fn() },
    });
    render(<FollowingSettings following={following} onAddClick={vi.fn()} />);
    expect(screen.getByText(/You don’t follow any clubs or competitions yet/)).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <FollowingSettings following={makeFollowing({ status: 'loading' })} onAddClick={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading what you follow…');

    const following = makeFollowing({ status: 'error' });
    rerender(<FollowingSettings following={following} onAddClick={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(following.retry).toHaveBeenCalledOnce();
  });
});
