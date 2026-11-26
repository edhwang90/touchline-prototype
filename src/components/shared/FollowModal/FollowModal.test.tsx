import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FollowModal, type FollowModalProps } from './FollowModal';

const props = (overrides: Partial<FollowModalProps> = {}): FollowModalProps => ({
  isOpen: true,
  close: vi.fn(),
  query: '',
  setQuery: vi.fn(),
  suggestions: [
    { id: 'ft-chelsea', name: 'Chelsea', kindLabel: 'Club · Premier League' },
    { id: 'ft-serie-a', name: 'Serie A', kindLabel: 'League · Italy' },
  ],
  follow: vi.fn(),
  ...overrides,
});

describe('FollowModal', () => {
  it('lists suggestions with what kind they are', () => {
    render(<FollowModal {...props()} />);
    expect(screen.getByRole('dialog', { name: 'Follow a club or league' })).toBeInTheDocument();
    expect(screen.getByText('Club · Premier League')).toBeInTheDocument();
    expect(screen.getByLabelText('Search clubs or leagues')).toHaveFocus();
  });

  it('follows a suggestion', async () => {
    const p = props();
    render(<FollowModal {...p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Follow Serie A' }));
    expect(p.follow).toHaveBeenCalledWith('ft-serie-a');
  });

  it('passes typing to setQuery', async () => {
    const p = props();
    render(<FollowModal {...p} />);
    await userEvent.type(screen.getByLabelText('Search clubs or leagues'), 'b');
    expect(p.setQuery).toHaveBeenCalledWith('b');
  });

  it('says when nothing matches', () => {
    render(<FollowModal {...props({ query: 'zzz', suggestions: [] })} />);
    expect(screen.getByText('No matches. Try Settings for the full list.')).toBeInTheDocument();
  });
});
