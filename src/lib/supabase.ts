import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl =
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL
    ? String((import.meta as any).env.VITE_SUPABASE_URL).trim()
    : '';

const rawAnonKey =
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY
    ? String((import.meta as any).env.VITE_SUPABASE_ANON_KEY).trim()
    : '';

const isValidSupabaseUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(rawUrl) || /^https?:\/\/.+/.test(rawUrl);

export const supabaseUrl = rawUrl;
export const supabaseConfigured = Boolean(rawUrl && rawAnonKey && isValidSupabaseUrl);

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return supabaseConfigured;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'al_motafalsifa_supabase_auth',
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return cachedClient;
}
