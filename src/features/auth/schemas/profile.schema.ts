import { z } from 'zod';

/** What a user may do: the owner is the one admin, everyone who signs up is a guest. */
export const USER_ROLES = ['admin', 'guest'] as const;

/** The signed-in user's profile (camelCase). Services parse every row with this. */
export const profileSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(USER_ROLES),
});
