# Reflection assistant — how the AI is integrated, step by step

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

It is **off by default**. The person turns it on in *Profile → Reflection assistant*. Then, in the
*Weekly reflection*, they tick the entries to share and press **Summarise selected**.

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
            directly                                    │ openai/gpt-oss-120b → fallback     │
                                                        │ openai/gpt-oss-20b                 │
                                                        └──────────────┬────────────────────┘
                                                                       ▼
                                                        a model host that fits the data policy
```

| File | Role |
| --- | --- |
| `src/lib/aiPayload.ts` | Builds the only request the app sends: ticked entries only, `consent: true`, size-bounded |
| `src/lib/ai.ts` | Calls the Edge Function; turns every failure into a calm message |
| `src/app/assistant.tsx` | The consent screen (on/off, what is shared, who processes it) |
| `src/features/assistant/AssistantCard.tsx` | Entry picker and result card in the weekly reflection |
| `supabase/functions/reflection-assistant/index.ts` | Wires secrets, Supabase auth and the usage counter into the handler |
| `.../handler.ts` | The request pipeline above |
| `.../provider.ts` | OpenRouter client: timeout, one safe retry, fallback model, data policy, 429 and 402 handling |
| `.../logic.ts` | Validation, crisis screen, system prompt, output filter |
| `supabase/migrations/*.sql` | `ai_usage` and `ai_usage_total` tables, `claim_ai_use()` and `release_ai_use()` |

## 3. Model choice

Checked against openrouter.ai on **7 December 2026**:

| Setting | Model | Why |
| --- | --- | --- |
| **Default** (`LLM_MODEL`) | `openai/gpt-oss-120b` | Open-weight, 131,072-token context, and it follows long instruction lists (our safety rules) well. Listed at roughly $0.03 per million input tokens and $0.17 per million output tokens, so one summary costs a small fraction of a cent. |
| **Fallback** (`LLM_FALLBACK_MODEL`) | `openai/gpt-oss-20b` | The smaller model of the same family. Used only if the main model times out, is down, or has no host available. |

Any other model on OpenRouter can be used by changing `LLM_MODEL`; the ID is the one shown on the
model's page (for example `vendor/model-name`).

**About `:free` variants.** OpenRouter lists a free `openai/gpt-oss-120b:free`. Free variants have
low daily request limits, and they are often served by hosts that may keep or train on prompts. With
this function's default data policy (§6) such a host is excluded, so a free variant can fail with a
404. For a private journal the paid model is the better choice; it costs very little.

**Re-check before launch.** Models and prices change. Look at the model's page on openrouter.ai, or
list every model ID (this endpoint needs no key):

```bash
curl -s https://openrouter.ai/api/v1/models | python3 -m json.tool | grep '"id"'
```

The GPT-OSS models are reasoning models. The function sends `reasoning: { effort: "low", exclude: true }`,
so their hidden reasoning stays short and never enters the response. For other model families it
sends no reasoning parameters. Set `LLM_REASONING_EFFORT` (`minimal`, `low`, `medium`, `high`) to
override this for any model, or `off` to send none.

## 4. Step-by-step setup (on a new Supabase project)

### Step 1 — Create an OpenRouter API key
1. Sign in at **openrouter.ai**, open **Keys** and create a key named, for example, `rah-e-tazkiyah-production`.
   Give the key a **credit limit** so a mistake can never spend more than you chose.
2. Add a small amount of credit to the account (**Credits**). Without credit, paid models answer
   HTTP 402 and the assistant says it isn't connected.
3. Copy the key once into your password manager. Don't paste it into chat, code, `app.json` or any `EXPO_PUBLIC_` variable.
4. Recommended: in OpenRouter's **privacy settings**, leave prompt logging off and don't allow hosts
   that train on your data (see §6). The function also asks for this on every request.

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
| `OPENROUTER_DATA_POLICY` | no | `deny` | Which model hosts may handle the text: `deny` = only hosts that don't keep or train on it; `zdr` = only Zero Data Retention endpoints (strictest; fails if the model has none); `allow` = no restriction. See §6 |
| `LLM_MODEL` | no | `openai/gpt-oss-120b` | Main model |
| `AI_DAILY_LIMIT` | no | `5` | Summaries per signed-in person per day (UTC) |
| `AI_ANON_DAILY_LIMIT` | no | `2` | Summaries per anonymous (signed-out) person per day; never more than `AI_DAILY_LIMIT` |
| `AI_GLOBAL_DAILY_LIMIT` | no | `300` | Summaries per day across everyone. Protects your OpenRouter credit if someone creates many anonymous accounts |
| `LLM_FALLBACK_MODEL` | no | `openai/gpt-oss-20b` | Used once when the main model times out, is down or is retired. `none` turns it off |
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
npx supabase secrets set LLM_MODEL=openai/gpt-oss-20b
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
| Out of credit, or over the key's credit limit (**402**) | No retry. The log line shows `outcome: payment` and `openrouter_credits` or `openrouter_key_limit` | "The assistant isn't connected yet…" |
| 402 because credit is only held by requests still running | One retry after 0.4 s | Usually nothing |
| Timeout (15 s) | One try on the fallback model, then stop | "The assistant took too long to answer…" |
| 5xx, a model host failing, or a network error | One retry after 0.4 s (fallback model if set) | "The assistant is resting right now…" |
| **429** with `retry-after` ≤ 3 s | Waits once, then retries the **same** model | Usually nothing |
| **429** otherwise | Stops; doesn't switch model, key or account | "The assistant is busy right now…" (HTTP 503 + `Retry-After`) |
| Model gone, or no host fits the data policy (**404**) | Fallback model, once | Nothing, or the "resting" message if the fallback has no host either |
| Malformed JSON or an empty reply | One retry, then a calm error. A reply that parses but breaks a rule is replaced by a neutral reflection | A neutral reflection or the "resting" message |
| Person's daily limit reached | No call | "You've reached today's limit…" |
| Overall daily cap reached | No call | "The assistant has had a busy day…" |
| Any provider-side failure | The day's use is **given back** (`release_ai_use`) | — |
| Phone offline | The app catches it | "The assistant can't be reached right now…" |

There are never more than two upstream calls per request. The rest of the app doesn't depend on the
assistant: journal, reflection, backup and everything else work the same when it is off or down.

**If the assistant keeps saying "resting".** Open *Supabase → Edge Functions → reflection-assistant →
Logs* and read `provider_status` on the last line. `404` means no model host fits the data policy
for that model: pick another model, or loosen `OPENROUTER_DATA_POLICY`. `402` means credit. `429`
means a rate limit. The log never contains what the person wrote.

**Cost and limits.** OpenRouter is pay-as-you-go. Each summary uses about 1,500–3,000 tokens, which
on the default model is a small fraction of a cent. `AI_GLOBAL_DAILY_LIMIT` (default 300) is the
most the function will ever send in a day, so it also caps the daily spend. Put a credit limit on
the key as a second guard. Never spread traffic over extra accounts or keys to get past a limit.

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
   has its own policy, so every request carries `provider: { data_collection: "deny" }`, which tells
   OpenRouter to use only hosts that do not keep or train on the text. Set
   `OPENROUTER_DATA_POLICY=zdr` to require Zero Data Retention endpoints as well (the request fails
   if the model has none), or `allow` to remove the restriction (then update the consent text; not
   recommended). Read OpenRouter's current terms and name it, and the fact that it passes text to
   model hosts, in your privacy policy.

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
- [ ] Re-check the model IDs and prices (§3).
- [ ] The OpenRouter key has a credit limit, and the account has credit.
- [ ] OpenRouter privacy settings: prompt logging off, training hosts not allowed. `OPENROUTER_DATA_POLICY` left at `deny` (or `zdr`).
- [ ] Privacy policy names OpenRouter, and the model hosts it routes to, as processors of text the person chooses to share.
- [ ] CAPTCHA **off** (not supported by the app yet); a low anonymous sign-in rate limit; `AI_DAILY_LIMIT`, `AI_ANON_DAILY_LIMIT` and `AI_GLOBAL_DAILY_LIMIT` set for your budget.
- [ ] Have someone with relevant knowledge review a sample of real outputs for tone and religious accuracy.
