import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore, useUiStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all', hidden: [] });
    const { followModalOpen, fixturesScope } = useUiStore.getInitialState();
    useUiStore.setState({ followModalOpen, fixturesScope });
  });

  it('shows the rail, the feed and Fixtures, with no live panel', async () => {
    renderWithProviders(<HomePage />);
    expect(
      screen.getByRole('heading', { name: 'Latest from what you follow' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Liverpool' })).toBeInTheDocument();
    // 21 stories from the server, and 3 from Kop End Weekly, a creator the mock admin follows.
    expect(await screen.findByText('Showing 13 of 24')).toBeInTheDocument();
    const fixtures = screen.getByRole('complementary', { name: 'Fixtures' });
    expect(await within(fixtures).findByRole('tab', { name: /^Following/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByRole('heading', { name: 'Live now' })).not.toBeInTheDocument();
  });

  it('shows any mix of clubs and leagues from the rail, and remembers it in this browser', async () => {
    renderWithProviders(<HomePage />);
    const rail = screen.getByRole('complementary', { name: 'Following' });
    const toggle = (name: string) => within(rail).getByRole('button', { name });
    await screen.findByRole('button', { name: 'Champions League' });
    expect(toggle('Everything')).toHaveAttribute('aria-pressed', 'true');

    // Everything hides them all, then one is shown again.
    await userEvent.click(toggle('Everything'));
    expect(
      await screen.findByText(
        'Everything you follow is hidden. Show a club or league on the left to see its stories.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(toggle('Champions League'));
    expect(
      screen.getByRole('heading', { name: 'Latest from Champions League' }),
    ).toBeInTheDocument();
    expect(toggle('Champions League')).toHaveAttribute('aria-pressed', 'true');
    expect(toggle('Liverpool')).toHaveAttribute('aria-pressed', 'false');
    expect(toggle('Everything')).toHaveAttribute('aria-pressed', 'false');

    // A second one makes a mix, so the heading speaks for both.
    await userEvent.click(toggle('Liverpool'));
    expect(
      screen.getByRole('heading', { name: 'Latest from what you follow' }),
    ).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem('touchline-feed-filters') ?? '{}');
    expect(saved.state.hidden).not.toContain('Champions League');
    expect(saved.state.hidden).not.toContain('Liverpool');
    expect(saved.state.hidden).toContain('Premier League');
  });

  it('shows only the club or league double-clicked in the rail', async () => {
    renderWithProviders(<HomePage />);
    const rail = screen.getByRole('complementary', { name: 'Following' });
    await screen.findByRole('button', { name: 'Liverpool' });
    await userEvent.dblClick(within(rail).getByRole('button', { name: 'Liverpool' }));
    expect(screen.getByRole('heading', { name: 'Latest from Liverpool' })).toBeInTheDocument();
    const pressed = within(rail)
      .getAllByRole('button', { pressed: true })
      .map((button) => button.textContent);
    expect(pressed).toEqual(['LILiverpool']);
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
