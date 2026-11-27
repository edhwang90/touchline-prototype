import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TypedConfirmState } from '@/features/auth';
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

describe('AccountSettings', () => {
  it('opens the confirmation from Delete my account', async () => {
    const account = makeAccount();
    render(<AccountSettings account={account} />);
    expect(screen.getByRole('heading', { name: 'Account' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    expect(account.open).toHaveBeenCalledOnce();
  });

  it('asks for DELETE before deleting', () => {
    render(<AccountSettings account={makeAccount({ isOpen: true })} />);
    const dialog = screen.getByRole('dialog', { name: 'Delete my account' });
    expect(within(dialog).getByRole('textbox', { name: 'Type DELETE to confirm' })).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Delete my account' })).toBeDisabled();
  });
});
