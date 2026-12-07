/**
 * Reflection assistant — Supabase Edge Function.
 *
 *   Rah-e-Tazkiyah app ──(Supabase JWT)──▶ this function ──(OPENROUTER_API_KEY)──▶ OpenRouter ──▶ open-weight model
 *
 * The app never talks to OpenRouter and never sees the key. Configure with Supabase secrets:
 *   OPENROUTER_API_KEY   required — created at openrouter.ai, set in Edge Functions → Secrets
 *   OPENROUTER_DATA_POLICY optional — deny (default) | zdr | allow: which model hosts may handle the text
 *   LLM_MODEL            optional — default openai/gpt-oss-120b
 *   LLM_FALLBACK_MODEL   optional — default openai/gpt-oss-20b ("none" to disable)
 *   AI_DAILY_LIMIT       optional — summaries per signed-in person per day, default 5
 *   AI_ANON_DAILY_LIMIT  optional — summaries per anonymous (signed-out) person per day, default 2
 *   AI_GLOBAL_DAILY_LIMIT optional — summaries per day across everyone, default 300 (protects the shared quota)
 *   LLM_BASE_URL         optional — any other OpenAI-compatible endpoint (then LLM_API_KEY is its key)
 *   LLM_TIMEOUT_MS, LLM_REASONING_EFFORT   optional tuning, see docs/AI_INTEGRATION.md
 *
 * Changing provider or model is a secrets change only — no app release.
 * Privacy: request and response bodies are never logged or stored. Only a per-day counter is kept.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { createHandler } from './handler.ts';
import { readProviderConfig } from './provider.ts';
import { publishableKey, secretKey } from '../_shared/keys.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const anonKey = publishableKey();
const admin = createClient(url, secretKey(), { auth: { persistSession: false } });
const positiveInt = (name: string, fallback: number) => { const n = Number(Deno.env.get(name)); return Number.isInteger(n) && n > 0 ? n : fallback; };
const anonLimit = positiveInt('AI_ANON_DAILY_LIMIT', 2);
const globalLimit = positiveInt('AI_GLOBAL_DAILY_LIMIT', 300);

Deno.serve(createHandler({
  config: readProviderConfig(name => Deno.env.get(name)),
  dailyLimit: positiveInt('AI_DAILY_LIMIT', 5),
  getUserId: async authorization => {
    const asUser = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
    const { data: { user }, error } = await asUser.auth.getUser();
    return error || !user ? null : user.id;
  },
  bumpUsage: async (userId, max) => {
    const { data, error } = await admin.rpc('claim_ai_use', { p_user: userId, p_limit: max, p_anon_limit: anonLimit, p_global_limit: globalLimit });
    if (error) return 'error';
    return data === 'ok' ? true : data === 'capacity' ? 'capacity' : data === 'limit' ? false : 'error';
  },
  releaseUsage: async userId => { await admin.rpc('release_ai_use', { p_user: userId }); },
  fetch: (input, init) => fetch(input, init),
  sleep: ms => new Promise(resolve => setTimeout(resolve, ms)),
  log: event => console.log(JSON.stringify(event)),
  now: () => Date.now(),
}));
