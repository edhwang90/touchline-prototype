import type { Session } from '@supabase/supabase-js';
import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { AuthSnapshot } from '../types/auth.types';
import { guestSession } from './guestSession';

/** The admin who is signed in on mocks unless a guest is. Per-user mock rows belong to them. */
export const MOCK_USER_ID = 'mock-user';

const GUEST: AuthSnapshot = { status: 'guest', userId: null };

/**
 * Session handling: the admin's Supabase session, or a guest in this browser. With mocks on, the
 * mock admin is signed in whenever no guest is.
 */
export const authService = {
  /**
   * Calls `listener` with the current session now and whenever it or the guest flag changes.
   * Returns a function that stops listening.
   */
  subscribe(listener: (snapshot: AuthSnapshot) => void): () => void {
    if (env.useMocks) {
      const emitMock = () =>
        listener(guestSession.isActive() ? GUEST : { status: 'signed-in', userId: MOCK_USER_ID });
      emitMock();
      return guestSession.subscribe(emitMock);
    }

    // Undefined until Supabase reports the first session.
    let session: Session | null | undefined;
    const emit = () => {
      if (session === undefined) return;
      if (session) {
        // The admin's session wins over a guest flag left behind, so services agree with it.
        if (guestSession.isActive()) guestSession.stop();
        listener({ status: 'signed-in', userId: session.user.id });
        return;
      }
      listener(guestSession.isActive() ? GUEST : { status: 'signed-out', userId: null });
    };
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      session = next;
      emit();
    });
    const stopGuest = guestSession.subscribe(emit);
    return () => {
      data.subscription.unsubscribe();
      stopGuest();
    };
  },

  /** Continue as guest. Throws an Error with user-facing text when the browser blocks storage. */
  continueAsGuest(): void {
    guestSession.start();
  },

  /**
   * Emails the admin a magic link that signs them in and lands on Home. Only an existing account
   * gets one: guests have none. Supabase Auth checks `captchaToken` from Turnstile. Does nothing
   * with mocks on.
   */
  async sendMagicLink({
    email,
    captchaToken,
  }: {
    email: string;
    captchaToken: string | null;
  }): Promise<void> {
    if (env.useMocks) return;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin,
        captchaToken: captchaToken ?? undefined,
      },
    });
    // Supabase answers otp_disabled when no account has that email.
    if (error?.code === 'otp_disabled') throw new Error('Only the admin signs in with email.');
    if (error) throw error;
  },

  /** Signs out. A guest's data stays in this browser for next time. Mocks need no Supabase call. */
  async signOut(): Promise<void> {
    if (guestSession.isActive()) return guestSession.stop();
    if (env.useMocks) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};
