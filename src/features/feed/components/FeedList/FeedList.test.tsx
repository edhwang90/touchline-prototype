import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { storyFixtures } from '../../mocks/fixtures';
import type { FeedState } from '../../types/feed.types';
import { FeedList } from './FeedList';

const feed = (overrides: Partial<FeedState> = {}): FeedState => ({
  stories: storyFixtures.slice(0, 10),
  total: storyFixtures.length,
  scope: null,
  allHidden: false,
  filtered: false,
  status: 'ready',
  hasMore: true,
  nextCount: 8,
  isLoadingMore: false,
  freshFrom: null,
  loadMore: vi.fn(),
  retry: vi.fn(),
  ...overrides,
});

describe('FeedList', () => {
  it('lists the stories with a count', () => {
    renderWithProviders(<FeedList feed={feed()} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByText('Showing 10 of 21')).toBeInTheDocument();
  });

  it('highlights only the stories the last Load more added', () => {
    renderWithProviders(
      <FeedList feed={feed({ stories: storyFixtures.slice(0, 18), freshFrom: 10 })} />,
    );
    const rows = screen.getAllByRole('listitem');
    const fresh = rows.map((row) => row.classList.contains('story-row-fresh'));
    expect(fresh.indexOf(true)).toBe(10);
    expect(fresh.filter(Boolean)).toHaveLength(8);
  });

  it('asks for more stories', async () => {
    const state = feed();
    renderWithProviders(<FeedList feed={state} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load 8 more' }));
    expect(state.loadMore).toHaveBeenCalledOnce();
  });

  it('says when everything is loaded', () => {
    renderWithProviders(<FeedList feed={feed({ stories: storyFixtures, hasMore: false })} />);
    expect(screen.queryByRole('button', { name: /^Load/ })).not.toBeInTheDocument();
    expect(screen.getByText('You’re all caught up.')).toBeInTheDocument();
  });

  it('shows a loading message', () => {
    renderWithProviders(<FeedList feed={feed({ status: 'loading', stories: [] })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading stories…');
  });

  it('offers a retry on error', async () => {
    const state = feed({ status: 'error', stories: [] });
    renderWithProviders(<FeedList feed={state} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load stories.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(state.retry).toHaveBeenCalledOnce();
  });

  it('shows an empty message', () => {
    renderWithProviders(<FeedList feed={feed({ stories: [], total: 0, hasMore: false })} />);
    expect(screen.getByText(/Nothing from what you follow yet/)).toBeInTheDocument();
  });

  it('says when nothing matches the filters', () => {
    renderWithProviders(
      <FeedList feed={feed({ stories: [], total: 0, hasMore: false, filtered: true })} />,
    );
    expect(screen.getByText('No stories match these filters.')).toBeInTheDocument();
  });

  it('says so when the rail hides everything the user follows', () => {
    renderWithProviders(
      <FeedList feed={feed({ stories: [], total: 0, hasMore: false, allHidden: true })} />,
    );
    expect(
      screen.getByText(
        'Everything you follow is hidden. Show a club or league on the left to see its stories.',
      ),
    ).toBeInTheDocument();
  });
});
