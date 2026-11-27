import type { z } from 'zod';
import type { profileSchema } from '../schemas/profile.schema';

/** Where the session stands. "loading" lasts until Supabase reports the first session. */
export type AuthStatus = 'loading' | 'signed-in' | 'signed-out';

/** The session as the app sees it. Tokens stay inside the Supabase client. */
export interface AuthSnapshot {
  status: AuthStatus;
  userId: string | null;
}

/** The signed-in user's profile. */
export type Profile = z.infer<typeof profileSchema>;

/** Admin (the owner) or guest (everyone who signed up). */
export type UserRole = Profile['role'];
