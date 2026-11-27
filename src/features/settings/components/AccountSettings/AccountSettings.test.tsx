import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SignOutState, TypedConfirmState } from '@/features/auth';
import { AccountSettings } from './AccountSettings';

const makeAccount = (overrides: Partial<TypedConfirmState> = {}): TypedConfirmState => ({
  isOpen: false,
  open: vi.fn(),
  close: vi.fn(),
  typed: '',
  setTyped: vi.fn(),
  canConfirm: false,
  confirm: vi.fn(),
  isPending: false,
  error: null,
  ...overrides,
});

const makeSignOut = (overrides: Partial<SignOutState> = {}): SignOutState => ({
  signOut: vi.fn(),
  isPending: false,
  error: null,
  ...overrides,
});

describe('AccountSettings', () => {
  it('signs out', async () => {
    const signOut = makeSignOut();
    render(<AccountSettings signOut={signOut} account={makeAccount()} canDelete />);
    expect(screen.getByRole('heading', { name: 'Account' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut.signOut).toHaveBeenCalledOnce();
  });

  it('says why signing out failed', () => {
    render(
      <AccountSettings
        signOut={makeSignOut({ error: 'Network error' })}
        account={makeAccount()}
        canDelete
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t sign out: Network error');
  });

  it('opens the confirmation from Delete my account', async () => {
    const account = makeAccount();
    render(<AccountSettings signOut={makeSignOut()} account={account} canDelete />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    expect(account.open).toHaveBeenCalledOnce();
  });

  it('asks for DELETE before deleting', () => {
    render(
      <AccountSettings signOut={makeSignOut()} account={makeAccount({ isOpen: true })} canDelete />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete my account' });
    expect(within(dialog).getByRole('textbox', { name: 'Type DELETE to confirm' })).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Delete my account' })).toBeDisabled();
  });

  it('offers the admin Sign out only', () => {
    render(<AccountSettings signOut={makeSignOut()} account={makeAccount()} canDelete={false} />);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete my account' })).not.toBeInTheDocument();
  });
});
