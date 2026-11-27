import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { AuthSnapshot } from '../types/auth.types';

/** The user who is always signed in on mocks. Per-user mock rows belong to them. */
export const MOCK_USER_ID = 'mock-user';

/** Session handling. With mocks on, the user is always signed in. */
export const authService = {
  /**
   * Calls `listener` with the current session now and whenever it changes.
   * Returns a function that stops listening.
   */
  subscribe(listener: (snapshot: AuthSnapshot) => void): () => void {
    if (env.useMocks) {
      listener({ status: 'signed-in', userId: MOCK_USER_ID });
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

  /**
   * Emails a magic link that signs the install's one user in and lands on Home.
   * Never creates an account: public sign-ups are off. Does nothing with mocks on.
   */
  async sendMagicLink(email: string): Promise<void> {
    if (env.useMocks) return;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    });
    if (error) throw error;
  },

  /** Signs the user out. Does nothing with mocks on. */
  async signOut(): Promise<void> {
    if (env.useMocks) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};
