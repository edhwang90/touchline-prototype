import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { type DeleteConfirm, useSettingsStore } from '@/store';
import { profileService } from '../services/profileService';

/** What the user types to confirm deleting their data or account. */
export const CONFIRM_WORD = 'DELETE';

/** A typed-DELETE confirmation: open, what's typed, and the delete it guards. */
export interface TypedConfirmState {
  isOpen: boolean;
  open: () => void;
  /** Closes the modal and forgets what was typed. Opening again also clears the last error. */
  close: () => void;
  typed: string;
  setTyped: (typed: string) => void;
  /** True once exactly DELETE is typed and no delete is running. */
  canConfirm: boolean;
  confirm: () => void;
  isPending: boolean;
  error: string | null;
}

const useTypedConfirm = (action: DeleteConfirm['action']) => {
  const current = useSettingsStore((state) => state.deleteConfirm);
  const set = useSettingsStore((state) => state.setDeleteConfirm);
  const typed = current?.action === action ? current.typed : '';
  return {
    isOpen: current?.action === action,
    typed,
    isTyped: typed === CONFIRM_WORD,
    open: () => set({ action, typed: '' }),
    close: () => set(null),
    setTyped: (next: string) => set({ action, typed: next }),
  };
};

/**
 * A guest's "Delete my data" (what this browser holds) or "Delete my account", behind a typed
 * DELETE. Once deleted, the session ends and the app goes back to sign-in with nothing of theirs
 * left in the cache.
 */
export const useDeleteAccount = (): TypedConfirmState => {
  const queryClient = useQueryClient();
  const confirm = useTypedConfirm('delete-account');
  const remove = useMutation({
    mutationFn: profileService.deleteMyAccount,
    onSuccess: () => {
      confirm.close();
      queryClient.clear();
      toast.success('Your data has been deleted');
    },
  });

  return {
    isOpen: confirm.isOpen,
    open: () => {
      remove.reset();
      confirm.open();
    },
    close: confirm.close,
    typed: confirm.typed,
    setTyped: confirm.setTyped,
    canConfirm: confirm.isTyped && !remove.isPending,
    confirm: () => remove.mutate(),
    isPending: remove.isPending,
    error: remove.error?.message ?? null,
  };
};
