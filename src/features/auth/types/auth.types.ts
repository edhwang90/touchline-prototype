/** Where the session stands. "loading" lasts until Supabase reports the first session. */
export type AuthStatus = 'loading' | 'signed-in' | 'signed-out';

/** The session as the app sees it. Tokens stay inside the Supabase client. */
export interface AuthSnapshot {
  status: AuthStatus;
  userId: string | null;
}
