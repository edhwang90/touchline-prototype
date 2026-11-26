import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { AuthSnapshot } from '../types/auth.types';

/** Session handling. With mocks on, the user is always signed in. */
export const authService = {
  /**
   * Calls `listener` with the current session now and whenever it changes.
   * Returns a function that stops listening.
   */
  subscribe(listener: (snapshot: AuthSnapshot) => void): () => void {
    if (env.useMocks) {
      listener({ status: 'signed-in', userId: 'mock-user' });
      return () => undefined;
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      listener(
        session
          ? { status: 'signed-in', userId: session.user.id }
          : { status: 'signed-out', userId: null },
      );
    });
    return () => data.subscription.unsubscribe();
  },

  /** Signs the user out. Does nothing with mocks on. */
  async signOut(): Promise<void> {
    if (env.useMocks) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};
