import axios from 'axios';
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

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});
