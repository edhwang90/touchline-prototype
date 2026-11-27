import { useQuery } from '@tanstack/react-query';
import { profileService } from '../services/profileService';
import type { UserRole } from '../types/auth.types';

/** Query keys for profiles. */
export const profileKeys = {
  mine: ['profile', 'mine'] as const,
  guestCount: ['profile', 'guest-count'] as const,
};

/**
 * The signed-in user's role, or null until it has loaded. Role-only UI waits for it, so a guest
 * never sees admin controls. Roles are set by hand in the database, so it's fetched once.
 */
export const useRole = (): UserRole | null => {
  const query = useQuery({
    queryKey: profileKeys.mine,
    queryFn: profileService.getMyProfile,
    staleTime: Infinity,
  });
  return query.data?.role ?? null;
};
