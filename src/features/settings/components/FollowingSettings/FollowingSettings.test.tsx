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
  pagination: { page: 0, pageCount: 1, from: 1, to: 2, total: 2 },
  setPage: vi.fn(),
  clubs: [
    {
      id: 'ft-liverpool',
      name: 'Liverpool',
      detail: 'Premier League',
      crest: { code: 'LI', kind: 'club', tone: 'red' },
    },
  ],
  competitions: [
    {
      id: 'ft-la-liga',
      name: 'La Liga',
      detail: 'Spain',
      crest: { code: 'LL', kind: 'league', tone: 'accent' },
    },
  ],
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
    expect(screen.getByRole('navigation', { name: /Pages of clubs/ })).toHaveTextContent(
      'Showing 1–2 of 2',
    );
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
    const following = makeFollowing({
      clubs: [],
      competitions: [],
      pagination: { page: 0, pageCount: 1, from: 0, to: 0, total: 0 },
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
