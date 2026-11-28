import { z } from 'zod';

const envSchema = z
  .object({
    VITE_SUPABASE_URL: z.url().optional(),
    VITE_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    VITE_USE_MOCKS: z.enum(['true', 'false']).default('false'),
    // Public by design: Turnstile site keys are meant to ship to the browser.
    VITE_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
    // A Google browser key, restricted in Google Cloud to the Sheets API and the site's addresses.
    // It reads only sheets shared by link, and the feedback sheet's ID stays in app_settings.
    VITE_GOOGLESHEETS_KEY: z.string().min(1).optional(),
  })
  .refine(
    (e) =>
      e.VITE_USE_MOCKS === 'true' ||
      Boolean(e.VITE_SUPABASE_URL && e.VITE_SUPABASE_ANON_KEY && e.VITE_TURNSTILE_SITE_KEY),
    {
      message:
        'Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and VITE_TURNSTILE_SITE_KEY, or set VITE_USE_MOCKS=true.',
    },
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
  /** Null on mocks, which skip the Turnstile check. */
  turnstileSiteKey: parsed.VITE_TURNSTILE_SITE_KEY ?? null,
  /** The Google Sheets API key for the admin's Feedback dashboard. Null when unset or on mocks. */
  googleSheetsKey: parsed.VITE_GOOGLESHEETS_KEY ?? null,
} as const;
