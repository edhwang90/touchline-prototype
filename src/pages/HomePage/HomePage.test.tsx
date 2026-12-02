import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore, useUiStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all', scope: null });
    useUiStore.setState({ followModalOpen: false, liveTab: 'following' });
  });

  it('shows the rail and the feed, with the live panel hidden for now', async () => {
    renderWithProviders(<HomePage />);
    expect(
      screen.getByRole('heading', { name: 'Latest from what you follow' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Liverpool' })).toBeInTheDocument();
    // 21 stories from the server, and 3 from Kop End Weekly, a creator the mock admin follows.
    expect(await screen.findByText('Showing 13 of 24')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /^Following/ })).not.toBeInTheDocument();
  });

  it('filters the feed by the club picked in the rail', async () => {
    renderWithProviders(<HomePage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Champions League' }));
    expect(
      screen.getByRole('heading', { name: 'Latest from Champions League' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Champions League' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('follows a club from the Follow modal', async () => {
    renderWithProviders(<HomePage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Follow a club or league' }));
    const dialog = screen.getByRole('dialog', { name: 'Follow a club or league' });
    await userEvent.type(within(dialog).getByLabelText('Search clubs or leagues'), 'ars');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Follow Arsenal' }));
    const rail = screen.getByRole('complementary', { name: 'Following' });
    expect(await within(rail).findByRole('button', { name: 'Arsenal New' })).toBeInTheDocument();
  });
});
