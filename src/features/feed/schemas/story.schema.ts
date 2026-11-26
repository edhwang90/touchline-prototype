import { z } from 'zod';

/** A feed story as the app uses it (camelCase). Services parse every row with this. */
export const storySchema = z.object({
  id: z.string().min(1),
  publishedAt: z.iso.datetime({ offset: true }),
  type: z.enum(['news', 'transfer', 'rumour']),
  headline: z.string().min(1),
  url: z.string().nullable(),
  club: z.string().min(1),
  competition: z.string().min(1),
  source: z.object({
    name: z.string().min(1),
    rating: z.number().int().min(1).max(5),
  }),
});
