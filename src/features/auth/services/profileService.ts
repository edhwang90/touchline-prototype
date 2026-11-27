import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import profileRows from '../mocks/profiles.json';
import { profileSchema } from '../schemas/profile.schema';
import type { Profile } from '../types/auth.types';
import { MOCK_USER_ID } from './authService';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

// Copied so accounts cleared on mocks stay cleared for the session.
const mockProfiles: ProfileRow[] = (profileRows as ProfileRow[]).map((row) => ({ ...row }));

/** Maps a `profiles` row (snake_case) to a parsed app `Profile` (camelCase). */
export const toProfile = (row: ProfileRow): Profile => {
  return profileSchema.parse({ userId: row.user_id, role: row.role });
};

/**
 * Reads profiles in Supabase, or in mocks when `VITE_USE_MOCKS=true`, where the signed-in user
 * is the admin. RLS shows a guest only their own profile, and the admin every profile.
 */
export const profileService = {
  /** The signed-in user's profile, with their role. */
  async getMyProfile(): Promise<Profile> {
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
};
