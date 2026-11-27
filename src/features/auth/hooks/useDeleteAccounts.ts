import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type DeleteConfirm, useSettingsStore } from '@/store';
import { profileService } from '../services/profileService';
import { profileKeys, useRole } from './useRole';

/** "2 guest accounts", "1 guest account" or "No guest accounts yet". */
export const guestCountLabel = (count: number): string => {
  if (count === 0) return 'No guest accounts yet';
  return `${count} guest ${count === 1 ? 'account' : 'accounts'}`;
};

/** What the user types to confirm deleting accounts. */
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
 * Admin only: how many guest accounts there are, and "Clear all users and their data" behind a
 * typed DELETE. The admin's own account and data, and everything shared, stay.
 */
export const useClearUsers = () => {
  const isAdmin = useRole() === 'admin';
  const queryClient = useQueryClient();
  const count = useQuery({
    queryKey: profileKeys.guestCount,
    queryFn: profileService.countGuests,
    enabled: isAdmin,
  });
  const confirm = useTypedConfirm('clear-users');
  const clear = useMutation({
    mutationFn: profileService.clearGuests,
    onSuccess: () => confirm.close(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: profileKeys.guestCount }),
  });

  const state: TypedConfirmState = {
    isOpen: confirm.isOpen,
    open: () => {
      clear.reset();
      confirm.open();
    },
    // Modal calls this on its own close event too, so it keeps the result of the clear.
    close: confirm.close,
    typed: confirm.typed,
    setTyped: confirm.setTyped,
    canConfirm: confirm.isTyped && !clear.isPending,
    confirm: () => clear.mutate(),
    isPending: clear.isPending,
    error: clear.error?.message ?? null,
  };

  return {
    ...state,
    guestStatus: count.isPending ? 'loading' : count.isError ? 'error' : 'ready',
    guestCount: count.data ?? 0,
    retryCount: () => void count.refetch(),
    /** How many accounts the last clear removed, until the modal opens again. */
    cleared: clear.data ?? null,
  } as const;
};

/** Everything the Users section needs, as returned by `useClearUsers`. */
export type ClearUsersState = ReturnType<typeof useClearUsers>;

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
