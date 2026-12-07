/**
 * Reflection assistant — Supabase Edge Function.
 *
 *   Rah-e-Tazkiyah app ──(Supabase JWT)──▶ this function ──(OPENROUTER_API_KEY)──▶ OpenRouter ──▶ open-weight model
 *
 * The app never talks to OpenRouter and never sees the key. Configure with Supabase secrets:
 *   OPENROUTER_API_KEY   required — created at openrouter.ai, set in Edge Functions → Secrets
 *   OPENROUTER_DATA_POLICY optional — allow | deny | zdr: which model hosts may handle the text.
 *                        Default: allow for :free models (no free host offers more), deny for paid ones
 *   OPENROUTER_FREE_ONLY optional — default true: only `:free` models are ever called, so there is no fee
 *   LLM_MODEL            optional — default google/gemma-4-31b-it:free
 *   LLM_FALLBACK_MODEL   optional — default openrouter/free, the free models router ("none" to disable).
 *                        Tried once when the main model is busy upstream, times out or is withdrawn.
 *   AI_DAILY_LIMIT       optional — summaries per signed-in person per day, default 5
 *   AI_ANON_DAILY_LIMIT  optional — summaries per anonymous (signed-out) person per day, default 2
 *   AI_GLOBAL_DAILY_LIMIT optional — summaries per day across everyone; default 40 on a free model
 *                        (OpenRouter allows 50 free requests a day per account), otherwise 300
 *   LLM_BASE_URL         optional — any other OpenAI-compatible endpoint (then LLM_API_KEY is its key)
 *   LLM_TIMEOUT_MS, LLM_REASONING_EFFORT   optional tuning, see docs/AI_INTEGRATION.md
 *
 * Changing provider or model is a secrets change only — no app release.
 * Privacy: request and response bodies are never logged or stored. Only a per-day counter is kept.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { createHandler } from './handler.ts';
import { isFreeModel, readProviderConfig } from './provider.ts';
import { publishableKey, secretKey } from '../_shared/keys.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const anonKey = publishableKey();
const admin = createClient(url, secretKey(), { auth: { persistSession: false } });
const positiveInt = (name: string, fallback: number) => { const n = Number(Deno.env.get(name)); return Number.isInteger(n) && n > 0 ? n : fallback; };
const config = readProviderConfig(name => Deno.env.get(name));
const anonLimit = positiveInt('AI_ANON_DAILY_LIMIT', 2);
// OpenRouter's free allowance is 50 requests a day per account, and failed requests count too, so
// stay below it. A request the provider fails on is given back and does not count here.
const globalLimit = positiveInt('AI_GLOBAL_DAILY_LIMIT', isFreeModel(config.model) ? 40 : 300);

Deno.serve(createHandler({
  config,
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
