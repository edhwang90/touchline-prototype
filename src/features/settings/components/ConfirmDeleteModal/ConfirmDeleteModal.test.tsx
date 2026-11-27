import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TypedConfirmState } from '@/features/auth';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const makeState = (overrides: Partial<TypedConfirmState> = {}): TypedConfirmState => ({
  isOpen: true,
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

const renderModal = (state: TypedConfirmState) =>
  render(
    <ConfirmDeleteModal
      state={state}
      title="Delete my account"
      description="This can’t be undone."
      confirmLabel="Delete my account"
    />,
  );

describe('ConfirmDeleteModal', () => {
  it('keeps the delete button off until DELETE is typed', async () => {
    const state = makeState();
    renderModal(state);
    const dialog = screen.getByRole('dialog', { name: 'Delete my account' });
    expect(dialog).toHaveTextContent('This can’t be undone.');
    const confirm = screen.getByRole('button', { name: 'Delete my account' });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Type DELETE to confirm' }), 'D');
    expect(state.setTyped).toHaveBeenCalledWith('D');
    expect(state.confirm).not.toHaveBeenCalled();
  });

  it('deletes once DELETE is typed, by button or Enter', async () => {
    const state = makeState({ typed: 'DELETE', canConfirm: true });
    renderModal(state);
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Type DELETE to confirm' }),
      '{Enter}',
    );
    expect(state.confirm).toHaveBeenCalledTimes(2);
  });

  it('says why the delete failed, and Cancel closes', async () => {
    const state = makeState({ error: 'The admin account can’t be deleted here.' });
    renderModal(state);
    expect(screen.getByRole('alert')).toHaveTextContent('The admin account can’t be deleted here.');
    expect(
      screen.getByRole('textbox', { name: 'Type DELETE to confirm' }),
    ).toHaveAccessibleDescription('The admin account can’t be deleted here.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(state.close).toHaveBeenCalledOnce();
  });

  it('shows the delete running', () => {
    renderModal(makeState({ typed: 'DELETE', isPending: true }));
    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
  });
});
