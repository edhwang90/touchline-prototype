import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useFeedFiltersStore } from '@/store';
import { FeedFilters } from './FeedFilters';

describe('FeedFilters', () => {
  beforeEach(() => {
    useFeedFiltersStore.setState({ type: 'all' });
  });

  it('starts with All selected', () => {
    render(<FeedFilters />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Rumours' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('selects a type when clicked', async () => {
    render(<FeedFilters />);
    await userEvent.click(screen.getByRole('button', { name: 'Transfers' }));
    expect(screen.getByRole('button', { name: 'Transfers' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    expect(useFeedFiltersStore.getState().type).toBe('transfer');
  });
});
