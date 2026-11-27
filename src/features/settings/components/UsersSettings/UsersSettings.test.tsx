import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { type ClearUsersState, guestCountLabel } from '@/features/auth';
import { UsersSettings } from './UsersSettings';

const makeUsers = (overrides: Partial<ClearUsersState> = {}): ClearUsersState => ({
  isOpen: false,
  open: vi.fn(),
  close: vi.fn(),
  typed: '',
  setTyped: vi.fn(),
  canConfirm: false,
  confirm: vi.fn(),
  isPending: false,
  error: null,
  guestStatus: 'ready',
  guestCount: 2,
  retryCount: vi.fn(),
  cleared: null,
  ...overrides,
});

describe('guestCountLabel', () => {
  it('counts guest accounts', () => {
    expect(guestCountLabel(0)).toBe('No guest accounts yet');
    expect(guestCountLabel(1)).toBe('1 guest account');
    expect(guestCountLabel(3)).toBe('3 guest accounts');
  });
});

describe('UsersSettings', () => {
  it('shows the guest count and opens the confirmation', async () => {
    const users = makeUsers();
    render(<UsersSettings users={users} />);
    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(screen.getByText('2 guest accounts')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear all users and their data' }));
    expect(users.open).toHaveBeenCalledOnce();
  });

  it('has nothing to clear without guests, and says what the last clear did', () => {
    render(<UsersSettings users={makeUsers({ guestCount: 0, cleared: 2 })} />);
    expect(screen.getByText('No guest accounts yet')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Cleared 2 guest accounts.');
    expect(screen.getByRole('button', { name: 'Clear all users and their data' })).toBeDisabled();
  });

  it('shows counting, then an error with a retry', async () => {
    const { rerender } = render(<UsersSettings users={makeUsers({ guestStatus: 'loading' })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Counting guest accounts…');
    const users = makeUsers({ guestStatus: 'error' });
    rerender(<UsersSettings users={users} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(users.retryCount).toHaveBeenCalledOnce();
  });
});
