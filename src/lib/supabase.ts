import { createClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import type { Database } from '@/types/database.types';

/** The app's only Supabase client. Import it in services only. */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey);
