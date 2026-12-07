/**
 * Supabase API keys for Edge Functions.
 *
 * Supabase is replacing the legacy JWT-based `anon` / `service_role` keys (SUPABASE_ANON_KEY,
 * SUPABASE_SERVICE_ROLE_KEY) with publishable / secret keys, provided to functions as JSON objects
 * keyed by name (SUPABASE_PUBLISHABLE_KEYS, SUPABASE_SECRET_KEYS). The legacy keys stop working at
 * the end of 2026. Prefer the new keys and fall back to the legacy ones so the functions work on
 * either side of the switch. The secret key never leaves the function.
 */
export function pickKey(json: string | undefined, legacy: string | undefined): string {
  if (json) {
    try {
      const keys = JSON.parse(json) as Record<string, unknown>;
      const value = typeof keys?.default === 'string' ? keys.default : Object.values(keys ?? {}).find(v => typeof v === 'string');
      if (typeof value === 'string' && value) return value;
    } catch { /* not JSON: ignore and fall back */ }
  }
  if (legacy) return legacy;
  throw new Error('Supabase API key missing from the function environment');
}

const env = (name: string) => Deno.env.get(name) ?? undefined;
/** Publishable (or legacy anon) key: used with the caller's own access token to verify who they are. */
export const publishableKey = () => pickKey(env('SUPABASE_PUBLISHABLE_KEYS'), env('SUPABASE_ANON_KEY'));
/** Secret (or legacy service_role) key: server-only database and admin access. */
export const secretKey = () => pickKey(env('SUPABASE_SECRET_KEYS'), env('SUPABASE_SERVICE_ROLE_KEY'));
