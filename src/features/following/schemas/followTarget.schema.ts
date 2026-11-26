import { z } from 'zod';

/** A club or league the user can follow (camelCase). Services parse every row with this. */
export const followTargetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  kind: z.enum(['club', 'league']),
  detail: z.string().min(1),
  crestTone: z.enum(['neutral', 'red', 'indigo']),
  /** Null when not followed. */
  followedAt: z.iso.datetime({ offset: true }).nullable(),
});
