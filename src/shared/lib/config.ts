const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const SUPABASE_URL = rawUrl;
export const SUPABASE_ANON_KEY = rawAnonKey;

export const isSupabaseConfigured = Boolean(rawUrl && rawAnonKey);
export const isDemoMode = !isSupabaseConfigured;
