import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const STORAGE_KEY_URL = 'al_motafalsifa_supabase_url';
const STORAGE_KEY_ANON = 'al_motafalsifa_supabase_anon_key';

export function normalizeSupabaseUrl(raw: string): string {
  let clean = String(raw || '').trim().replace(/^["']|["']$/g, '').trim();
  clean = clean.replace(/^(?:VITE_SUPABASE_URL|SUPABASE_URL)\s*[=:\s]\s*/i, '').trim();
  const urlMatch = clean.match(/https?:\/\/[^\s"']+/i);
  if (urlMatch) clean = urlMatch[0];
  return clean.replace(/\/+$/, '');
}

export function normalizeSupabaseKey(raw: string): string {
  let clean = String(raw || '').trim().replace(/^["']|["']$/g, '').trim();
  clean = clean.replace(/^(?:VITE_SUPABASE_[A-Z_]+|SUPABASE_[A-Z_]+|VITE_SUP[A-Z_]*)\s*[=:\s]\s*/i, '').trim();
  if (/\s/.test(clean)) {
    const match = clean.split(/\s+/).find((t) => /^(eyJ|sb_publishable_|sb_secret_)/i.test(t));
    if (match) clean = match.trim();
  }
  return clean;
}

export function getSupabaseUrl(): string {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL) {
      const v = normalizeSupabaseUrl(String((import.meta as any).env.VITE_SUPABASE_URL));
      if (v) return v;
    }
    if (typeof localStorage !== 'undefined') {
      return normalizeSupabaseUrl(localStorage.getItem(STORAGE_KEY_URL) || '');
    }
  } catch {}
  return '';
}

export function getSupabaseAnonKey(): string {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY) {
      const v = normalizeSupabaseKey(String((import.meta as any).env.VITE_SUPABASE_ANON_KEY));
      if (v) return v;
    }
    if (typeof localStorage !== 'undefined') {
      return normalizeSupabaseKey(localStorage.getItem(STORAGE_KEY_ANON) || '');
    }
  } catch {}
  return '';
}

export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  const isValidUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || /^https?:\/\/[^\s]+$/i.test(url);
  return Boolean(url && key && !/\s/.test(key) && isValidUrl);
}

let cachedClient: SupabaseClient | null = null;
let lastUsedUrl = '';
let lastUsedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  if (!isSupabaseConfigured()) return null;

  if (!cachedClient || lastUsedUrl !== url || lastUsedKey !== key) {
    lastUsedUrl = url;
    lastUsedKey = key;
    cachedClient = createClient(url, key, {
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

export function setSupabaseRuntimeConfig(url: string, anonKey: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_URL, url.trim());
      localStorage.setItem(STORAGE_KEY_ANON, anonKey.trim());
    }
  } catch {}
  cachedClient = null;
  lastUsedUrl = '';
  lastUsedKey = '';
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('al_motafalsifa_supabase_configured'));
  }
}

export function clearSupabaseRuntimeConfig(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY_URL);
      localStorage.removeItem(STORAGE_KEY_ANON);
    }
  } catch {}
  cachedClient = null;
  lastUsedUrl = '';
  lastUsedKey = '';
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('al_motafalsifa_supabase_configured'));
  }
}

let serverConfigHydrationPromise: Promise<boolean> | null = null;

export async function initSupabaseConfigFromServer(force = false): Promise<boolean> {
  if (!force && isSupabaseConfigured()) return true;
  if (serverConfigHydrationPromise && !force) return serverConfigHydrationPromise;

  serverConfigHydrationPromise = (async () => {
    try {
      const res = await fetch('/api/supabase/public-config');
      if (!res.ok) return isSupabaseConfigured();
      const data = await res.json().catch(() => null);
      if (data && data.configured && data.url && data.anonKey) {
        const curUrl = getSupabaseUrl();
        const curKey = getSupabaseAnonKey();
        if (curUrl !== String(data.url).trim() || curKey !== String(data.anonKey).trim()) {
          setSupabaseRuntimeConfig(String(data.url), String(data.anonKey));
        }
        return true;
      }
    } catch {}
    return isSupabaseConfigured();
  })();

  try {
    return await serverConfigHydrationPromise;
  } finally {
    serverConfigHydrationPromise = null;
  }
}
