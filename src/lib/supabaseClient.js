import { createClient } from '@supabase/supabase-js';

const getEnvVar = (key) => {
  return import.meta.env[key] || '';
};

export const getSupabaseConfig = () => {
  const envUrl = getEnvVar('VITE_SUPABASE_URL');
  const envKey = getEnvVar('VITE_SUPABASE_ANON_KEY');

  // Check localStorage for runtime developer configuration if env vars are unset
  const storedUrl = typeof window !== 'undefined' ? localStorage.getItem('feedforward_supabase_url') : null;
  const storedKey = typeof window !== 'undefined' ? localStorage.getItem('feedforward_supabase_key') : null;

  const url = (envUrl && !envUrl.includes('your-project-id')) ? envUrl.trim() : (storedUrl?.trim() || '');
  const anonKey = (envKey && !envKey.includes('your-anon-key')) ? envKey.trim() : (storedKey?.trim() || '');

  const isConfigured = Boolean(
    url &&
    anonKey &&
    (url.startsWith('https://') || url.startsWith('http://')) &&
    !url.includes('your-project-id') &&
    anonKey.length > 15 &&
    !anonKey.includes('your-anon-key')
  );

  return { url, anonKey, isConfigured };
};

const config = getSupabaseConfig();

// Safe fallback client instance
export const supabase = config.isConfigured
  ? createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// Helper to re-create client when user enters credentials dynamically in UI
export const initSupabaseClient = (url, anonKey) => {
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
};
