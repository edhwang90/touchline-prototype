import type { z } from 'zod';
import type { profileSchema } from '../schemas/profile.schema';

/**
 * The session as the app sees it. "loading" lasts until Supabase reports the first session. A
 * guest has no account, so no user id. Tokens stay inside the Supabase client.
 */
export type AuthSnapshot =
  | { status: 'loading' | 'signed-out' | 'guest'; userId: null }
  | { status: 'signed-in'; userId: string };

/** Where the session stands. */
export type AuthStatus = AuthSnapshot['status'];

/** The signed-in user's profile. */
export type Profile = z.infer<typeof profileSchema>;

/** Admin (the owner) or guest (everyone else, using the app with no account). */
export type UserRole = Profile['role'];
