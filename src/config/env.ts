import { z } from 'zod';

const envSchema = z
  .object({
    VITE_SUPABASE_URL: z.url().optional(),
    VITE_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    VITE_USE_MOCKS: z.enum(['true', 'false']).default('false'),
  })
  .refine(
    (e) => e.VITE_USE_MOCKS === 'true' || Boolean(e.VITE_SUPABASE_URL && e.VITE_SUPABASE_ANON_KEY),
    { message: 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or set VITE_USE_MOCKS=true.' },
  );

const parsed = envSchema.parse(import.meta.env);

/**
 * Validated client environment. Everything here ships to the browser, so it never holds secrets.
 * Read env through this object only, never `import.meta.env` directly.
 */
export const env = {
  supabaseUrl: parsed.VITE_SUPABASE_URL ?? 'http://localhost:54321',
  supabaseAnonKey: parsed.VITE_SUPABASE_ANON_KEY ?? 'mock-anon-key',
  useMocks: parsed.VITE_USE_MOCKS === 'true',
} as const;
