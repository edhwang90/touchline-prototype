import { z } from 'zod';
import { env } from '@/config/env';
import { api, toApiError } from '@/lib/axios';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import profileRows from '../mocks/profiles.json';
import { profileSchema } from '../schemas/profile.schema';
import type { Profile } from '../types/auth.types';
import { MOCK_USER_ID } from './authService';
import { guestSession, isGuest } from './guestSession';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

// Copied so accounts cleared on mocks stay cleared for the session.
let mockProfiles: ProfileRow[] = (profileRows as ProfileRow[]).map((row) => ({ ...row }));

/** What delete-account answers the admin with (409). The mocks answer the same. */
export const ADMIN_CANT_DELETE = 'The admin account can’t be deleted here.';

const clearedSchema = z.object({ cleared: z.number().int().nonnegative() });

/** Maps a `profiles` row (snake_case) to a parsed app `Profile` (camelCase). */
export const toProfile = (row: ProfileRow): Profile => {
  return profileSchema.parse({ userId: row.user_id, role: row.role });
};

/**
 * Reads profiles and deletes accounts in Supabase, or in mocks when `VITE_USE_MOCKS=true`, where
 * the signed-in user is the admin. A guest has no profile row: their role is always guest.
 */
export const profileService = {
  /** The user's profile, with their role. A guest's needs no network call. */
  async getMyProfile(): Promise<Profile> {
    if (isGuest()) return { userId: 'guest', role: 'guest' };
    const userId = env.useMocks
      ? MOCK_USER_ID
      : (await supabase.auth.getSession()).data.session?.user.id;
    if (!userId) throw new Error('Sign in to see your profile');
    if (env.useMocks) {
      const row = mockProfiles.find((p) => p.user_id === userId);
      if (!row) throw new Error(`No profile ${userId}`);
      return toProfile(row);
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    if (error) throw error;
    return toProfile(data);
  },

  /** How many guest accounts there are. Only meaningful for the admin. */
  async countGuests(): Promise<number> {
    if (env.useMocks) return mockProfiles.filter((p) => p.role === 'guest').length;

    const { count, error } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'guest');
    if (error) throw error;
    return count ?? 0;
  },

  /**
   * Deletes every guest account and all their data through the admin-clear-users Edge Function,
   * which checks the caller is the admin. Returns how many accounts went.
   */
  async clearGuests(): Promise<number> {
    if (env.useMocks) {
      const before = mockProfiles.length;
      mockProfiles = mockProfiles.filter((p) => p.role === 'admin');
      return before - mockProfiles.length;
    }

    try {
      const { data } = await api.post<unknown>('admin-clear-users');
      return clearedSchema.parse(data).cleared;
    } catch (error) {
      throw toApiError(error);
    }
  },

  /**
   * For a guest, erases everything they saved in this browser and ends the guest session.
   * Otherwise deletes the signed-in account and all its data through the delete-account Edge
   * Function, then ends the session on this device. The admin's account is refused.
   */
  async deleteMyAccount(): Promise<void> {
    if (isGuest()) return guestSession.erase();
    if (env.useMocks) {
      if (mockProfiles.some((p) => p.user_id === MOCK_USER_ID && p.role === 'admin')) {
        throw new Error(ADMIN_CANT_DELETE);
      }
      mockProfiles = mockProfiles.filter((p) => p.user_id !== MOCK_USER_ID);
      return;
    }

    try {
      await api.post('delete-account');
    } catch (error) {
      throw toApiError(error);
    }
    // The account is gone, so only this device's copy of the session is left to drop.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  },
};
