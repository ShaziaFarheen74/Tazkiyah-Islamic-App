import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { encryptedStorage } from './vault';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
// The publishable key (sb_publishable_…) is preferred; the legacy anon key still works as a fallback.
const anon = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Rah-e-Tazkiyah is local-first. Supabase is optional and only used for:
 *   1. sign-in (Apple / Google / email code)      2. the end-to-end encrypted backup
 *   3. account deletion                           4. the opt-in Reflection assistant
 * When the env vars are missing the app runs fully offline and these features are hidden.
 */
export const supabase: SupabaseClient | null = url && anon
  ? createClient(url, anon, { auth: { storage: encryptedStorage, storageKey: 'muhasaba.auth', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } })
  : null;

export const backendConfigured = !!supabase;
