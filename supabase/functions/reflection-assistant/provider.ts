/**
 * Model provider client — hosted, OpenAI-compatible Chat Completions (OpenRouter by default).
 *
 * No Deno APIs and no globals other than AbortController/setTimeout, so it runs under any test
 * runner with a mocked `fetch` (see handler.test.ts). Nothing in this file logs or stores text.
 *
 * Reliability rules:
 *   - every call has a hard timeout;
 *   - at most TWO upstream calls per request (one retry or one fallback-model call);
 *   - HTTP 429 for OUR account (e.g. OpenRouter's free-models-per-day allowance) is honoured,
 *     never worked around: we wait only if asked for a very short pause, otherwise we stop and
 *     tell the person to try later. We never switch keys or accounts to get past a limit.
 *   - A 429 that OpenRouter attributes to an overloaded UPSTREAM host (it names the provider, or
 *     says "upstream") is the host being busy for everyone, not our limit: that gets one try on
 *     the backup free model, which runs elsewhere.
 */

export type ProviderConfig = {
  baseUrl: string;        // no trailing slash
  apiKey: string;
  model: string;
  fallbackModel: string;  // '' = none
  timeoutMs: number;      // per upstream call
  reasoningEffort: string; // '' = pick by model family, 'off' = never send reasoning parameters
  dataPolicy: DataPolicy;  // OpenRouter only: which upstream providers may handle the text
  freeOnly: boolean;       // OpenRouter only: never call a model that costs money
};

/**
 * deny  = only providers that do not train on or keep the text (the default for paid models);
 * zdr   = only Zero Data Retention endpoints (strictest; fails if the model has none);
 * allow = no restriction. The default for `:free` models: no free host offers `deny`, so OpenRouter
 *         answers 404 for a free model under it. Free hosts may keep the text and train on it, and
 *         the consent screen says so.
 */
export type DataPolicy = 'deny' | 'zdr' | 'allow';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
/**
 * Free (`:free`) variants: no charge per token. OpenRouter limits them to 20 requests a minute and
 * 50 a day per account (1,000 a day once $10 of credit has ever been bought).
 * Checked against https://openrouter.ai/api/v1/models on 2026-12-07: listed at price 0 and accepts
 * JSON output. The free GPT-OSS variants used earlier were withdrawn by then.
 */
export const DEFAULT_MODEL = 'google/gemma-4-31b-it:free';
/**
 * The backup: OpenRouter's Free Models Router, which picks one of the free models that is up at
 * that moment (listed at price 0/0 on 2026-12-07). Used once when the main model is busy upstream,
 * times out, or has been withdrawn.
 */
export const DEFAULT_FALLBACK_MODEL = 'openrouter/free';
/**
 * No-cost routers that don't carry the `:free` suffix. Exact IDs only — anything else without the
 * suffix (for example the paid `openrouter/auto`) is treated as paid.
 */
const FREE_ROUTERS = new Set(['openrouter/free']);
/** OpenRouter marks every no-cost variant with `:free`; the free router is the one listed exception. */
export const isFreeModel = (model: string) => /:free$/i.test(model.trim()) || FREE_ROUTERS.has(model.trim().toLowerCase());
const MAX_SHORT_WAIT_S = 3;
const MAX_OUTPUT_TOKENS = 900; // leaves room for a reasoning model's hidden reasoning before the short JSON answer

export function readProviderConfig(get: (name: string) => string | undefined): ProviderConfig {
  const baseUrl = (get('LLM_BASE_URL') || OPENROUTER_BASE_URL).trim().replace(/\/+$/, '');
  const openRouter = baseUrl === OPENROUTER_BASE_URL;
  const model = (get('LLM_MODEL') || (openRouter ? DEFAULT_MODEL : '')).trim();
  const fb = get('LLM_FALLBACK_MODEL');
  let fallbackModel = (fb === undefined || fb.trim() === '' ? (openRouter ? DEFAULT_FALLBACK_MODEL : '') : fb).trim();
  if (fallbackModel.toLowerCase() === 'none' || fallbackModel === model) fallbackModel = '';
  // Free-only is on unless OPENROUTER_FREE_ONLY=false: a paid model is then never called, so no fee
  // can arise even if LLM_MODEL is changed by mistake.
  const freeOnly = openRouter && (get('OPENROUTER_FREE_ONLY') || '').trim().toLowerCase() !== 'false';
  if (freeOnly && fallbackModel && !isFreeModel(fallbackModel)) fallbackModel = '';
  const t = Number(get('LLM_TIMEOUT_MS'));
  const effort = (get('LLM_REASONING_EFFORT') || '').trim().toLowerCase();
  const policy = (get('OPENROUTER_DATA_POLICY') || '').trim().toLowerCase();
  return {
    baseUrl,
    // The OpenRouter key is only ever sent to OpenRouter. Another endpoint uses LLM_API_KEY.
    apiKey: ((openRouter ? get('OPENROUTER_API_KEY') || get('LLM_API_KEY') : get('LLM_API_KEY')) || '').trim(),
    model,
    fallbackModel,
    timeoutMs: Number.isFinite(t) && t >= 1000 && t <= 60000 ? t : 15000,
    reasoningEffort: effort === 'off' || EFFORTS.has(effort) ? effort : '', // an unknown value would be a 400 on every request
    dataPolicy: policy === 'zdr' || policy === 'allow' || policy === 'deny' ? policy : isFreeModel(model) ? 'allow' : 'deny',
    freeOnly,
  };
}

const EFFORTS = new Set(['minimal', 'low', 'medium', 'high', 'xhigh', 'none']);
const isOpenRouter = (c: ProviderConfig) => c.baseUrl === OPENROUTER_BASE_URL;

/**
 * Is the provider usable at all? OpenRouter always needs a key (a custom base URL may not), and in
 * free-only mode the main model must be a `:free` variant.
 */
export const isConfigured = (c: ProviderConfig) =>
  !!c.model && (!isOpenRouter(c) || (!!c.apiKey && (!c.freeOnly || isFreeModel(c.model))));

/**
 * Reasoning models spend output tokens thinking. For this short mirror-back task we ask for the
 * lightest setting and keep the reasoning text out of the response. We only send reasoning
 * parameters for a model family known to accept them, or when LLM_REASONING_EFFORT asks for it.
 * OpenRouter takes one `reasoning` object for every model; other endpoints get the plain
 * OpenAI-style `reasoning_effort`, and only when it is set explicitly.
 */
export function reasoningParams(model: string, override: string, openRouter = true): Record<string, unknown> {
  if (override === 'off') return {};
  if (!openRouter) return override ? { reasoning_effort: override } : {};
  const effort = override || (/^openai\/gpt-oss/i.test(model) ? 'low' : '');
  return effort ? { reasoning: { effort, exclude: true } } : {};
}

/** Which upstream providers OpenRouter may pass the text to. */
export function routingParams(policy: DataPolicy): Record<string, unknown> {
  if (policy === 'allow') return {};
  return { provider: policy === 'zdr' ? { data_collection: 'deny', zdr: true } : { data_collection: 'deny' } };
}

function requestBody(cfg: ProviderConfig, model: string, messages: ChatMessage[]): Record<string, unknown> {
  const common = { model, messages, temperature: 0.4, stream: false, response_format: { type: 'json_object' } };
  // OpenRouter documents `max_tokens`; newer OpenAI-style endpoints expect `max_completion_tokens`.
  return isOpenRouter(cfg)
    ? { ...common, max_tokens: MAX_OUTPUT_TOKENS, ...reasoningParams(model, cfg.reasoningEffort, true), ...routingParams(cfg.dataPolicy) }
    : { ...common, max_completion_tokens: MAX_OUTPUT_TOKENS, ...reasoningParams(model, cfg.reasoningEffort, false) };
}

export type ChatMessage = { role: string; content: string };
export type FailureKind = 'rate_limited' | 'timeout' | 'unavailable' | 'auth' | 'payment' | 'model_unavailable' | 'rejected' | 'bad_response' | 'bad_output';
export type ModelSuccess = { ok: true; content: string; model: string; attempts: number; tokensIn?: number; tokensOut?: number };
export type ModelFailure = { ok: false; kind: FailureKind; status: number; code: string; attempts: number; retryAfterS?: number; upstreamBusy?: boolean };
export type ModelOutcome = ModelSuccess | ModelFailure;

export type ProviderDeps = { fetch: typeof fetch; sleep: (ms: number) => Promise<void> };

/** Provider error codes are short enums; anything else is dropped so no free text reaches a log. */
const safeCode = (v: unknown) => (typeof v === 'string' && /^[a-z0-9_]{1,48}$/i.test(v) ? v : '');
const MODEL_GONE = new Set(['model_not_found', 'model_decommissioned', 'model_deprecated', 'model_not_active', 'model_terms_required']);

/**
 * OpenRouter's `error.code` is the HTTP status as a number, so the useful enum is in
 * `error.metadata`. Other providers put a short string in `error.code` or `error.type`.
 * The message itself is never kept or logged (it can echo model output): at most it is matched
 * against a few fixed phrases by reasonCode, and only that enum survives.
 */
const errorCode = (err: any) => safeCode(err?.code) || safeCode(err?.type) || safeCode(err?.metadata?.limit_source) || safeCode(err?.metadata?.error_type) || reasonCode(err?.message);

/**
 * OpenRouter's 404 carries no machine-readable code, only a sentence. Turn the few reasons that
 * matter into a fixed enum so the log can say why, without keeping any of the sentence itself.
 */
function reasonCode(message: unknown): string {
  if (typeof message !== 'string') return '';
  const m = message.slice(0, 300).toLowerCase();
  if (/free-models-per-(day|min)/.test(m)) return 'free_tier_limit';
  if (/data policy|privacy|publication|training/.test(m)) return 'data_policy';
  if (/no endpoints? found|no allowed providers|no providers? available/.test(m)) return 'no_endpoints';
  if (/not a valid model|model .*not found|no such model|unknown model/.test(m)) return 'model_not_found';
  return '';
}

/**
 * A 429 caused by the upstream host being overloaded (not by our own allowance). OpenRouter names
 * the upstream provider in `metadata.provider_name` for errors that came from it.
 */
function isUpstreamBusy(err: any): boolean {
  if (reasonCode(err?.message) === 'free_tier_limit' || err?.metadata?.limit_source) return false;
  return typeof err?.metadata?.provider_name === 'string' || /upstream/i.test(String(err?.metadata?.error_type ?? ''));
}

type Failure = Omit<ModelFailure, 'attempts'>;
function classify(status: number, code: string, retryAfterS?: number, upstreamBusy = false): Failure {
  const base = { ok: false as const, status, code };
  if (status === 429) return { ...base, kind: 'rate_limited', retryAfterS, ...(upstreamBusy ? { upstreamBusy } : {}) };
  if (status === 401 || status === 403) return { ...base, kind: 'auth' };
  // 402: out of credits or over the key's spending limit (never retried), unless OpenRouter says
  // the balance is only held by requests still in flight, which clears by itself.
  if (status === 402) return { ...base, kind: code === 'openrouter_in_flight_budget' ? 'unavailable' : 'payment' };
  if (status === 404 || MODEL_GONE.has(code)) return { ...base, kind: 'model_unavailable' };
  if (code === 'json_validate_failed') return { ...base, kind: 'bad_output' };
  if (status >= 500 || status === 408) return { ...base, kind: 'unavailable' };
  return { ...base, kind: 'rejected' };
}

function parseRetryAfter(h: string | null): number | undefined {
  if (!h) return undefined;
  const n = Number(h);
  if (Number.isFinite(n) && n >= 0) return Math.ceil(n);
  const at = Date.parse(h);
  return Number.isFinite(at) ? Math.max(0, Math.ceil((at - Date.now()) / 1000)) : undefined;
}

async function once(cfg: ProviderConfig, model: string, messages: ChatMessage[], deps: ProviderDeps): Promise<Omit<ModelSuccess, 'attempts'> | Failure> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await deps.fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}) },
      body: JSON.stringify(requestBody(cfg, model, messages)),
    });

    if (!res.ok) {
      // Read only the machine-readable code. The message (and an upstream `failed_generation`) can
      // echo model output, so it is never kept.
      let code = '', busy = false;
      try { const err = (await res.json())?.error; code = errorCode(err); busy = isUpstreamBusy(err); } catch { /* not JSON */ }
      return classify(res.status, code, parseRetryAfter(res.headers.get('retry-after')), busy);
    }

    let data: any;
    try { data = await res.json(); } catch { return { ok: false, kind: 'bad_response', status: 200, code: 'invalid_json' }; }
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      // An upstream provider can fail after OpenRouter has already answered 200: the error then
      // arrives in the body, with the real status as a number in `error.code`.
      const err = data?.error ?? data?.choices?.[0]?.error;
      const status = Number(err?.code);
      if (err && Number.isInteger(status) && status >= 400 && status <= 599) return classify(status, errorCode(err), undefined, isUpstreamBusy(err));
      return { ok: false, kind: 'bad_response', status: 200, code: 'empty_content' };
    }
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
      // The host is busy for everyone: one try on the backup free model, which runs elsewhere.
      if (first.upstreamBusy && cfg.fallbackModel) next = { model: cfg.fallbackModel, waitMs: 0 };
      // Our own limit: respect it. A pause of a few seconds is fine; anything longer goes back to the person.
      else if (first.retryAfterS !== undefined && first.retryAfterS <= MAX_SHORT_WAIT_S) next = { model: cfg.model, waitMs: first.retryAfterS * 1000 + 250 };
      break;
    case 'model_unavailable':
    case 'timeout':
      if (cfg.fallbackModel) next = { model: cfg.fallbackModel, waitMs: 0 };
      break;
    case 'unavailable':
    case 'bad_response':
      next = { model: cfg.fallbackModel || cfg.model, waitMs: 400 };
      break;
    default: // auth, payment, rejected, bad_output: a retry would fail the same way
      break;
  }
  if (!next) return { ...first, attempts: 1 };
  if (next.waitMs) await deps.sleep(next.waitMs);
  const second = await once(cfg, next.model, messages, deps);
  return { ...second, attempts: 2 };
}
