import { useEffect, useState } from 'react';
import { authService } from '../services/authService';
import type { AuthSnapshot } from '../types/auth.types';

/** The current session status and user id, kept up to date. */
export const useAuth = (): AuthSnapshot & { signOut: () => Promise<void> } => {
  const [snapshot, setSnapshot] = useState<AuthSnapshot>({ status: 'loading', userId: null });

  useEffect(() => authService.subscribe(setSnapshot), []);

  return { ...snapshot, signOut: authService.signOut };
};
