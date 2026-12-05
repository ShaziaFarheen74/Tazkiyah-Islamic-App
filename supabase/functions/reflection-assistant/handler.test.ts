// Run with:  npx tsx supabase/functions/reflection-assistant/handler.test.ts
// Everything here is mocked — no network, no Groq credits.
import assert from 'node:assert/strict';
import { createHandler, MESSAGES, type Deps, type LogEvent } from './handler.ts';
import { FALLBACK, SUPPORT_RESPONSE } from './logic.ts';
import { DEFAULT_FALLBACK_MODEL, DEFAULT_MODEL, GROQ_BASE_URL, readProviderConfig, reasoningParams } from './provider.ts';

const KEY = 'test-only-fake-provider-key-0000'; // deliberately not in Groq's key format
const SECRET_ENTRY = 'ZEBRA-PRIVATE I was sharp with Bilal when he asked for help. I want to pause before answering when I am tired.';
const SECRET_OUTPUT = 'MANGO-OUTPUT You wrote about being sharp when you were tired, and wanting to pause first. What helps you notice tiredness early?';
const goodContent = JSON.stringify({ reflection: SECRET_OUTPUT, themes: ['tiredness', 'patience'], practice: 'Pause for one breath before replying when tired.' });
const body = (over: Record<string, unknown> = {}) => ({ mode: 'weekly_summary', consent: true, entries: [{ date: '2026-12-04', text: SECRET_ENTRY }], focus_areas: ['Patience'], ...over });

type Call = { url: string; headers: Record<string, string>; body: any };
type Reply = { status?: number; json?: unknown; text?: string; headers?: Record<string, string>; hang?: boolean; throws?: boolean };
const completion = (content: string) => ({ status: 200, json: { choices: [{ message: { role: 'assistant', content, reasoning: 'PAPAYA-REASONING' } }], usage: { prompt_tokens: 512, completion_tokens: 88 } } });

const allLogs: LogEvent[] = [];
function harness(replies: Reply[], over: Partial<Deps> = {}, env: Record<string, string> = { GROQ_API_KEY: KEY }) {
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
  assert.equal(h.calls[0].url, `${GROQ_BASE_URL}/chat/completions`);
  assert.equal(h.calls[0].headers.Authorization, `Bearer ${KEY}`);
  assert.equal(h.calls[0].body.model, 'openai/gpt-oss-120b');
  assert.deepEqual(h.calls[0].body.response_format, { type: 'json_object' });
  assert.equal(h.calls[0].body.stream, false);
  assert.equal(h.calls[0].body.include_reasoning, false);
  assert.equal(h.calls[0].body.reasoning_effort, 'low');
  assert.ok(h.calls[0].body.max_completion_tokens > 0 && h.calls[0].body.max_tokens === undefined);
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
  const limited = (retryAfter?: string): Reply => ({ status: 429, headers: retryAfter ? { 'retry-after': retryAfter } : {}, json: { error: { message: `Rate limit reached for model in organization org_SECRETORG on tokens per minute`, type: 'tokens', code: 'rate_limit_exceeded' } } });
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
  pass('provider rate limits (429) are respected and reported without burning quota');
}

// ── 10. AI unavailable ───────────────────────────────────────────────────────────────────────
{
  const noKey = harness([completion(goodContent)], {}, {});
  const r = await noKey.post(body());
  assert.equal(r.status, 503);
  assert.equal(r.json.code, 'not_connected');
  assert.equal(noKey.calls.length, 0);
  assert.equal(noKey.state.bumps, 0);

  const badKey = harness([{ status: 401, json: { error: { message: 'Invalid API Key', type: 'invalid_request_error', code: 'invalid_api_key' } } }]);
  const r2 = await badKey.post(body());
  assert.equal(r2.status, 503);
  assert.equal(r2.json.error, MESSAGES.notConnected);
  assert.equal(badKey.calls.length, 1, 'a rejected key is not retried');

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
  assert.equal(full.calls.length, 0, 'the overall daily cap stops the request before Groq');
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
  const d = readProviderConfig(n => ({ GROQ_API_KEY: KEY } as Record<string, string>)[n]);
  assert.deepEqual([d.baseUrl, d.model, d.fallbackModel, d.timeoutMs], [GROQ_BASE_URL, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 15000]);
  const q = readProviderConfig(n => ({ GROQ_API_KEY: KEY, LLM_MODEL: 'qwen/qwen3.8-27b', LLM_FALLBACK_MODEL: 'none' } as Record<string, string>)[n]);
  assert.deepEqual([q.model, q.fallbackModel], ['qwen/qwen3.8-27b', '']);
  assert.deepEqual(reasoningParams('qwen/qwen3.8-27b', ''), {}, 'no reasoning parameters are guessed for other model families');
  assert.deepEqual(reasoningParams('openai/gpt-oss-20b', ''), { reasoning_effort: 'low', include_reasoning: false });
  assert.deepEqual(reasoningParams('openai/gpt-oss-20b', 'off'), {});
  const same = readProviderConfig(n => ({ GROQ_API_KEY: KEY, LLM_MODEL: 'openai/gpt-oss-20b' } as Record<string, string>)[n]);
  assert.equal(same.fallbackModel, '', 'fallback is dropped when it equals the primary');
  const other = readProviderConfig(n => ({ LLM_BASE_URL: 'https://llm.example.com/v1/', LLM_MODEL: 'some-model', LLM_API_KEY: 'k' } as Record<string, string>)[n]);
  assert.deepEqual([other.baseUrl, other.model, other.fallbackModel, other.apiKey], ['https://llm.example.com/v1', 'some-model', '', 'k']);
  const hq = harness([completion(goodContent)], {}, { GROQ_API_KEY: KEY, LLM_MODEL: 'qwen/qwen3.8-27b' });
  await hq.post(body());
  assert.equal(hq.calls[0].body.model, 'qwen/qwen3.8-27b');
  assert.ok(!('reasoning_effort' in hq.calls[0].body) && !('include_reasoning' in hq.calls[0].body));
  pass('provider and model are configuration only');
}

// ── 13. Nothing sensitive is logged, in any of the cases above ───────────────────────────────
{
  const everything = JSON.stringify(allLogs) + '\n' + consoleOut.join('\n');
  for (const secret of ['ZEBRA-PRIVATE', 'Bilal', 'MANGO-OUTPUT', 'PAPAYA-REASONING', KEY, 'gsk_', 'org_SECRETORG', 'end my life', 'haram', 'user-1', 'good-jwt', 'Rate limit reached', 'decommissioned'])
    assert.ok(!everything.includes(secret), `logs must not contain "${secret}"`);
  assert.ok(allLogs.length > 30);
  const allowed = new Set(['event', 'outcome', 'ms', 'entries', 'attempts', 'model', 'provider_status', 'provider_code', 'tokens_in', 'tokens_out']);
  for (const e of allLogs) for (const [k, v] of Object.entries(e)) { assert.ok(allowed.has(k), `unexpected log field ${k}`); assert.ok(typeof v !== 'string' || v.length <= 48, `log value too long in ${k}`); }
  pass(`no journal text, model output, key or user id in ${allLogs.length} log events`);
}

console.log('✓ reflection-assistant handler: all checks passed');
}
main().catch(e => { process.stderr.write(String(e?.stack ?? e) + '\n'); process.exit(1); });
