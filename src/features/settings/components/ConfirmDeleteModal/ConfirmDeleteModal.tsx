import { useId } from 'react';
import { Button, Modal } from '@/components/ui';
import { CONFIRM_WORD, type TypedConfirmState } from '@/features/auth';
import './ConfirmDeleteModal.scss';

/** Props for ConfirmDeleteModal. */
export interface ConfirmDeleteModalProps {
  /** Usually from `useClearUsers()` or `useDeleteAccount()`. */
  state: TypedConfirmState;
  title: string;
  /** What goes, what stays, and that it can't be undone. */
  description: string;
  /** The button that deletes, e.g. "Clear all users". */
  confirmLabel: string;
}

/**
 * Confirms an irreversible delete: the button stays off until DELETE is typed.
 * Built on Modal, so focus stays inside and Escape closes it.
 */
export const ConfirmDeleteModal = ({
  state,
  title,
  description,
  confirmLabel,
}: ConfirmDeleteModalProps) => {
  const errorId = useId();

  return (
    <Modal open={state.isOpen} onClose={state.close} title={title} description={description}>
      <form
        className="confirm-delete-modal"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (state.canConfirm) state.confirm();
        }}
      >
        <label className="confirm-delete-modal-label">
          Type {CONFIRM_WORD} to confirm
          <input
            className="confirm-delete-modal-input"
            value={state.typed}
            onChange={(event) => state.setTyped(event.target.value)}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            aria-describedby={state.error ? errorId : undefined}
          />
        </label>
        {state.error && (
          <p id={errorId} className="confirm-delete-modal-error" role="alert">
            {state.error}
          </p>
        )}
        <div className="confirm-delete-modal-actions">
          <Button onClick={state.close}>Cancel</Button>
          <Button
            type="submit"
            className="confirm-delete-modal-confirm"
            disabled={!state.canConfirm}
          >
            {state.isPending ? 'Deleting…' : confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
