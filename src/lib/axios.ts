import axios, { isAxiosError } from 'axios';
import { env } from '@/config/env';
import { supabase } from './supabase';

/**
 * The app's only axios instance, pointed at Supabase Edge Functions.
 * Attaches the signed-in user's access token. Import it in services only.
 */
export const api = axios.create({
  baseURL: `${env.supabaseUrl}/functions/v1`,
  headers: { apikey: env.supabaseAnonKey },
  timeout: 15_000,
});

/** An Edge Function's own `{ error }` message, or axios's when it sent none. For services. */
export const toApiError = (error: unknown): Error => {
  const message: unknown = isAxiosError(error) ? error.response?.data?.error : undefined;
  if (typeof message === 'string') return new Error(message);
  return error instanceof Error ? error : new Error('Something went wrong');
};

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});
