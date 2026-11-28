import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from '../services/authService';

/**
 * Signs out, then drops every cached query so the next person on this browser starts clean.
 * Once the session ends, ProtectedRoute sends the app to Sign in.
 */
export const useSignOut = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: authService.signOut,
    onSuccess: () => {
      queryClient.clear();
      toast.success('Signed out');
    },
  });

  return {
    signOut: () => mutation.mutate(),
    isPending: mutation.isPending,
    error: mutation.error?.message ?? null,
  } as const;
};

/** Signing out, as returned by `useSignOut`. */
export type SignOutState = ReturnType<typeof useSignOut>;
