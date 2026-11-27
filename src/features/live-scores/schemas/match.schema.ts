import { z } from 'zod';

const sideSchema = z.object({
  name: z.string().min(1),
  /** Short crest label, e.g. "LIV". */
  code: z.string().min(1),
  /** Null before kick-off. */
  score: z.number().int().min(0).nullable(),
});

/** A match as the app uses it (camelCase). Services parse every row with this. */
export const matchSchema = z.object({
  id: z.string().min(1),
  competition: z.string().min(1),
  round: z.string().min(1),
  venue: z.string().min(1),
  kickoffAt: z.iso.datetime({ offset: true }),
  status: z.enum(['scheduled', 'live', 'half_time', 'finished']),
  /** Minute played while live, null otherwise. */
  minute: z.number().int().min(0).nullable(),
  home: sideSchema,
  away: sideSchema,
  goalMinutes: z.array(z.number().int().min(0)),
  /** e.g. "61′ Goal · Real Madrid". */
  lastEvent: z.string().nullable(),
  pinned: z.boolean(),
});

/** A local user's pin, as a guest keeps it in this browser (a `user_pins` row's columns). */
export const localPinSchema = z.object({
  match_id: z.string().min(1),
  pinned_at: z.iso.datetime({ offset: true }),
});
