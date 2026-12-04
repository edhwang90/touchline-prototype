import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore } from '@/store';
import { FeedFilters } from './FeedFilters';

describe('FeedFilters', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all', sort: 'newest', advancedOpen: false });
  });

  it('starts with All selected', () => {
    render(<FeedFilters />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Rumors' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('selects a type when clicked', async () => {
    render(<FeedFilters />);
    await userEvent.click(screen.getByRole('button', { name: 'Transfers' }));
    expect(screen.getByRole('button', { name: 'Transfers' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    expect(useFeedFiltersStore.getState().type).toBe('transfer');
  });

  it('flips the sort between newest and oldest first', async () => {
    render(<FeedFilters />);
    await userEvent.click(screen.getByRole('button', { name: 'Newest first' }));
    expect(useFeedFiltersStore.getState().sort).toBe('oldest');
    await userEvent.click(screen.getByRole('button', { name: 'Oldest first' }));
    expect(useFeedFiltersStore.getState().sort).toBe('newest');
  });

  it('opens and closes the Advanced filters panel', async () => {
    render(<FeedFilters />);
    const toggle = screen.getByRole('button', { name: 'Advanced filters' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
