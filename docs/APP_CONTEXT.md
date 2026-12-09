# Rah-e-Tazkiyah — full app context

A single briefing on what the app is, what is built, how it is put together and where it stands.
Written on 7 December 2026 from the code on branch `claude/eloquent-volta-o83inq`. Sections 9 and 10
describe the state on that date and will go out of date; the rest describes the code.

## 1. What the app is

Rah-e-Tazkiyah is a private Islamic self-reflection companion. Its core habit is *muḥāsabah*: a few quiet
minutes each evening to look honestly at the day and set one intention for tomorrow. Worship,
character and learning are kept alongside so the reflection has something to draw on.

- **Rah-e-Tazkiyah** means "the path of tazkiyah": *rah* is Urdu for a path, *tazkiyah* (تزكية) is
  Arabic for purifying and growing the soul. Tagline: "Become better, from within."
- **Plain meanings in brackets.** Arabic and Urdu terms carry a short meaning where a screen first
  introduces them, for example "Salah (namaz)", "adhkār (remembrance of Allah)", "Akhlāq (good
  character)". Tab pills and small badges stay unbracketed.
- **Muḥāsabah (مُحاسَبة)** means taking account of yourself. It is the name of the daily practice.
- The welcome screen shows the name, the subtitle "The path of purifying the soul · Growth of character"
  and the tagline, with no separate meaning card. The next screen explains Muḥāsabah.

### Design principles

These decide what gets built and what does not.

1. **Mirror, never judge.** The app shows a person their own words and records. It does not grade.
2. **Mercy over metrics.** No scores, streaks, leaderboards, pace figures, deadlines or "missed" warnings.
3. **Private by default.** Everything is on the device, including the weekly Reflection mirror and voice typing. Nothing they write leaves unless they use the online assistant. Usage counts (name, city, screens opened) are shared only while "Help improve the app" is on; see docs/ANALYTICS.md.
4. **Sources you can trust.** Every Qur'an and ḥadīth reference shows its full citation and needs scholarly review before release.

There are also no feeds, no ads, no analytics and no public profiles.

### Audience and language

English only today. Arabic, Urdu, Malay, Indonesian, Turkish and French are listed in settings as
"coming soon". There is no right-to-left layout support yet.

## 2. Platforms and stack

| Item | Detail |
| --- | --- |
| Platforms | iOS, Android and web (installable PWA) from one codebase |
| Framework | Expo SDK 58, React Native 0.88, React 19, TypeScript 6 |
| Navigation | Expo Router (file-based routes in `src/app/`) |
| State | One Zustand store, persisted and encrypted |
| Backend | Supabase (optional): auth, one backup table, two Edge Functions |
| AI | On-device Reflection mirror by default (no AI, no network). Optional: a free open-weight model through OpenRouter, only from an Edge Function |
| Prayer times | `adhan` library, calculated on the device |
| App identifiers | Display name `Rah-e-Tazkiyah`. iOS bundle and Android package `com.rahetazkiyah.app`. Unchanged from before the rename: URL scheme `tazkiyah://`, Expo slug `tazkiyah`, storage keys `muhasaba.*` |

About 8,800 lines of TypeScript in `src/`.

## 3. Screens and features

Five tabs (Home, ʿIbādah, Reflect, Grow, My Journey) plus onboarding, Profile and detail screens.

### Onboarding

Welcome (name, subtitle and tagline), what Muḥāsabah means and how it works, choosing focus areas (12 options such as
Patience, Honesty, Controlling speech, Salah), setting the evening reminder, a privacy explanation,
and "Make it yours": a name and a 4 or 6-digit PIN (hashed on the device). There is no account, email or password.

### Home

Greeting with the Hijri date, today's intention, the next prayer, a prompt to begin the evening
reflection, a daily reminder (5 sourced quotes in rotation), journeys and upcoming seasons.

### ʿIbādah (worship)

- **Ṣalāh:** the five prayers, each logged as Prayed, Made up later or Excused. Four sunnah prayers
  (2 before Fajr, sunnah of Dhuhr, Ḍuḥā, Witr), a list of missed prayers to make up (qaḍāʾ), a
  private note and a seven-day view. Prayer times use the person's location and chosen method.
- **Qur'an:** a daily reading log with a goal in pages, āyāt or minutes, current position,
  memorisation progress for one sūrah, and saved verses with "what I learned" and "how I'll apply it".
- **Dhikr:** two separate modes.
  - *Morning and evening adhkār:* 5 built-in adhkār with sources, kept per local day. Those with a
    repetition count (3 or 100 times) have an inline tap counter. A seven-day view shows rhythm.
  - *My dhikr goals:* long-term counts that never reset on their own (for example 70,000 over
    months). A counter screen has a large tap pad, quick-add buttons (+33, +100, +500, +1,000), a
    number field for batches counted on beads, and one undo. Reaching a target offers "Mark complete"
    (optionally noted in My Journey) or "Start another cycle".
- **Duʿāʾ:** the person's own private list by category, plus 5 sourced duʿāʾs with Arabic text that
  can be saved.
- **More:** Tahajjud, voluntary fast, charity, sunnah practices, another good deed, with a daily note.
- **Seasons:** Friday reflections, Ramadan, the last ten nights, the first ten days of Dhul Ḥijjah,
  Hajj and ʿUmrah preparation, Islamic New Year. Future dates are labelled "expected around".

### Reflect

- **Daily muḥāsabah:** a guided session of up to 14 questions across three dimensions (my
  relationship with Allah, with myself, with others). Each has quick-answer chips and a private
  text box. It ends with tomorrow's intention. A draft is saved if the person leaves midway.
- **Between Me & Allah:** six private pages (what is on my heart, gratitude, struggles, people to
  make duʿāʾ for, hopes and intentions, private notes). Never sent anywhere.
- **Journal:** every entry and free note, with search and filters.
- **Weekly reflection:** what I noticed, what went well, focus areas and one intention for next
  week. The **Reflection mirror** lives here: tick up to 7 entries and get, on the device, a short
  overview, up to three themes, one gentle question and one small practice from the app's own
  content. The optional online assistant is a second button, only when switched on.
- **Writing aids:** “Help me begin” (pick an inner state → one gentle question to start from) on
  empty reflection fields, and on-device voice typing in evening check-ins, notes and the weekly
  reflection. Neither appears in Between Me & Allah, duʿāʾs or Rights.

### Grow

- **Akhlāq:** 14 character qualities (Sabr, Ṣidq, Amānah, Raḥmah, Shukr, Ḥayāʾ, Adab, ʿAfw, Ḥilm,
  Ḥifẓ al-Lisān, Tawāḍuʿ, Ṣilat al-Raḥim, Wafāʾ, Avoiding Ghībah), each with sources, an everyday
  example, private notes and a weekly note.
- **Journeys:** 8 multi-day programmes (for example Develop patience, Control anger, Stop
  backbiting) with an objective, daily actions, a challenge and reflection questions.
- **ʿIlm:** 13 short lessons in 11 categories, each with a source and a reflection prompt. Each
  shows "Review pending" until a scholar signs it off.
- **Rights of others:** 8 relationship categories with private notes, 6 prompts, and a list of
  amends to make (apologise, return something, fulfil a promise, check on someone, help someone).
- **Quiet deeds:** 9 small good deeds to tick, and a private log.

### My Journey

A private timeline built from what the person recorded: reflections, intentions, Qur'an reading,
adhkār, duʿāʾs, journeys begun, weekly reflections, completed dhikr goals and two milestones (first
muḥāsabah, one month of reflecting). It also shows "then and now" in the person's own words. There
are no charts or grades.

### Profile

Name, focus areas, reminders (evening, weekly, prayer, adhkār), prayer-time method (11 methods) and
madhab, change PIN, Face ID / fingerprint, hide notification text, usage sharing, the assistant, theme, language, export
to PDF or text, install as a web app, load sample data (development only) and delete everything.

## 4. Privacy and storage

| Where | What | Protection |
| --- | --- | --- |
| Device | Everything the person writes or logs | AES-256-GCM. The key is in the iOS Keychain or Android Keystore. |
| Web browser | The same data | Encrypted, but the key sits in `localStorage` beside it, so it is only as private as the browser profile |
| Supabase `backups` | One blob per account, only if backup is on | Encrypted on the device with a key derived from the 12-word recovery phrase. The server cannot read it. |
| Supabase `ai_usage` | A per-day request count | No content |
| OpenRouter and the model host it routes to | Only the entries a person ticks, for one summary | Sent by the Edge Function, not stored by the app |

- Location is used only on the device for prayer times.
- Reminders are local notifications. There is no push server.
- Losing both the phone and the recovery phrase means the backup cannot be recovered.

## 5. Reflection mirror and the online assistant

- **Default: the on-device Reflection mirror** (`src/services/localReflectionSummary.ts`). Free,
  offline, deterministic, no account or key. It reads only the ticked check-ins and notes (at most 7)
  and steps aside with a support message if anything written sounds like a crisis.
- **Optional online assistant, off by default** (a stored setting counts as on only if exactly
  `true`). The person turns it on in Profile, then in the weekly reflection presses "Ask the online
  assistant instead". At most 7 entries and 6,000 characters are sent. If it can't be reached, the
  on-device mirror is shown instead with a calm note.
- It returns a 2–3 sentence summary, one gentle question, up to three themes and one small practice.
- It never reads Between Me & Allah, duʿāʾs or Rights notes. No code path sends them.
- It is instructed not to give rulings, quote or cite Qur'an or ḥadīth, or diagnose anything, and
  it points religious questions to a qualified scholar.
- The Edge Function pipeline: verify login, require consent, validate and size-limit, screen for
  crisis language before any model call, apply usage limits, send a guarded prompt, filter the output.
- Model: `google/gemma-4-31b-it:free` through OpenRouter, falling back once to `openrouter/free` (OpenRouter's free models router) when the main host is busy, times out or is withdrawn. Free models only (`OPENROUTER_FREE_ONLY`), so it costs nothing; free hosts may keep prompts, and the consent screen says so.
- The only secret to add is `OPENROUTER_API_KEY` (Supabase → Edge Functions → Secrets).
- Default limits: 5 summaries a day when signed in, 2 when anonymous, 40 a day across everyone (inside OpenRouter's 50-a-day free allowance).

## 6. Backend (Supabase)

- **Auth:** anonymous sign-in (for the assistant), and email code for the /admin dashboard only.
- **Usage counts:** `private.app_installs`, `private.usage_events`, written through `/api/track` on Vercel. See docs/ANALYTICS.md.
- **Tables:** `backups` (row-level security, owner only), `ai_usage`, `ai_usage_total`.
- **Functions:** `claim_ai_use()` and `release_ai_use()` in Postgres.
- **Edge Functions:** `reflection-assistant` and `delete-account`.
- **Migrations in the repo:** init, ai_usage_release, hardening, drop_legacy_usage_functions.

The app runs fully offline with no backend. Without the two Supabase environment values, sign-in,
backup and the assistant are hidden.

## 7. Web app (PWA)

- `npm run export:web` builds `dist/` and writes a service worker that caches the app (about 4 MB).
- After one visit the app opens with no connection. Only the app's own files are cached, never
  Supabase requests or anything a person writes.
- Updates download in the background and take over when the app is fully closed and reopened.
- Profile has an "Install Rah-e-Tazkiyah" row on the web.
- Not available on the web: reminders, prayer notifications and the biometric lock.
- Hosting needs HTTPS, the domain root, a single-page rewrite to `index.html`, and an uncached `sw.js`.

## 8. Code layout and commands

```
src/app/            Screens (Expo Router routes)
src/features/       Screen sections, grouped by tab
src/components/     Design-system components, icons, tab bar, lock screen
src/theme/          Colour, type and spacing tokens (light and dark)
src/content/        The reviewed content library and sample data
src/store/          The encrypted Zustand store, its types and the dhikr counting rules
src/lib/            Crypto, vault, backup, auth, prayer times, notifications, export, haptics, PWA, assistant client, on-device voice typing (speech/)
src/services/       The on-device Reflection mirror
public/             Web manifest, page template and icons
supabase/           Migrations and Edge Functions
scripts/            Assistant smoke test, service-worker build step
tests/              Assistant privacy, Reflection mirror, writing aids and dhikr counting tests
docs/               Setup, AI integration, content review, this file
```

```bash
npx expo start          # run the app (press w for web)
npm run typecheck       # TypeScript
npm test                # assistant safety and privacy, Reflection mirror, writing aids, dhikr counting
npm run export:web      # production web app (PWA) in dist/
```

Design language: forest green, warm paper and a little gold; Newsreader for writing, Plus Jakarta
Sans for interface text, Amiri for Arabic. The mihrab arch is the only Islamic motif.

## 9. Current state (7 December 2026)

**Branches.** `backend-review-ready` is the default branch. `claude/eloquent-volta-o83inq` adds two
commits that are not merged: long-term dhikr goals with adhkār counters, and the PWA.

**Verified.** Typecheck and all tests pass. The web build was exercised in a headless browser:
onboarding, Home, the full Dhikr flow, light and dark themes, upgrade from older saved data,
installability, offline use and updates.

**Not verified.**
- Nothing has been run on a real iPhone or Android phone, and no EAS project is linked in `app.json`.
- Sign-in, backup and the assistant have not been exercised, because the checkout has no Supabase keys.
- Lint is not set up in the project.

**Backend in step with the code (since 9 December 2026).** The `vault-backup` function and the
`vault_backups` / `vault_rate` tables, first made directly on the server, are now in the repo
(`supabase/functions/vault-backup/`, `supabase/migrations/20261206130103_vault_backups.sql`, copied
verbatim from the server). The app does not call them yet. Every migration in the repo has been applied
to the deployed project. Applied versions carry the time they were applied, so they differ from the file
names; the names match one to one.

**Open before a public release.**
- Scholarly sign-off of the Qur'an and ḥadīth content.
- Final icons. The native icons are still Expo's placeholder; the PWA uses a stand-in arch icon.
- Privacy policy and terms.
- Custom SMTP for sign-in emails.
- Real-device testing: lock screen, reminders, haptics, backup then wipe then restore.
- A host for the web app.

**Feature gaps.** No Arabic text for the built-in adhkār, English only, no Qibla direction.

## 10. Open decisions

- **App identifiers after the rename.** The display name is now Rah-e-Tazkiyah ("Tazkiyah" and
  "Muhasabah" alone were both taken on the App Store and Google Play). The bundle ID and Android
  package are `com.rahetazkiyah.app`. The URL scheme, Expo slug and storage keys still use the old
  words, on purpose: changing the
  scheme breaks the Supabase redirect URL until the dashboard is updated, and changing the storage
  keys would orphan saved data. Decide on the bundle ID before the first store submission, because
  it cannot be changed afterwards. Store availability of "Rah-e-Tazkiyah" has not been checked.
- **PWA or store apps first.** If the PWA is the main way people use the app, the weaker web
  storage privacy should be improved first.
- **Where to host the web app.**
- **What to do with the `vault-backup` work** (now in the repo): switch the app's backup to it, or keep the
  older `backups` table.
- **What "ready" means next:** testing on your own phone, a small beta, or a store release.
