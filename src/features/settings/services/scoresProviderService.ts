import { isAxiosError } from 'axios';
import { env } from '@/config/env';
import { api } from '@/lib/axios';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import settingsRow from '../mocks/appSettings.json';
import { scoresSettingsSchema } from '../schemas/scoresSettings.schema';
import type { ProviderDraft, ScoresProvider, ScoresSettings } from '../types/settings.types';

/** The `app_settings` row as Supabase returns it. */
export type AppSettingsRow = Database['public']['Tables']['app_settings']['Row'];

// Copied so changes made on mocks last for the session without touching the JSON module.
const mockRow: AppSettingsRow = { ...(settingsRow as AppSettingsRow) };

/** Maps the `app_settings` row (snake_case) to parsed app `ScoresSettings` (camelCase). */
export const toScoresSettings = (row: AppSettingsRow): ScoresSettings => {
  return scoresSettingsSchema.parse({
    provider: row.scores_provider,
    keyLast4: row.scores_key_last4,
    refreshSeconds: row.scores_refresh_seconds,
  });
};

/** The Edge Function's own error message, or axios's when it sent none. */
const toError = (error: unknown): Error => {
  const message: unknown = isAxiosError(error) ? error.response?.data?.error : undefined;
  if (typeof message === 'string') return new Error(message);
  return error instanceof Error ? error : new Error('Something went wrong');
};

/**
 * Reads and saves the scores provider in Supabase, or in mocks when `VITE_USE_MOCKS=true`.
 * The API key is a Supabase secret: the client only ever sees its last 4 characters.
 */
export const scoresProviderService = {
  /** The provider, the masked key ending and the live refresh interval. */
  async getSettings(): Promise<ScoresSettings> {
    if (env.useMocks) return toScoresSettings(mockRow);

    const { data, error } = await supabase.from('app_settings').select('*').single();
    if (error) throw error;
    return toScoresSettings(data);
  },

  /** Saves the provider and refresh interval, and a new key when one was entered. */
  async save({
    provider,
    key,
    refreshSeconds,
  }: ProviderDraft & { provider: ScoresProvider }): Promise<ScoresSettings> {
    const values = { scores_provider: provider, scores_refresh_seconds: refreshSeconds };
    if (env.useMocks) {
      Object.assign(mockRow, values);
      if (key) mockRow.scores_key_last4 = key.slice(-4);
      return toScoresSettings(mockRow);
    }

    // shortcut: keys can't be stored yet, drop this once an Edge Function writes the Supabase secret.
    if (key) throw new Error('Saving a provider key is not built yet');
    const { data, error } = await supabase
      .from('app_settings')
      .update(values)
      .eq('id', true)
      .select()
      .single();
    if (error) throw error;
    return toScoresSettings(data);
  },

  /** Asks the server to call the provider with the new key, or the stored one when `key` is empty. */
  async testConnection({
    provider,
    key,
  }: {
    provider: ScoresProvider;
    key: string;
  }): Promise<void> {
    if (env.useMocks) return;

    try {
      await api.post('test-scores-provider', { provider, key: key || undefined });
    } catch (error) {
      throw toError(error);
    }
  },
};
