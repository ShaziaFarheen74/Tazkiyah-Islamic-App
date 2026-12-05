/**
 * Model provider client — hosted, OpenAI-compatible Chat Completions (Groq by default).
 *
 * No Deno APIs and no globals other than AbortController/setTimeout, so it runs under any test
 * runner with a mocked `fetch` (see handler.test.ts). Nothing in this file logs or stores text.
 *
 * Reliability rules:
 *   - every call has a hard timeout;
 *   - at most TWO upstream calls per request (one retry or one fallback-model call);
 *   - HTTP 429 is honoured, never worked around: we wait only if the provider asks for a very
 *     short pause, otherwise we stop and tell the person to try later. We do not switch models,
 *     keys or accounts to get past a limit.
 */

export type ProviderConfig = {
  baseUrl: string;        // no trailing slash
  apiKey: string;
  model: string;
  fallbackModel: string;  // '' = none
  timeoutMs: number;      // per upstream call
  reasoningEffort: string; // '' = pick by model family, 'off' = never send reasoning parameters
};

export const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
/** Defaults verified against Groq's "Supported models" page (production models) on 2026-12-05. */
export const DEFAULT_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_FALLBACK_MODEL = 'openai/gpt-oss-20b';
const MAX_SHORT_WAIT_S = 3;
const MAX_OUTPUT_TOKENS = 900; // leaves room for a reasoning model's hidden reasoning before the short JSON answer

export function readProviderConfig(get: (name: string) => string | undefined): ProviderConfig {
  const baseUrl = (get('LLM_BASE_URL') || GROQ_BASE_URL).trim().replace(/\/+$/, '');
  const isGroq = baseUrl === GROQ_BASE_URL;
  const model = (get('LLM_MODEL') || (isGroq ? DEFAULT_MODEL : '')).trim();
  const fb = get('LLM_FALLBACK_MODEL');
  let fallbackModel = (fb === undefined || fb.trim() === '' ? (isGroq ? DEFAULT_FALLBACK_MODEL : '') : fb).trim();
  if (fallbackModel.toLowerCase() === 'none' || fallbackModel === model) fallbackModel = '';
  const t = Number(get('LLM_TIMEOUT_MS'));
  return {
    baseUrl,
    apiKey: (get('GROQ_API_KEY') || get('LLM_API_KEY') || '').trim(),
    model,
    fallbackModel,
    timeoutMs: Number.isFinite(t) && t >= 1000 && t <= 60000 ? t : 15000,
    reasoningEffort: (get('LLM_REASONING_EFFORT') || '').trim().toLowerCase(),
  };
}

/** Is the provider usable at all? (Groq always needs a key; a custom base URL may not.) */
export const isConfigured = (c: ProviderConfig) => !!c.model && (c.baseUrl !== GROQ_BASE_URL || !!c.apiKey);

/**
 * Reasoning models spend output tokens thinking. For this short mirror-back task we ask for the
 * lightest setting and keep the reasoning text out of the response. Parameters differ per model
 * family and an unsupported value is a 400, so we only send what a family is documented to accept.
 */
export function reasoningParams(model: string, override: string): Record<string, unknown> {
  if (override === 'off') return {};
  const gptOss = /^openai\/gpt-oss/i.test(model);
  if (override) return gptOss ? { reasoning_effort: override, include_reasoning: false } : { reasoning_effort: override };
  return gptOss ? { reasoning_effort: 'low', include_reasoning: false } : {};
}

export type ChatMessage = { role: string; content: string };
export type FailureKind = 'rate_limited' | 'timeout' | 'unavailable' | 'auth' | 'model_unavailable' | 'rejected' | 'bad_response' | 'bad_output';
export type ModelSuccess = { ok: true; content: string; model: string; attempts: number; tokensIn?: number; tokensOut?: number };
export type ModelFailure = { ok: false; kind: FailureKind; status: number; code: string; attempts: number; retryAfterS?: number };
export type ModelOutcome = ModelSuccess | ModelFailure;

export type ProviderDeps = { fetch: typeof fetch; sleep: (ms: number) => Promise<void> };

/** Provider error codes are short enums; anything else is dropped so no free text reaches a log. */
const safeCode = (v: unknown) => (typeof v === 'string' && /^[a-z0-9_]{1,48}$/i.test(v) ? v : '');
const MODEL_GONE = new Set(['model_not_found', 'model_decommissioned', 'model_deprecated', 'model_not_active', 'model_terms_required']);

function parseRetryAfter(h: string | null): number | undefined {
  if (!h) return undefined;
  const n = Number(h);
  if (Number.isFinite(n) && n >= 0) return Math.ceil(n);
  const at = Date.parse(h);
  return Number.isFinite(at) ? Math.max(0, Math.ceil((at - Date.now()) / 1000)) : undefined;
}

async function once(cfg: ProviderConfig, model: string, messages: ChatMessage[], deps: ProviderDeps): Promise<Omit<ModelSuccess, 'attempts'> | Omit<ModelFailure, 'attempts'>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await deps.fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}) },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        stream: false,
        response_format: { type: 'json_object' },
        ...reasoningParams(model, cfg.reasoningEffort),
      }),
    });

    if (!res.ok) {
      // Read only the machine-readable code. The message (and Groq's `failed_generation`) can echo
      // model output, so it is never kept.
      let code = '';
      try { const body = await res.json(); code = safeCode(body?.error?.code) || safeCode(body?.error?.type); } catch { /* not JSON */ }
      const base = { ok: false as const, status: res.status, code };
      if (res.status === 429) return { ...base, kind: 'rate_limited', retryAfterS: parseRetryAfter(res.headers.get('retry-after')) };
      if (res.status === 401 || res.status === 403) return { ...base, kind: 'auth' };
      if (res.status === 404 || MODEL_GONE.has(code)) return { ...base, kind: 'model_unavailable' };
      if (code === 'json_validate_failed') return { ...base, kind: 'bad_output' };
      if (res.status >= 500 || res.status === 408) return { ...base, kind: 'unavailable' };
      return { ...base, kind: 'rejected' };
    }

    let data: any;
    try { data = await res.json(); } catch { return { ok: false, kind: 'bad_response', status: 200, code: 'invalid_json' }; }
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) return { ok: false, kind: 'bad_response', status: 200, code: 'empty_content' };
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
    return { ok: true, content, model, tokensIn: num(data?.usage?.prompt_tokens), tokensOut: num(data?.usage?.completion_tokens) };
  } catch (e) {
    const aborted = (e as Error)?.name === 'AbortError' || (e as Error)?.name === 'TimeoutError' || controller.signal.aborted;
    return aborted ? { ok: false, kind: 'timeout', status: 0, code: 'timeout' } : { ok: false, kind: 'unavailable', status: 0, code: 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}

export async function callModel(cfg: ProviderConfig, messages: ChatMessage[], deps: ProviderDeps): Promise<ModelOutcome> {
  const first = await once(cfg, cfg.model, messages, deps);
  if (first.ok) return { ...first, attempts: 1 };

  let next: { model: string; waitMs: number } | null = null;
  switch (first.kind) {
    case 'rate_limited':
      // Respect the limit. A pause of a few seconds is fine; anything longer goes back to the person.
      if (first.retryAfterS !== undefined && first.retryAfterS <= MAX_SHORT_WAIT_S) next = { model: cfg.model, waitMs: first.retryAfterS * 1000 + 250 };
      break;
    case 'model_unavailable':
    case 'timeout':
      if (cfg.fallbackModel) next = { model: cfg.fallbackModel, waitMs: 0 };
      break;
    case 'unavailable':
    case 'bad_response':
      next = { model: cfg.fallbackModel || cfg.model, waitMs: 400 };
      break;
    default: // auth, rejected, bad_output: a retry would fail the same way
      break;
  }
  if (!next) return { ...first, attempts: 1 };
  if (next.waitMs) await deps.sleep(next.waitMs);
  const second = await once(cfg, next.model, messages, deps);
  return { ...second, attempts: 2 };
}
