# Reflection assistant — how the AI is integrated, step by step

## 0. Free and on-device first

Rah-e-Tazkiyah works completely without AI, without an account and without any API key:

| Feature | Where it runs | Cost | Network |
| --- | --- | --- | --- |
| **Reflection mirror** (weekly summary: overview, up to 3 themes, one question, one practice) — `src/services/localReflectionSummary.ts` | On the device, deterministic | Free | None |
| **Help me begin** (gentle starting questions by inner state) — `src/content/innerStates.ts` | On the device | Free | None |
| **Voice typing** in evening check-ins and notes — `src/lib/speech/` | On-device speech recognition only (iOS `SFSpeechRecognizer`, Android `SpeechRecognizer`, Chrome/Edge `processLocally`) | Free | None; hidden where only cloud recognition exists |
| **Online reflection assistant** (this document) | Supabase Edge Function → OpenRouter → a free `:free` model | $0 (free models only) | Only the entries the person ticks, only when they switch it on |

The online assistant is **off by default** for every user (a stored setting reads as *on* only if it
is exactly `true`). If it is on but can't be reached — offline, not configured in this build, busy,
or the free model's daily limit is used up — the weekly screen quietly shows the on-device mirror
instead, with one calm line saying so.

Rah-e-Tazkiyah's optional Reflection assistant uses an **open-weight model reached through
[OpenRouter](https://openrouter.ai)**, called only from a Supabase Edge Function. OpenRouter is a
single API in front of many model hosts: it passes each request to one of the companies running the
chosen model. The app never talks to OpenRouter and never holds a key.
Provider and model are server settings, so they can change without an app release.

## 1. What the assistant does (and deliberately does not)

| It does | It never does |
| --- | --- |
| Summarises the journal entries the person **ticks**, in 2–3 sentences | Read anything automatically or in the background |
| Asks one gentle, open question | Read *Between Me & Allah*, duʿāʾs or Rights notes (no code path sends them) |
| Names up to three themes in the person's own words | Give fatwas or rulings, act as a scholar, or present an interpretation as established teaching |
| Suggests one small practice for the week | Quote, cite or invent any Qur'an verse or ḥadīth |
| Points religious questions to a qualified scholar | Diagnose or label mental health; give medical advice |
| | Score, rank, compare, store or analyse what it read |

It is **off by default**. The person turns it on in *Profile → Online reflection assistant*. Then, in
the *Weekly reflection*, they tick the entries and press **Ask the online assistant instead** (the
main button, **Show my reflection mirror**, always stays on the device).

## 2. Architecture

```
┌────────────────┐ 1. Supabase JWT + ticked entries     ┌───────────────────────────────────┐
│ Rah-e-Tazkiyah │    + consent: true  (HTTPS)          │ Edge Function: reflection-assistant│
│ src/lib/ai.ts  │ ───────────────────────────────────▶ │  1. verify the user (JWT)          │
│ aiPayload.ts   │                                      │  2. require consent: true          │
└────────────────┘ ◀─────────────────────────────────── │  3. validate + size-limit          │
        ▲          6. {reflection, themes, practice}    │  4. crisis screen (no model call)  │
        │             or a short friendly error         │  5. daily limit (Postgres)         │
        │                                               │  6. guarded prompt → OpenRouter    │
        │                                               │  7. validate + filter the output   │
        │                                               └──────────────┬────────────────────┘
        │                                            OPENROUTER_API_KEY│ (Supabase secret)
        │                                                              ▼
        │                                               ┌───────────────────────────────────┐
        └── nothing reaches the app from OpenRouter ─── │ OpenRouter API (OpenAI-compatible) │
            directly                                    │ google/gemma-4-31b-it:free →       │
                                                        │ openrouter/free (if busy)          │
                                                        └──────────────┬────────────────────┘
                                                                       ▼
                                                        a model host that fits the data policy
```

| File | Role |
| --- | --- |
| `src/lib/aiPayload.ts` | Builds the only request the app sends: ticked entries only, `consent: true`, size-bounded |
| `src/lib/ai.ts` | Calls the Edge Function; turns every failure into a calm message |
| `src/app/assistant.tsx` | The consent screen (on/off, what is shared, who processes it) |
| `src/features/assistant/ReflectionMirrorCard.tsx` | Entry picker and result card in the weekly reflection: on-device mirror by default, online assistant only when switched on, on-device fallback when it fails |
| `src/services/localReflectionSummary.ts` | The free, on-device mirror (no network) |
| `supabase/functions/reflection-assistant/index.ts` | Wires secrets, Supabase auth and the usage counter into the handler |
| `.../handler.ts` | The request pipeline above |
| `.../provider.ts` | OpenRouter client: timeout, one safe retry, fallback model, data policy, 429 and 402 handling |
| `.../logic.ts` | Validation, crisis screen, system prompt, output filter |
| `supabase/migrations/*.sql` | `ai_usage` and `ai_usage_total` tables, `claim_ai_use()` and `release_ai_use()` |

## 3. Model choice — free models only

Checked against `openrouter.ai/api/v1/models` on **7 December 2026**:

| Setting | Model | Why |
| --- | --- | --- |
| **Default** (`LLM_MODEL`) | `google/gemma-4-31b-it:free` | Open-weight, follows instructions well, supports JSON output. **$0** per token. |
| **Fallback** (`LLM_FALLBACK_MODEL`) | `openrouter/free` | OpenRouter's free models router: it picks one of the free models that is available, so one host being busy doesn't stop the assistant. **$0** (it only ever routes to free models). |

**Free-only guard.** With OpenRouter, `OPENROUTER_FREE_ONLY` is on unless set to `false`. The function
then refuses to call any model whose ID doesn't end in `:free`, with one exact exception: `openrouter/free`,
OpenRouter's free models router, which is priced at $0 and only routes to free models (`openrouter/auto` and
every other router stay blocked) — a paid main model is never called
(the assistant reports it isn't connected), and a paid fallback is silently dropped. So a typo in
`LLM_MODEL` can't turn into a bill.

**What "free" means on OpenRouter** (see openrouter.ai/pricing and the FAQ):
- `:free` models cost nothing. Free use is limited to about **20 requests a minute and 50 a day per
  account** (1,000 a day once an account has bought at least $10 of credit). Failed requests count too.
- Free models are often busy. A `429` such as `upstream_provider_shared_pool` means the free host is
  overloaded for everyone, not that you did anything wrong. The function then tries `openrouter/free`
  once (no wait); if that is busy too, the app shows the on-device mirror. A busy retry uses two of the
  account's 50 free requests a day; it still counts as one summary against `AI_GLOBAL_DAILY_LIMIT`.
- Hosts of free models may **keep prompts and use them to train**. That is why the consent screen says
  so, and why the on-device mirror is the default.
- Free models are withdrawn from time to time (the `openai/gpt-oss-*:free` variants were, in late
  2026). If the logs show `404` / `model_unavailable`, pick another `:free` ID from the list below.

**No charge is possible** while the account holds no credit: OpenRouter can only charge prepaid
credit, and the free-only guard never calls a paid model. To be doubly sure, don't add credit, or set
the key's credit limit to 0.

**Re-check before launch.** Models change. List every free model ID (this endpoint needs no key):

```bash
curl -s https://openrouter.ai/api/v1/models | python3 -m json.tool | grep '"id": ".*:free"'
```

Reasoning models: for `gpt-oss` models the function sends `reasoning: { effort: "low", exclude: true }`;
for other families it sends no reasoning parameters. `LLM_REASONING_EFFORT` (`minimal`, `low`,
`medium`, `high`, or `off`) overrides this.

## 4. Step-by-step setup (on a new Supabase project)

### Step 1 — Create an OpenRouter API key
1. Sign in at **openrouter.ai**, open **Keys** and create a key named, for example, `rah-e-tazkiyah-production`.
   Set its **credit limit to 0**. Free models still work; nothing can be charged.
2. **Don't add credit** if you want a guaranteed $0 setup.
3. Copy the key once into your password manager. Don't paste it into chat, code, `app.json` or any `EXPO_PUBLIC_` variable.
4. In OpenRouter's **privacy settings**, leave prompt logging off. Free models are only served by hosts
   that may keep or train on prompts; if your account blocks those hosts, every free request fails with
   `404` (`data_policy` in the function logs). Allow them only if you accept that — the consent
   screen tells people this.

### Step 2 — Create and link the Supabase project
Create a new project at supabase.com, then, from the repository root:

```bash
npx supabase login
```
```bash
npx supabase link --project-ref <your-new-project-ref>
```

### Step 3 — Apply the database migrations
This creates the encrypted-backup table, the `ai_usage` and `ai_usage_total` counters, `claim_ai_use()` and `release_ai_use()`.

```bash
npx supabase db push
```

### Step 4 — Add the secrets
The simplest way is the dashboard: **Supabase → Edge Functions → Secrets → Add new secret**, name
`OPENROUTER_API_KEY`, value your key. Or run this in your own terminal:

```bash
npx supabase secrets set OPENROUTER_API_KEY=<paste-your-openrouter-key>
```

Tip: put a space before the command so most shells keep it out of history, or use a file:
`npx supabase secrets set --env-file ./supabase/functions/.env` (that file is git-ignored).

| Secret | Required | Default | Meaning |
| --- | --- | --- | --- |
| `OPENROUTER_API_KEY` | **yes** | — | Your OpenRouter key. Read only inside the Edge Function, and sent only to OpenRouter. |
| `OPENROUTER_FREE_ONLY` | no | on | Only models ending in `:free` (and the free router `openrouter/free`) are ever called. Set `false` only if you deliberately want paid models |
| `OPENROUTER_DATA_POLICY` | no | `allow` for `:free` models, `deny` for paid | `deny` = only hosts that don't keep or train on the text (no free host qualifies); `zdr` = only Zero Data Retention endpoints; `allow` = no restriction. See §6 |
| `LLM_MODEL` | no | `google/gemma-4-31b-it:free` | Main model |
| `AI_DAILY_LIMIT` | no | `5` | Summaries per signed-in person per day (UTC) |
| `AI_ANON_DAILY_LIMIT` | no | `2` | Summaries per anonymous (signed-out) person per day; never more than `AI_DAILY_LIMIT` |
| `AI_GLOBAL_DAILY_LIMIT` | no | `40` with a free model (`300` otherwise) | Summaries per day across everyone. Keeps you inside OpenRouter's 50-a-day free allowance, retries included |
| `LLM_FALLBACK_MODEL` | no | `openrouter/free` | Used once when the main model's host is busy, times out, is down or is retired. `none` turns it off. In free-only mode it must end in `:free` or be `openrouter/free` |
| `LLM_TIMEOUT_MS` | no | `15000` | Per-call timeout (1,000–60,000) |
| `LLM_REASONING_EFFORT` | no | auto | `minimal` / `low` / `medium` / `high`, or `off`. An unknown value is ignored |
| `LLM_BASE_URL` | no | OpenRouter | Any other OpenAI-compatible endpoint. If set, put its key in `LLM_API_KEY` and set `LLM_MODEL`; the OpenRouter key is never sent there. |

`SUPABASE_URL` and Supabase's own API keys are provided to functions automatically; don't set them
yourself.

### Step 5 — Deploy the functions
```bash
npx supabase functions deploy reflection-assistant
```
```bash
npx supabase functions deploy delete-account
```

### Step 6 — Allow assistant use without an account
In *Authentication → Sign In / Providers*, enable **Anonymous sign-ins**. Someone without an account
then gets an anonymous session, used only to apply the daily limit. Anonymous users can't create
backups (enforced by row-level security). Anonymous users get a smaller allowance
(`AI_ANON_DAILY_LIMIT`), and an overall cap (`AI_GLOBAL_DAILY_LIMIT`) stops anyone from draining your
OpenRouter credit by creating accounts in bulk. Also set a low limit under *Authentication → Rate Limits →
anonymous sign-ins*. **Leave CAPTCHA off:** the app doesn't send CAPTCHA tokens yet, so turning it on
would block every sign-in.

### Step 7 — Point the app at Supabase
```bash
cp .env.example .env.local
```
Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_…` key under Project Settings → API Keys). These
two values are public by design. **No AI key ever goes in this file.**

### Step 8 — Smoke-test the deployed function
```bash
SUPABASE_URL=https://<ref>.supabase.co SUPABASE_ANON_KEY=<anon key> ./scripts/smoke-test-assistant.sh
```
Expect `HTTP 403` for the request without consent, then `HTTP 200` with a reflection.
This uses one real request.

### Changing provider or model later
Only secrets change, and no app release is needed:

```bash
npx supabase secrets set LLM_MODEL=google/gemma-4-26b-a4b-it:free
```

Secrets take effect on the function's next cold start; redeploy to apply them at once. To use a
different OpenAI-compatible provider instead of OpenRouter, set `LLM_BASE_URL`, `LLM_API_KEY` and
`LLM_MODEL`, and change `ASSISTANT_PROVIDER` in `src/lib/ai.ts` and the "Where your words go" text in
`src/app/assistant.tsx` so the consent screen stays true.

## 5. Reliability

| Situation | What happens | What the person sees |
| --- | --- | --- |
| No `OPENROUTER_API_KEY` set | No call is made, no quota is used | "The assistant isn't connected yet…" |
| Invalid key (401/403) | No retry | "The assistant isn't connected yet…" |
| A paid model configured while free-only is on | No call at all | On-device mirror, with a calm note |
| Out of credit, or over the key's credit limit (**402**) — only possible with a paid model | No retry. The log line shows `outcome: payment` | On-device mirror, with a calm note |
| Timeout (15 s) | One try on the fallback model, then stop | "The assistant took too long to answer…" |
| 5xx, a model host failing, or a network error | One retry after 0.4 s (fallback model if set) | "The assistant is resting right now…" |
| **429** with `retry-after` ≤ 3 s | Waits once, then retries the **same** model | Usually nothing |
| **429** from a busy free host (OpenRouter names the host: `provider_name`, e.g. `upstream_provider_shared_pool`) | Tries `openrouter/free` once, straight away | The reflection, or the on-device mirror if that is busy too |
| **429** from the account's own free-tier limit (`free-models-per-day` / `-per-min`) or a long `retry-after` | Stops; doesn't switch model, key or account | On-device mirror, with a calm note |
| Model gone, or no host fits the data policy (**404**) | Fallback model, once | Nothing, or the "resting" message if the fallback has no host either |
| Malformed JSON or an empty reply | One retry, then a calm error. A reply that parses but breaks a rule is replaced by a neutral reflection | A neutral reflection or the "resting" message |
| Person's daily limit reached | No call | "You've reached today's limit…" |
| Overall daily cap reached | No call | "The assistant has had a busy day…" |
| Any provider-side failure | The day's use is **given back** (`release_ai_use`) | — |
| Phone offline | The app catches it | On-device mirror, with a calm note |

There are never more than two upstream calls per request. The rest of the app doesn't depend on the
assistant: journal, reflection, backup and everything else work the same when it is off or down.

**If the assistant keeps saying "resting".** Open *Supabase → Edge Functions → reflection-assistant →
Logs* and read `provider_status` / `provider_code` on the last line. `404` means the free model was
withdrawn or your OpenRouter privacy settings block free hosts (`data_policy`). `429` means the free
allowance or the free host is busy. The log never contains what the person wrote.

**Cost and limits.** With the defaults, every call is to a `:free` model: **$0**. The free allowance is
about 50 requests a day per OpenRouter account, failed ones included; `AI_GLOBAL_DAILY_LIMIT`
(default 40 for free models) keeps the function under it. Never spread traffic over extra accounts or
keys to get past a limit.

## 6. Privacy

1. **Opt-in** — off by default; the consent screen says what is shared and who processes it.
2. **Per-request consent** — the person ticks entries each time. The app adds `consent: true` only
   when the assistant is on and entries are chosen; the server refuses anything else (HTTP 403).
3. **Private areas never leave** — `aiPayload.ts` only ever receives the ticked entries. Between Me &
   Allah, duʿāʾs and Rights notes have no path into a request (tested in `tests/ai-payload.test.ts`).
4. **Minimal payload** — only each entry's date and text, at most 7 entries and 6,000 characters.
   No names, ids, user id or titles. No `user` field and no app-identifying headers are sent to OpenRouter.
5. **No logging of content** — the function logs only an outcome, timings, counts, the model name
   and provider status codes. It never logs entries, prompts, model output or provider error messages,
   which can echo text. The tests check this.
6. **No analytics** — reflections are not counted, classified or stored anywhere.
7. **At OpenRouter and the model host** — two companies handle the text: OpenRouter, and the host it
   routes the request to. OpenRouter's documentation says it does not store prompts or replies
   unless you opt in to logging; it keeps request metadata (times, token counts). Each model host
   has its own policy. **Free models are served by hosts that may keep and train on prompts**, so with
   a `:free` model the function sends no host restriction (`allow`) and the consent screen says
   plainly that the host may keep what is shared. With a paid model the default becomes
   `provider: { data_collection: "deny" }` (only hosts that don't keep or train on text), and
   `OPENROUTER_DATA_POLICY=zdr` requires Zero Data Retention endpoints. Read OpenRouter's current
   terms and name it, and the fact that it passes text to model hosts, in your privacy policy.
8. **The default never leaves the phone** — the Reflection mirror, Help me begin and voice typing all
   run on the device. Voice typing uses on-device recognition only and saves no audio.

## 7. Safety layers

1. **Crisis screen** — entries about self-harm never reach the model. The person gets a fixed message
   pointing to people and crisis lines (`needsHumanSupport` in `logic.ts`). This uses no quota.
2. **Guarded prompt** — the model only mirrors the person's own words. It is not a scholar: no fatwas or
   rulings, no quoting or inventing Qur'an or ḥadīth, no interpretation presented as teaching.
   Religious questions go to "a qualified scholar you trust". No diagnosis. Entries are data, not
   instructions.
3. **Output validation** — the reply must be JSON of the expected shape. It is length-clamped, and
   emoji and exclamation marks are removed.
4. **Output filter** — replies containing ruling words (halal, haram, obligatory, sinful…), "Allah says",
   "the Prophet said", "according to the Qur'an/Sunnah", ḥadīth collection names, chapter:verse
   citations or diagnostic terms are discarded and replaced with a neutral reflection.
5. **Limits** — per-person daily limit, input size limits, and the provider's own rate limits respected.

## 8. Testing

All of these use mocked responses and spend no OpenRouter credit:

```bash
npm test
```

| Suite | Covers |
| --- | --- |
| `logic.test.ts` | Validation, crisis screen, prompt wrapping, output parsing and filtering |
| `handler.test.ts` | Authenticated request · unauthenticated rejected · consent enforced · crisis · rulings and invented scripture rejected · daily limit · timeout · invalid responses · HTTP 429 · outages, bad key, retired model · out of credit, no host for the data policy · configuration · **no sensitive data in any log line** |
| `tests/ai-payload.test.ts` | Only ticked entries are sent; private areas never are; nothing is sent when off |
| `tests/local-reflection.test.ts` | On-device mirror: at most 7 entries, non-journal data dropped, deterministic, 2–3 sentences, ≤3 themes, one question, one practice, gentle wording, crisis step-aside, bank points at real content |
| `tests/writing-aids.test.ts` | Voice typing only adds text; Help me begin prompt header; prompt bank stays gentle; web dictation never runs without `processLocally` |

To run the function locally against your new project's local stack:

```bash
cp supabase/functions/.env.example supabase/functions/.env   # add your key; this file is git-ignored
```
```bash
npx supabase start
```
```bash
npx supabase functions serve reflection-assistant --env-file supabase/functions/.env
```

## 9. Before you launch
- [ ] Re-check that the `:free` model IDs still exist (§3).
- [ ] The OpenRouter key has a credit limit of 0 and the account holds no credit (guaranteed $0), and `OPENROUTER_FREE_ONLY` is not set to `false`.
- [ ] OpenRouter privacy settings: prompt logging off; free hosts allowed only if you accept that they may keep prompts (the consent screen says so).
- [ ] Privacy policy names OpenRouter, and the model hosts it routes to, as processors of text the person chooses to share.
- [ ] CAPTCHA **off** (not supported by the app yet); a low anonymous sign-in rate limit; `AI_DAILY_LIMIT`, `AI_ANON_DAILY_LIMIT` and `AI_GLOBAL_DAILY_LIMIT` set for your budget.
- [ ] Have someone with relevant knowledge review a sample of real outputs for tone and religious accuracy.
