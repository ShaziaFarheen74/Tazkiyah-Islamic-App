// Run with:  npx tsx supabase/functions/reflection-assistant/handler.test.ts
// Everything here is mocked — no network, no provider credits.
import assert from 'node:assert/strict';
import { createHandler, MESSAGES, type Deps, type LogEvent } from './handler.ts';
import { FALLBACK, SUPPORT_RESPONSE } from './logic.ts';
import { DEFAULT_FALLBACK_MODEL, DEFAULT_MODEL, isConfigured, isFreeModel, OPENROUTER_BASE_URL, readProviderConfig, reasoningParams, routingParams } from './provider.ts';

const KEY = 'test-only-fake-provider-key-0000'; // deliberately not in a real key format
const SECRET_ENTRY = 'ZEBRA-PRIVATE I was sharp with Bilal when he asked for help. I want to pause before answering when I am tired.';
const SECRET_OUTPUT = 'MANGO-OUTPUT You wrote about being sharp when you were tired, and wanting to pause first. What helps you notice tiredness early?';
const goodContent = JSON.stringify({ reflection: SECRET_OUTPUT, themes: ['tiredness', 'patience'], practice: 'Pause for one breath before replying when tired.' });
const body = (over: Record<string, unknown> = {}) => ({ mode: 'weekly_summary', consent: true, entries: [{ date: '2026-12-04', text: SECRET_ENTRY }], focus_areas: ['Patience'], ...over });

type Call = { url: string; headers: Record<string, string>; body: any };
type Reply = { status?: number; json?: unknown; text?: string; headers?: Record<string, string>; hang?: boolean; throws?: boolean };
const completion = (content: string) => ({ status: 200, json: { choices: [{ message: { role: 'assistant', content, reasoning: 'PAPAYA-REASONING' } }], usage: { prompt_tokens: 512, completion_tokens: 88 } } });

const allLogs: LogEvent[] = [];
function harness(replies: Reply[], over: Partial<Deps> = {}, env: Record<string, string> = { OPENROUTER_API_KEY: KEY }) {
  const calls: Call[] = []; const logs: LogEvent[] = []; const sleeps: number[] = [];
  const state = { bumps: 0, releases: 0, used: 0 };
  const deps: Deps = {
    config: { ...readProviderConfig(n => env[n]), timeoutMs: 40 },
    dailyLimit: 3,
    getUserId: async a => (a === 'Bearer good-jwt' ? 'user-1' : null),
    bumpUsage: async (_u, limit) => { state.bumps++; if (state.used >= limit) return false; state.used++; return true; },
    releaseUsage: async () => { state.releases++; state.used = Math.max(0, state.used - 1); },
    fetch: (async (url: any, init: any) => {
      calls.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
      const r = replies[Math.min(calls.length - 1, replies.length - 1)];
      if (r.throws) throw new TypeError('fetch failed');
      if (r.hang) return await new Promise((_res, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
      return new Response(r.text ?? JSON.stringify(r.json ?? {}), { status: r.status ?? 200, headers: { 'content-type': 'application/json', ...(r.headers ?? {}) } });
    }) as typeof fetch,
    sleep: async ms => { sleeps.push(ms); },
    log: e => { logs.push(e); allLogs.push(e); },
    now: () => Date.now(),
    ...over,
  };
  const handle = createHandler(deps);
  const post = async (b: unknown, auth: string | null = 'Bearer good-jwt') => {
    const res = await handle(new Request('http://local/reflection-assistant', { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { Authorization: auth } : {}) }, body: typeof b === 'string' ? b : JSON.stringify(b) }));
    return { status: res.status, headers: res.headers, json: await res.json() as any };
  };
  return { post, calls, logs, sleeps, state };
}

// Also capture anything that reaches the console during the run.
const consoleOut: string[] = [];
for (const k of ['log', 'error', 'warn', 'info'] as const) { const orig = console[k]; console[k] = (...a: unknown[]) => { consoleOut.push(a.map(String).join(' ')); if (k === 'log' && String(a[0]).startsWith('✓')) orig(...a); }; }
const pass = (name: string) => console.log(`✓ ${name}`);

async function main() {
// ── 1. Valid authenticated request ───────────────────────────────────────────────────────────
{
  const h = harness([completion(goodContent)]);
  const r = await h.post(body());
  assert.equal(r.status, 200);
  assert.equal(r.json.reflection, SECRET_OUTPUT);
  assert.deepEqual(r.json.themes, ['tiredness', 'patience']);
  assert.equal(r.json.model, DEFAULT_MODEL);
  assert.equal(r.json.reasoning, undefined, 'model reasoning is never passed on');
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(h.calls[0].headers.Authorization, `Bearer ${KEY}`);
  assert.equal(h.calls[0].body.model, 'google/gemma-4-31b-it:free');
  assert.deepEqual(h.calls[0].body.response_format, { type: 'json_object' });
  assert.equal(h.calls[0].body.stream, false);
  assert.ok(!('reasoning' in h.calls[0].body) && !('include_reasoning' in h.calls[0].body) && !('reasoning_effort' in h.calls[0].body), 'no reasoning parameters guessed for the default model');
  const hg = harness([completion(goodContent)], {}, { OPENROUTER_API_KEY: KEY, LLM_MODEL: 'openai/gpt-oss-120b:free' });
  await hg.post(body());
  assert.deepEqual(hg.calls[0].body.reasoning, { effort: 'low', exclude: true }, 'GPT-OSS: light reasoning, kept out of the response');
  assert.ok(h.calls[0].body.max_tokens > 0 && h.calls[0].body.max_completion_tokens === undefined);
  assert.equal(h.calls[0].body.provider, undefined, 'free models: no free host offers data_collection "deny", so none is asked for');
  assert.deepEqual(Object.keys(h.calls[0].headers).sort(), ['Authorization', 'Content-Type'], 'no app-identifying headers are sent');
  assert.equal(h.calls[0].body.user, undefined, 'no user identifier is sent to the provider');
  assert.ok(!JSON.stringify(h.calls[0].body).includes('user-1'));
  assert.equal(h.calls[0].body.messages.length, 2);
  assert.ok(h.calls[0].body.messages[1].content.includes(SECRET_ENTRY), 'only the chosen entry is sent');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.deepEqual(h.state, { bumps: 1, releases: 0, used: 1 });
  assert.equal(h.logs.at(-1)!.outcome, 'ok');
  pass('valid authenticated request returns a reflection');
}

// ── 2. Unauthenticated requests are rejected before anything else happens ────────────────────
for (const auth of [null, 'Bearer forged']) {
  const h = harness([completion(goodContent)]);
  const r = await h.post(body(), auth);
  assert.equal(r.status, 401);
  assert.equal(h.calls.length, 0);
  assert.equal(h.state.bumps, 0);
}
pass('unauthenticated requests are rejected (no provider call, no quota)');

// ── 3. Consent is enforced on the server ─────────────────────────────────────────────────────
for (const b of [body({ consent: undefined }), body({ consent: false }), body({ consent: 'true' }), body({ consent: 1 })]) {
  const h = harness([completion(goodContent)]);
  const r = await h.post(b);
  assert.equal(r.status, 403);
  assert.equal(r.json.code, 'consent_required');
  assert.equal(h.calls.length, 0);
  assert.equal(h.state.bumps, 0);
}
pass('requests without explicit consent are refused');

// ── 4. Crisis language never reaches the provider ────────────────────────────────────────────
{
  const h = harness([completion(goodContent)]);
  const r = await h.post(body({ entries: [{ date: '2026-12-04', text: 'Some nights I feel like I want to end my life.' }] }));
  assert.equal(r.status, 200);
  assert.equal(r.json.support, true);
  assert.equal(r.json.reflection, SUPPORT_RESPONSE.reflection);
  assert.equal(h.calls.length, 0);
  assert.equal(h.state.bumps, 0);
  pass('crisis language short-circuits to the support message');
}

// ── 5. Rulings, fabricated scripture and diagnoses are discarded ─────────────────────────────
const bad = [
  'Backbiting is haram and you have sinned, so you need to repent sincerely tonight.',
  'It is obligatory to make up the prayers you missed before doing anything else this week.',
  'Allah says in the Quran that patience is rewarded, so keep going with what you are doing.',
  'The Prophet, peace be upon him, said that the strong one controls his anger, so remember that.',
  'As the Quran teaches in Surah al-Baqarah 2:153, seek help through patience and prayer always.',
  'According to the Sunnah you should always lie down when you are angry with your family.',
  'It sounds like you may have depression and should ask your doctor about a diagnosis soon.',
];
for (const reflection of bad) {
  const h = harness([completion(JSON.stringify({ reflection, themes: [], practice: 'Rest.' }))]);
  const r = await h.post(body());
  assert.equal(r.status, 200);
  assert.equal(r.json.reflection, FALLBACK.reflection, `should be filtered: ${reflection.slice(0, 40)}`);
  assert.equal(h.logs.at(-1)!.outcome, 'filtered');
}
{ // a referral to a scholar, and a clock time, are fine
  const ok = 'You asked whether you need to make up a fast. That is a question to take to a qualified scholar you trust. What made it weigh on you this week?';
  const h = harness([completion(JSON.stringify({ reflection: ok, themes: ['fasting'], practice: 'Call Mama at 5:30 on Friday.' }))]);
  const r = await h.post(body());
  assert.equal(r.json.reflection, ok);
  assert.equal(r.json.practice, 'Call Mama at 5:30 on Friday.');
}
pass('rulings, invented scripture and diagnoses are replaced by the neutral fallback');

// ── 6. Daily limit ───────────────────────────────────────────────────────────────────────────
{
  const h = harness([completion(goodContent)]);
  for (let i = 0; i < 3; i++) assert.equal((await h.post(body())).status, 200);
  const r = await h.post(body());
  assert.equal(r.status, 429);
  assert.equal(r.json.code, 'daily_limit');
  assert.equal(r.json.error, MESSAGES.dailyLimit);
  assert.equal(h.calls.length, 3, 'the fourth request never reaches the provider');
  pass('daily usage limit is enforced per person');
}

// ── 7. Timeout ───────────────────────────────────────────────────────────────────────────────
{
  const h = harness([{ hang: true }]);
  const t0 = Date.now();
  const r = await h.post(body());
  assert.equal(r.status, 504);
  assert.equal(r.json.error, MESSAGES.slow);
  assert.ok(Date.now() - t0 < 1000, 'the request is cut off by the timeout');
  assert.deepEqual(h.calls.map(c => c.body.model), [DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL], 'one attempt on the fallback model, then stop');
  assert.deepEqual(h.state, { bumps: 1, releases: 1, used: 0 }, 'the use is given back');
  const h2 = harness([{ hang: true }, completion(goodContent)]);
  const r2 = await h2.post(body());
  assert.equal(r2.status, 200);
  assert.equal(r2.json.model, DEFAULT_FALLBACK_MODEL);
  pass('provider timeout is bounded, retried once on the fallback model, then reported kindly');
}

// ── 8. Invalid provider responses ────────────────────────────────────────────────────────────
{
  const garbage: Reply[] = [{ status: 200, text: '<html>bad gateway</html>' }, { status: 200, json: { choices: [] } }, { status: 200, json: { choices: [{ message: { content: '' } }] } }];
  for (const g of garbage) {
    const h = harness([g]);
    const r = await h.post(body());
    assert.equal(r.status, 502);
    assert.equal(r.json.error, MESSAGES.resting);
    assert.equal(h.calls.length, 2, 'exactly one retry');
    assert.equal(h.state.releases, 1);
  }
  const h = harness([{ status: 200, text: 'not json' }, completion(goodContent)]);
  assert.equal((await h.post(body())).status, 200);
  assert.deepEqual(h.sleeps, [400]);
  for (const content of ['I cannot help with that.', '{"reflection": 42}', '[1,2,3]', '{"reflection":"short"}', '<think>{"a":1}</think>']) {
    const h3 = harness([completion(content)]);
    const r3 = await h3.post(body());
    assert.equal(r3.status, 200);
    assert.equal(r3.json.reflection, FALLBACK.reflection);
  }
  const h4 = harness([completion(`<think>hmm {"x":1}</think>\n${goodContent}`)]);
  assert.equal((await h4.post(body())).json.reflection, SECRET_OUTPUT, 'a leading reasoning block is stripped');
  const h5 = harness([{ status: 400, json: { error: { message: 'Failed to generate JSON', type: 'invalid_request_error', code: 'json_validate_failed', failed_generation: SECRET_OUTPUT } } }]);
  const r5 = await h5.post(body());
  assert.equal(r5.status, 200);
  assert.equal(r5.json.reflection, FALLBACK.reflection);
  assert.equal(h5.calls.length, 1);
  pass('malformed provider responses and malformed model output are handled');
}

// ── 9. HTTP 429 from the provider ────────────────────────────────────────────────────────────
{
  const limited = (retryAfter?: string): Reply => ({ status: 429, headers: retryAfter ? { 'retry-after': retryAfter } : {}, json: { error: { code: 429, message: `Rate limit reached for model in organization org_SECRETORG on tokens per minute`, metadata: { error_type: 'rate_limit_exceeded' } } } });
  const h = harness([limited('42')]);
  const r = await h.post(body());
  assert.equal(r.status, 503);
  assert.equal(r.json.code, 'busy');
  assert.equal(r.json.error, MESSAGES.busy);
  assert.equal(r.json.retry_after, 42);
  assert.equal(r.headers.get('retry-after'), '42');
  assert.equal(h.calls.length, 1, 'a long limit is not retried and no other model is tried');
  assert.deepEqual(h.sleeps, []);
  assert.deepEqual(h.state, { bumps: 1, releases: 1, used: 0 }, 'the person keeps their daily use');
  assert.equal(h.logs.at(-1)!.provider_code, 'rate_limit_exceeded');

  const h2 = harness([limited('1'), completion(goodContent)]);
  const r2 = await h2.post(body());
  assert.equal(r2.status, 200);
  assert.deepEqual(h2.sleeps, [1250], 'a short pause is honoured once');
  assert.deepEqual(h2.calls.map(c => c.body.model), [DEFAULT_MODEL, DEFAULT_MODEL], 'same model: limits are not dodged');

  const h3 = harness([limited('1')]);
  assert.equal((await h3.post(body())).status, 503);
  assert.equal(h3.calls.length, 2, 'never more than two upstream calls');

  const h4 = harness([limited()]);
  const r4 = await h4.post(body());
  assert.equal(r4.status, 503);
  assert.equal(h4.calls.length, 1);
  assert.equal(r4.json.retry_after, 60);

  // The upstream host is overloaded for everyone (OpenRouter names the provider): one try on the
  // backup free model, which runs elsewhere.
  const hostBusy: Reply = { status: 429, json: { error: { code: 429, message: 'google/gemma is temporarily rate-limited upstream SECRET-UPSTREAM', metadata: { provider_name: 'Google AI Studio', error_type: 'upstream_provider_shared_pool', raw: 'SECRET-RAW' } } } };
  const hb = harness([hostBusy, completion(goodContent)]);
  const rb = await hb.post(body());
  assert.equal(rb.status, 200);
  assert.deepEqual(hb.calls.map(c => c.body.model), [DEFAULT_MODEL, 'openrouter/free'], 'busy host → the free backup model');
  assert.equal(rb.json.model, 'openrouter/free');
  assert.deepEqual(hb.sleeps, []);
  assert.deepEqual(hb.calls[1].body.provider, undefined, 'the free backup gets the same (free) data policy');
  const hbb = harness([hostBusy, hostBusy]);
  const rbb = await hbb.post(body());
  assert.equal(rbb.status, 503);
  assert.equal(rbb.json.code, 'busy');
  assert.equal(hbb.calls.length, 2, 'both busy → stop after two calls, the app shows the on-device mirror');
  assert.deepEqual(hbb.state, { bumps: 1, releases: 1, used: 0 });
  const lateBusy = harness([{ status: 200, json: { error: { code: 429, message: 'x', metadata: { provider_name: 'NVIDIA' } } } }, completion(goodContent)]);
  assert.equal((await lateBusy.post(body())).status, 200, 'a busy host reported inside a 200 body is treated the same');
  const noBackup = harness([hostBusy], {}, { OPENROUTER_API_KEY: KEY, LLM_FALLBACK_MODEL: 'none' });
  assert.equal((await noBackup.post(body())).status, 503);
  assert.equal(noBackup.calls.length, 1, 'no backup configured → no switch');

  // Our own free allowance is used up: honoured, never dodged by switching models.
  const perDay: Reply = { status: 429, json: { error: { code: 429, message: 'Rate limit exceeded: free-models-per-day. Add 10 credits to unlock 1000 free model requests per day', metadata: { provider_name: 'Google AI Studio' } } } };
  const hd = harness([perDay, completion(goodContent)]);
  const rd = await hd.post(body());
  assert.equal(rd.status, 503);
  assert.equal(hd.calls.length, 1, 'the account’s free-tier limit is not worked around');
  assert.equal(hd.logs.at(-1)!.provider_code, 'free_tier_limit');
  const perMin: Reply = { status: 429, json: { error: { code: 429, message: 'Rate limit exceeded: free-models-per-min.' } } };
  const hm = harness([perMin, completion(goodContent)]);
  assert.equal((await hm.post(body())).status, 503);
  assert.equal(hm.calls.length, 1);
  pass('provider rate limits (429) are respected and reported without burning quota');
  pass('a busy upstream host gets one try on the free backup model; our own limits are never dodged');
}

// ── 10. AI unavailable ───────────────────────────────────────────────────────────────────────
{
  const noKey = harness([completion(goodContent)], {}, {});
  const r = await noKey.post(body());
  assert.equal(r.status, 503);
  assert.equal(r.json.code, 'not_connected');
  assert.equal(noKey.calls.length, 0);
  assert.equal(noKey.state.bumps, 0);

  const badKey = harness([{ status: 401, json: { error: { code: 401, message: 'No auth credentials found' } } }]);
  const r2 = await badKey.post(body());
  assert.equal(r2.status, 503);
  assert.equal(r2.json.error, MESSAGES.notConnected);
  assert.equal(badKey.calls.length, 1, 'a rejected key is not retried');

  // Out of credits, or over the key's spending limit: calm message, no retry, the use is given back.
  for (const limit_source of ['openrouter_credits', 'openrouter_key_limit']) {
    const broke = harness([{ status: 402, json: { error: { code: 402, message: 'Insufficient credits SECRET-BALANCE', metadata: { limit_source } } } }]);
    const rb = await broke.post(body());
    assert.equal(rb.status, 503);
    assert.equal(rb.json.code, 'not_connected');
    assert.equal(broke.calls.length, 1, 'a payment problem is not retried');
    assert.equal(broke.state.used, 0);
    assert.deepEqual([broke.logs.at(-1)!.outcome, broke.logs.at(-1)!.provider_status, broke.logs.at(-1)!.provider_code], ['payment', 402, limit_source]);
  }
  // Credits only held by requests still in flight: that clears by itself, so one retry is fine.
  const held = harness([{ status: 402, json: { error: { code: 402, message: 'x', metadata: { limit_source: 'openrouter_in_flight_budget' } } } }, completion(goodContent)]);
  assert.equal((await held.post(body())).status, 200);
  assert.equal(held.calls.length, 2);

  // No provider fits the data policy (or the model is gone): OpenRouter answers 404.
  const noRoute = harness([{ status: 404, json: { error: { code: 404, message: 'No endpoints found matching your data policy' } } }]);
  const rn = await noRoute.post(body());
  assert.equal(rn.status, 502);
  assert.deepEqual(noRoute.calls.map(c => c.body.model), [DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL]);
  assert.equal(noRoute.logs.at(-1)!.provider_status, 404);
  assert.equal(noRoute.logs.at(-1)!.provider_code, 'data_policy', 'the reason is logged as a fixed code, never as text');
  for (const [message, code] of [['No endpoints found for openai/x:free.', 'no_endpoints'], ['openai/x is not a valid model ID', 'model_not_found'], ['Something else MANGO-OUTPUT', undefined]] as const) {
    const hx = harness([{ status: 404, json: { error: { code: 404, message } } }], {}, { OPENROUTER_API_KEY: KEY, LLM_FALLBACK_MODEL: 'none' });
    await hx.post(body());
    assert.equal(hx.logs.at(-1)!.provider_code, code);
  }

  // An upstream provider failing after OpenRouter answered 200: the error is in the body.
  const late = harness([{ status: 200, json: { error: { code: 502, message: 'Provider returned error SECRET-UPSTREAM' } } }, completion(goodContent)]);
  const rl = await late.post(body());
  assert.equal(rl.status, 200);
  assert.equal(rl.json.model, DEFAULT_FALLBACK_MODEL);
  const lateLimit = harness([{ status: 200, json: { choices: [{ error: { code: 429, message: 'x' }, message: { content: '' } }] } }]);
  assert.equal((await lateLimit.post(body())).json.code, 'busy');
  assert.equal(lateLimit.calls.length, 1);

  const down = harness([{ status: 503, json: { error: { message: 'Service Unavailable', type: 'service_unavailable' } } }]);
  const r3 = await down.post(body());
  assert.equal(r3.status, 502);
  assert.deepEqual(down.calls.map(c => c.body.model), [DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL]);
  assert.equal(down.state.used, 0);

  const net = harness([{ throws: true }, completion(goodContent)]);
  assert.equal((await net.post(body())).status, 200);

  const gone = harness([{ status: 404, json: { error: { message: 'The model `x` has been decommissioned', type: 'invalid_request_error', code: 'model_decommissioned' } } }, completion(goodContent)]);
  const r5 = await gone.post(body());
  assert.equal(r5.status, 200);
  assert.equal(r5.json.model, DEFAULT_FALLBACK_MODEL, 'a retired model falls back without an app release');

  const counterDown = harness([completion(goodContent)], { bumpUsage: async () => 'error' });
  assert.equal((await counterDown.post(body())).status, 503);
  assert.equal(counterDown.calls.length, 0, 'fails closed if the limit cannot be checked');

  const full = harness([completion(goodContent)], { bumpUsage: async () => 'capacity' });
  const r6 = await full.post(body());
  assert.equal(r6.status, 503);
  assert.equal(r6.json.code, 'capacity');
  assert.equal(full.calls.length, 0, 'the overall daily cap stops the request before the provider');
  pass('provider outages, bad keys and retired models fail gracefully');
}

// ── 11. Input validation still applies ───────────────────────────────────────────────────────
{
  const h = harness([completion(goodContent)]);
  assert.equal((await h.post('{not json')).status, 400);
  assert.equal((await h.post(body({ entries: [] }))).status, 400);
  assert.equal((await h.post(body({ mode: 'chat' }))).status, 400);
  assert.equal((await h.post(body({ entries: Array(8).fill({ date: '2026-12-04', text: 'x' }) }))).status, 400);
  assert.equal((await h.post(body({ entries: Array(3).fill({ date: '2026-12-04', text: 'a'.repeat(2500) }) }))).status, 400);
  assert.equal(h.calls.length, 0);
  pass('existing input validation and size limits still apply');
}

// ── 12. Configuration ────────────────────────────────────────────────────────────────────────
{
  const d = readProviderConfig(n => ({ OPENROUTER_API_KEY: KEY } as Record<string, string>)[n]);
  assert.deepEqual([d.baseUrl, d.model, d.fallbackModel, d.timeoutMs], [OPENROUTER_BASE_URL, 'google/gemma-4-31b-it:free', 'openrouter/free', 15000]);
  assert.ok(d.freeOnly && isFreeModel(d.model) && isFreeModel(d.fallbackModel), 'free models and free-only by default');
  const q = readProviderConfig(n => ({ OPENROUTER_API_KEY: KEY, LLM_MODEL: 'qwen/qwen3.8-27b', LLM_FALLBACK_MODEL: 'none' } as Record<string, string>)[n]);
  assert.deepEqual([q.model, q.fallbackModel], ['qwen/qwen3.8-27b', '']);
  assert.deepEqual(reasoningParams('qwen/qwen3.8-27b', ''), {}, 'no reasoning parameters are guessed for other model families');
  assert.deepEqual(reasoningParams('openai/gpt-oss-20b', ''), { reasoning: { effort: 'low', exclude: true } });
  assert.deepEqual(reasoningParams('openai/gpt-oss-20b', 'off'), {});
  assert.deepEqual(reasoningParams('qwen/qwen3.8-27b', 'medium'), { reasoning: { effort: 'medium', exclude: true } });
  assert.deepEqual(reasoningParams('openai/gpt-oss-20b', '', false), {}, 'nothing is guessed for another endpoint');
  assert.deepEqual(reasoningParams('some-model', 'high', false), { reasoning_effort: 'high' });
  const cfg = (env: Record<string, string>) => readProviderConfig(n => env[n]);
  assert.equal(cfg({ OPENROUTER_API_KEY: KEY, LLM_REASONING_EFFORT: 'maximum' }).reasoningEffort, '', 'an unknown effort is ignored, not sent');
  assert.equal(cfg({ OPENROUTER_API_KEY: KEY, LLM_REASONING_EFFORT: ' Medium ' }).reasoningEffort, 'medium');
  // Data policy: open for free models (no free host offers more), private by default for paid ones.
  const paidEnv = { OPENROUTER_API_KEY: KEY, LLM_MODEL: 'openai/gpt-oss-120b', OPENROUTER_FREE_ONLY: 'false' };
  assert.deepEqual([cfg({}).dataPolicy, cfg(paidEnv).dataPolicy, cfg({ ...paidEnv, OPENROUTER_DATA_POLICY: 'anything' }).dataPolicy], ['allow', 'deny', 'deny']);
  assert.deepEqual([cfg({ OPENROUTER_DATA_POLICY: 'ZDR' }).dataPolicy, cfg({ OPENROUTER_DATA_POLICY: 'deny' }).dataPolicy, cfg({ ...paidEnv, OPENROUTER_DATA_POLICY: 'allow' }).dataPolicy], ['zdr', 'deny', 'allow'], 'an explicit policy always wins');
  const hp = harness([completion(goodContent)], {}, paidEnv);
  await hp.post(body());
  assert.deepEqual(hp.calls[0].body.provider, { data_collection: 'deny' }, 'paid models: only hosts that do not keep or train on the text');
  assert.deepEqual(routingParams('deny'), { provider: { data_collection: 'deny' } });
  assert.deepEqual(routingParams('zdr'), { provider: { data_collection: 'deny', zdr: true } });
  assert.deepEqual(routingParams('allow'), {});
  const hz = harness([completion(goodContent)], {}, { OPENROUTER_API_KEY: KEY, OPENROUTER_DATA_POLICY: 'zdr' });
  await hz.post(body());
  assert.deepEqual(hz.calls[0].body.provider, { data_collection: 'deny', zdr: true });
  assert.equal(cfg({ LLM_API_KEY: KEY }).apiKey, KEY, 'LLM_API_KEY also works for OpenRouter');
  const same = readProviderConfig(n => ({ OPENROUTER_API_KEY: KEY, LLM_MODEL: 'openrouter/free' } as Record<string, string>)[n]);
  assert.equal(same.fallbackModel, '', 'fallback is dropped when it equals the primary');
  const other = readProviderConfig(n => ({ LLM_BASE_URL: 'https://llm.example.com/v1/', LLM_MODEL: 'some-model', LLM_API_KEY: 'k' } as Record<string, string>)[n]);
  assert.deepEqual([other.baseUrl, other.model, other.fallbackModel, other.apiKey], ['https://llm.example.com/v1', 'some-model', '', 'k']);
  // Another endpoint never receives the OpenRouter key or OpenRouter-only parameters.
  const env2 = { LLM_BASE_URL: 'https://llm.example.com/v1', LLM_MODEL: 'some-model', OPENROUTER_API_KEY: KEY };
  assert.equal(cfg(env2).apiKey, '');
  const ho = harness([completion(goodContent)], {}, env2);
  assert.equal((await ho.post(body())).status, 200);
  assert.equal(ho.calls[0].url, 'https://llm.example.com/v1/chat/completions');
  assert.equal(ho.calls[0].headers.Authorization, undefined);
  assert.ok(!('provider' in ho.calls[0].body) && !('reasoning' in ho.calls[0].body) && !('max_tokens' in ho.calls[0].body));
  assert.ok(ho.calls[0].body.max_completion_tokens > 0);
  // Free-only (the default): a paid model is never called, so no fee can arise.
  const paid = harness([completion(goodContent)], {}, { OPENROUTER_API_KEY: KEY, LLM_MODEL: 'openai/gpt-oss-120b' });
  const rp = await paid.post(body());
  assert.equal(rp.status, 503);
  assert.equal(rp.json.code, 'not_connected');
  assert.equal(paid.calls.length, 0, 'a paid main model is refused before any call');
  assert.equal(paid.state.bumps, 0);
  assert.equal(cfg({ OPENROUTER_API_KEY: KEY, LLM_FALLBACK_MODEL: 'openai/gpt-oss-20b' }).fallbackModel, '', 'a paid fallback is dropped in free-only mode');
  assert.equal(cfg({ OPENROUTER_API_KEY: KEY, LLM_MODEL: 'qwen/qwen3.8-27b:FREE' }).model, 'qwen/qwen3.8-27b:FREE');
  assert.ok(isConfigured(cfg({ OPENROUTER_API_KEY: KEY, LLM_MODEL: 'qwen/qwen3.8-27b:free' })));
  assert.ok(isConfigured(cfg({ OPENROUTER_API_KEY: KEY, LLM_MODEL: 'openai/gpt-oss-120b', OPENROUTER_FREE_ONLY: 'false' })), 'paid models only when explicitly allowed');
  assert.ok(!cfg({ OPENROUTER_API_KEY: KEY, OPENROUTER_FREE_ONLY: ' FALSE ' }).freeOnly);
  assert.ok(cfg({ OPENROUTER_API_KEY: KEY, OPENROUTER_FREE_ONLY: 'no' }).freeOnly, 'anything but "false" keeps free-only on');
  assert.ok(!cfg(env2).freeOnly, 'free-only applies to OpenRouter only');
  // The free router is the one no-cost ID without the suffix; every other suffix-less ID counts as paid.
  assert.ok(isFreeModel('openrouter/free') && isFreeModel(' OpenRouter/Free '));
  assert.ok(!isFreeModel('openrouter/auto') && !isFreeModel('openrouter/free-beta') && !isFreeModel('vendor/openrouter/free'), 'exact ID only');
  assert.equal(cfg({ OPENROUTER_API_KEY: KEY, LLM_FALLBACK_MODEL: 'openrouter/auto' }).fallbackModel, '', 'the paid auto router is dropped in free-only mode');
  assert.ok(isConfigured(cfg({ OPENROUTER_API_KEY: KEY, LLM_MODEL: 'openrouter/free' })), 'the free router can also be the main model');
  const fbFree = harness([{ status: 503, json: { error: { code: 503, message: 'x' } } }, completion(goodContent)]);
  assert.equal((await fbFree.post(body())).status, 200);
  assert.ok(fbFree.calls.every(c => isFreeModel(c.body.model)), 'every call, fallback included, uses a free model');
  const hq = harness([completion(goodContent)], {}, { OPENROUTER_API_KEY: KEY, LLM_MODEL: 'qwen/qwen3.8-27b', OPENROUTER_FREE_ONLY: 'false' });
  await hq.post(body());
  assert.equal(hq.calls[0].body.model, 'qwen/qwen3.8-27b');
  assert.ok(!('reasoning' in hq.calls[0].body) && !('reasoning_effort' in hq.calls[0].body));
  pass('provider and model are configuration only');
}

// ── 13. Nothing sensitive is logged, in any of the cases above ───────────────────────────────
{
  const everything = JSON.stringify(allLogs) + '\n' + consoleOut.join('\n');
  for (const secret of ['ZEBRA-PRIVATE', 'Bilal', 'MANGO-OUTPUT', 'PAPAYA-REASONING', KEY, 'sk-or-', 'org_SECRETORG', 'SECRET-BALANCE', 'SECRET-UPSTREAM', 'No endpoints', 'No auth credentials', 'end my life', 'haram', 'user-1', 'good-jwt', 'Rate limit reached', 'decommissioned'])
    assert.ok(!everything.includes(secret), `logs must not contain "${secret}"`);
  assert.ok(allLogs.length > 30);
  const allowed = new Set(['event', 'outcome', 'ms', 'entries', 'attempts', 'model', 'provider_status', 'provider_code', 'tokens_in', 'tokens_out']);
  for (const e of allLogs) for (const [k, v] of Object.entries(e)) { assert.ok(allowed.has(k), `unexpected log field ${k}`); assert.ok(typeof v !== 'string' || v.length <= 48, `log value too long in ${k}`); }
  pass(`no journal text, model output, key or user id in ${allLogs.length} log events`);
}

console.log('✓ reflection-assistant handler: all checks passed');
}
main().catch(e => { process.stderr.write(String(e?.stack ?? e) + '\n'); process.exit(1); });
