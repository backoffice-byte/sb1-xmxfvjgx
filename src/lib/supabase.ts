import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';
import { supabaseConfig } from '../config/supabase.config';

export const supabase = createClient<Database>(
  supabaseConfig.url,
  supabaseConfig.anonKey,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
    global: {
      headers: {
        'X-Client-Info': 'hag-management-system',
      },
    },
  }
);
