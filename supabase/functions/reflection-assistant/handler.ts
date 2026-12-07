/**
 * Request handler for the Reflection assistant. All outside effects (auth, the usage counter, the
 * network, the clock, logging) are injected, so the whole flow is testable with mocks and no
 * provider credits (see handler.test.ts).
 *
 * Order matters:
 *   auth → consent → validation → crisis screen → daily limit → model → output filter
 * Nothing before the daily limit costs a request, and nothing before the model call leaves Supabase.
 *
 * Logging: `deps.log` receives counters, enums and timings only. Journal text, prompts, model
 * output and provider error messages are never passed to it — there is no code path that could.
 */
import { corsHeaders } from '../_shared/cors.ts';
import { buildMessages, CONSENT_ERROR, hasConsent, needsHumanSupport, parseModelOutput, SUPPORT_RESPONSE, validate } from './logic.ts';
import { callModel, isConfigured, type ModelFailure, type ProviderConfig } from './provider.ts';

export type LogEvent = Record<string, string | number | boolean>;
export type Deps = {
  config: ProviderConfig;
  dailyLimit: number;
  /** Resolves the caller from the Authorization header, or null. */
  getUserId: (authorization: string) => Promise<string | null>;
  /**
   * Atomically counts one use. true = counted, false = this person's limit is reached,
   * 'capacity' = the overall daily cap for everyone is reached, 'error' = the counter could not be reached.
   */
  bumpUsage: (userId: string, limit: number) => Promise<boolean | 'capacity' | 'error'>;
  /** Gives a use back when the provider failed, so an outage never eats someone's daily allowance. */
  releaseUsage: (userId: string) => Promise<void>;
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  log: (event: LogEvent) => void;
  now: () => number;
};

const respond = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });

export const MESSAGES = {
  notConnected: 'The assistant isn’t connected yet. Everything else in Rah-e-Tazkiyah works without it.',
  resting: 'The assistant is resting right now. Your reflection is saved either way.',
  busy: 'The assistant is busy right now. Please try again in a few minutes — your reflection is saved either way.',
  slow: 'The assistant took too long to answer. Your reflection is saved either way.',
  dailyLimit: 'You’ve reached today’s limit for the assistant. It will be here again tomorrow.',
  capacity: 'The assistant has had a busy day and is resting until tomorrow. Your reflection is saved either way.',
};

function failureResponse(f: ModelFailure): Response {
  switch (f.kind) {
    case 'rate_limited': {
      const wait = Math.min(Math.max(f.retryAfterS ?? 60, 5), 3600);
      return respond({ error: MESSAGES.busy, code: 'busy', retry_after: wait }, 503, { 'Retry-After': String(wait) });
    }
    case 'timeout': return respond({ error: MESSAGES.slow, code: 'timeout' }, 504);
    case 'auth':
    case 'payment': return respond({ error: MESSAGES.notConnected, code: 'not_connected' }, 503);
    default: return respond({ error: MESSAGES.resting, code: 'unavailable' }, 502);
  }
}

export function createHandler(deps: Deps) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
    const started = deps.now();
    const done = (outcome: string, extra: LogEvent = {}) => deps.log({ event: 'assistant', outcome, ms: deps.now() - started, ...extra });

    // 1. Who is asking? (also the identity for the daily limit)
    const auth = req.headers.get('Authorization');
    const userId = auth ? await deps.getUserId(auth).catch(() => null) : null;
    if (!userId) return respond({ error: 'Not signed in', code: 'unauthenticated' }, 401);

    // 2. Consent, then shape and size.
    let body: unknown;
    try { body = await req.json(); } catch { return respond({ error: 'Invalid request.', code: 'invalid' }, 400); }
    if (!hasConsent(body)) { done('no_consent'); return respond({ error: CONSENT_ERROR, code: 'consent_required' }, 403); }
    const v = validate(body);
    if (!v.ok) return respond({ error: v.error, code: 'invalid' }, 400);

    // 3. Some things should never go to a model. No provider call, no quota used.
    if (needsHumanSupport(v.req)) { done('support'); return respond({ ...SUPPORT_RESPONSE, support: true }); }

    if (!isConfigured(deps.config)) { done('not_configured'); return respond({ error: MESSAGES.notConnected, code: 'not_connected' }, 503); }

    // 4. Per-person daily limit (smaller for anonymous users) and the overall daily cap.
    const allowed = await deps.bumpUsage(userId, deps.dailyLimit).catch(() => 'error' as const);
    if (allowed === 'error') { done('limit_check_failed'); return respond({ error: MESSAGES.resting, code: 'unavailable' }, 503); }
    if (allowed === 'capacity') { done('global_cap'); return respond({ error: MESSAGES.capacity, code: 'capacity' }, 503); }
    if (!allowed) { done('daily_limit'); return respond({ error: MESSAGES.dailyLimit, code: 'daily_limit' }, 429); }

    // 5. Ask the model (timeout, one safe retry, provider limits respected).
    const outcome = await callModel(deps.config, buildMessages(v.req), { fetch: deps.fetch, sleep: deps.sleep });
    const meta: LogEvent = { entries: v.req.entries.length, attempts: outcome.attempts };

    if (!outcome.ok && outcome.kind !== 'bad_output') {
      await deps.releaseUsage(userId).catch(() => {});
      done(outcome.kind, { ...meta, provider_status: outcome.status, ...(outcome.code ? { provider_code: outcome.code } : {}) });
      return failureResponse(outcome);
    }

    // 6. Validate and filter what came back. Anything malformed or out of bounds becomes the neutral fallback.
    const { result, usedFallback } = parseModelOutput(outcome.ok ? outcome.content : '');
    const model = outcome.ok ? outcome.model : deps.config.model;
    done(usedFallback ? 'filtered' : 'ok', { ...meta, model, ...(outcome.ok && outcome.tokensIn !== undefined ? { tokens_in: outcome.tokensIn } : {}), ...(outcome.ok && outcome.tokensOut !== undefined ? { tokens_out: outcome.tokensOut } : {}) });
    return respond({ ...result, model });
  };
}
