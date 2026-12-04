import { z } from 'zod';

const sideSchema = z.object({
  name: z.string().min(1),
  /** Null until the match is played. */
  score: z.number().int().min(0).nullable(),
});

/** A match as the app uses it (camelCase). Services parse every row with this. */
export const matchSchema = z.object({
  id: z.string().min(1),
  competition: z.string().min(1),
  round: z.string().min(1),
  /** Null while the ground isn't known. */
  venue: z.string().min(1).nullable(),
  kickoffAt: z.iso.datetime({ offset: true }),
  status: z.enum(['scheduled', 'live', 'half_time', 'finished']),
  home: sideSchema,
  away: sideSchema,
});
