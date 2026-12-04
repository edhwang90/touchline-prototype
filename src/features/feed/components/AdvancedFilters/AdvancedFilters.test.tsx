import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore } from '@/store';
import { renderWithProviders } from '@/test/renderWithProviders';
import { selectableDays } from '../../hooks/useFeed';
import { FeedFilters } from '../FeedFilters';
import { AdvancedFilters } from './AdvancedFilters';

const panel = () => screen.getByRole('complementary', { name: 'Advanced filters' });

describe('AdvancedFilters', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ advancedOpen: false });
  });

  it('is out of reach until opened', () => {
    renderWithProviders(<AdvancedFilters />);
    expect(panel()).toHaveAttribute('inert');
    act(() => useFeedFiltersStore.setState({ advancedOpen: true }));
    expect(panel()).not.toHaveAttribute('inert');
  });

  it('searches the feed as the user types', async () => {
    useFeedFiltersStore.setState({ advancedOpen: true, search: '' });
    renderWithProviders(<AdvancedFilters />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'Kop End');
    expect(useFeedFiltersStore.getState().search).toBe('Kop End');
  });

  it('narrows to a date range, and keeps To from coming before From', async () => {
    useFeedFiltersStore.setState({ advancedOpen: true, from: '', to: '' });
    renderWithProviders(<AdvancedFilters />);
    const { earliest, latest } = selectableDays(new Date());
    const from = screen.getByLabelText('From');
    const to = screen.getByLabelText('To');
    await userEvent.type(from, earliest);
    await userEvent.type(to, latest);
    expect(useFeedFiltersStore.getState()).toMatchObject({ from: earliest, to: latest });
    expect(to).toHaveAttribute('min', earliest);
    expect(from).toHaveAttribute('max', latest);
    expect(screen.getByRole('group', { name: 'Date range' })).toContainElement(from);
  });

  it('offers only days with stories: none after today, none before they are pruned', async () => {
    useFeedFiltersStore.setState({ advancedOpen: true, from: '', to: '' });
    renderWithProviders(<AdvancedFilters />);
    const { earliest, latest } = selectableDays(new Date());
    const from = screen.getByLabelText('From');
    const to = screen.getByLabelText('To');
    expect(from).toHaveAttribute('min', earliest);
    expect(to).toHaveAttribute('max', latest);
    await userEvent.type(to, '2099-01-01');
    await userEvent.type(from, '2000-01-01');
    expect(useFeedFiltersStore.getState()).toMatchObject({ from: '', to: '' });
  });

  it('lists the sources by type with ticks, and an All sources tick that is partly ticked when some are', async () => {
    useFeedFiltersStore.setState({ advancedOpen: true, excludedSources: [] });
    renderWithProviders(<AdvancedFilters />);
    const sources = await screen.findByRole('group', { name: 'Sources' });
    // The list shows once the sources load.
    const all = await within(sources).findByRole('checkbox', { name: 'All sources' });
    const blogs = within(sources).getByRole('group', { name: 'Blogs' });
    const blog = within(blogs).getByRole('checkbox', { name: 'Transfer blog' });
    expect(all).toBeChecked();
    expect(blog).toBeChecked();

    await userEvent.click(blog);
    expect(blog).not.toBeChecked();
    expect(all).not.toBeChecked();
    expect(all).toHaveProperty('indeterminate', true);
    expect(useFeedFiltersStore.getState().excludedSources).toEqual(['Transfer blog']);

    await userEvent.click(all);
    for (const box of within(sources).getAllByRole('checkbox')) expect(box).toBeChecked();
    expect(all).toHaveProperty('indeterminate', false);
  });

  it('shows only the source double-clicked, and says so on hover', async () => {
    useFeedFiltersStore.setState({ advancedOpen: true, excludedSources: [] });
    renderWithProviders(<AdvancedFilters />);
    const sources = await screen.findByRole('group', { name: 'Sources' });
    // Followed creators load on their own: wait for the mock admin's podcast too.
    await within(sources).findByRole('group', { name: 'Podcasts' });
    const blog = within(sources).getByRole('checkbox', { name: 'Transfer blog' });

    await userEvent.hover(blog);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Double-click for exclusive filter');
    await userEvent.unhover(blog);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await userEvent.dblClick(blog);
    const ticked = within(sources).getAllByRole('checkbox', { checked: true });
    expect(ticked.map((box) => box.closest('label')?.textContent)).toEqual(['Transfer blog']);
  });

  it('clears the type, search, dates and sources, but not the sort or what the rail hides', async () => {
    useFeedFiltersStore.setState({
      advancedOpen: true,
      type: 'rumor',
      search: 'Kop End',
      from: '2026-11-25',
      to: '2026-11-27',
      excludedSources: ['Transfer blog'],
      sort: 'oldest',
      hidden: ['Liverpool'],
    });
    renderWithProviders(<AdvancedFilters />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(useFeedFiltersStore.getState()).toMatchObject({
      type: 'all',
      search: '',
      from: '',
      to: '',
      excludedSources: [],
      sort: 'oldest',
      hidden: ['Liverpool'],
    });
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
  });

  it('closes and hands focus back to the button that opened it', async () => {
    renderWithProviders(
      <>
        <FeedFilters />
        <AdvancedFilters />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Advanced filters' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close advanced filters' }));
    expect(panel()).toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Advanced filters' })).toHaveFocus();
  });
});
