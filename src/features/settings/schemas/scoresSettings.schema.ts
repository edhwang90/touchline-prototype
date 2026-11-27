import { z } from 'zod';

/** Scores providers poll-scores can call. */
export const SCORES_PROVIDERS = [
  'football_data',
  'api_football',
  'sportmonks',
  'thesportsdb',
] as const;

/** Display names for scores providers. */
export const PROVIDER_LABEL: Record<(typeof SCORES_PROVIDERS)[number], string> = {
  football_data: 'football-data.org',
  api_football: 'API-Football',
  sportmonks: 'Sportmonks',
  thesportsdb: 'TheSportsDB',
};

/** Live refresh intervals the user can pick, in seconds. */
export const REFRESH_SECONDS = [10, 15, 30, 60] as const;

/** The scores provider setup (camelCase). The key itself never reaches the client. */
export const scoresSettingsSchema = z.object({
  /** Null until the user sets one up. */
  provider: z.enum(SCORES_PROVIDERS).nullable(),
  /** The key's last characters, for the masked display. Null when no key is stored. */
  keyLast4: z.string().min(1).max(4).nullable(),
  refreshSeconds: z.literal(REFRESH_SECONDS),
});
