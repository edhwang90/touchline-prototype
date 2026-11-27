import { useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { guestSession } from '../services/guestSession';
import type { AuthSnapshot } from '../types/auth.types';

/** The current session status and user id, kept up to date. */
export const useAuth = (): AuthSnapshot & { signOut: () => Promise<void> } => {
  // This browser knows a guest at once, so a guest's pages never start on account copy while
  // Supabase reports its first session.
  const [snapshot, setSnapshot] = useState<AuthSnapshot>(() =>
    guestSession.isActive()
      ? { status: 'guest', userId: null }
      : { status: 'loading', userId: null },
  );

  useEffect(() => authService.subscribe(setSnapshot), []);

  return { ...snapshot, signOut: authService.signOut };
};
