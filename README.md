# Rah-e-Tazkiyah

A private Islamic self-reflection companion: a few quiet minutes each evening to look honestly at
the day, with worship, character and learning kept alongside. Built from the Muhasaba prototype
and design system with Expo (iOS, Android and web from one codebase).

**Rah-e-Tazkiyah** — *The path of purifying the soul · Growth of character.* “Become better, from within.”
The name means “the path of tazkiyah”: *rah* is the Urdu word for a path, and *tazkiyah* (تزكية) is the
Arabic word for purifying and growing the soul. Its daily
practice is **Muhasaba (مُحاسَبة)**: taking account of yourself each evening, honestly and gently,
so you can begin again tomorrow. The app explains both words on its welcome screens, and gives a
short plain-English meaning in brackets wherever an Arabic or Urdu term is introduced.

**Mirror, never judge. Mercy over metrics. Private by default. Sources you can trust.**
No scores, no streaks, no feeds, no ads, no analytics.

## Quick start

```bash
npm install
npx expo start
```

Press `w` for the web preview, or open a development build on a phone (see `docs/SETUP.md`).
The app works completely offline with no backend. In development, *Profile → Load sample data*
fills it with three weeks of example entries.

```bash
npm run typecheck                                              # TypeScript
npm test                                                       # assistant safety, privacy and reliability (mocked); dhikr counting
npm run export:web                                             # installable, offline-capable web app (PWA) in dist/
```

## What is in the app

| Area | Screens |
| --- | --- |
| Onboarding | Welcome, how it works, focus areas, reminder, privacy, optional account + recovery phrase |
| Home | Greeting and Hijri date, today's intention, next prayer, evening reflection, reminder, seasons |
| ʿIbādah | Ṣalāh (five prayers, sunnah, qaḍāʾ), Qur'an (log, goal, saved verses), Dhikr (daily adhkār with counters, long-term dhikr goals), Duʿāʾ (private list), fasting / charity / night prayer, seasons |
| Reflect | Guided daily muḥāsabah, Between Me & Allah, journal with search and filters, weekly review |
| Grow | Akhlāq (14 qualities), journeys, ʿilm library, rights of others, quiet deeds |
| My Journey | A private timeline of what was written — no charts, no grades |
| Profile | Reminders, lock, appearance, prayer-time method, backup, export, assistant, delete everything |

## How it is put together

```
src/app/            Screens (Expo Router file-based routes)
src/features/       Screen sections, grouped by tab
src/components/     Design-system components (ui.tsx), icons, tab bar, lock screen
src/theme/          Colour, type and spacing tokens (light + dark)
src/content/        The reviewed content library and sample data
src/store/          One encrypted, persisted Zustand store
src/lib/            Crypto, vault, backup, auth, prayer times, notifications, export, assistant client
supabase/           Database migration and two Edge Functions
public/             Web app manifest, page template and icons (PWA)
scripts/            Smoke test for the deployed assistant; service-worker build step
tests/              App-side privacy tests, Reflection mirror, writing aids, dhikr counting
docs/               Setup, AI integration, content review
```

- **Storage** — everything is encrypted on the device with AES-256-GCM; the key lives in the
  Keychain / Keystore. Nothing leaves the phone unless backup or the assistant is switched on.
- **Backup (optional)** — sign in with Apple, Google or email; the whole journal is encrypted with
  a key derived from a 12-word recovery phrase and stored as one opaque blob in Supabase.
- **Prayer times** — calculated on the device with `adhan`; location never leaves the phone.
- **Reminders** — local notifications only; there is no push server.
- **Web app (PWA)** — the web build installs to the home screen and opens offline; see `docs/SETUP.md`.
- **Reflection mirror** — the weekly summary is written on the device: free, offline, no key.
- **Help me begin & voice typing** — gentle starting questions, and on-device speech-to-text (no audio
  saved or sent; hidden where only cloud recognition exists). Voice typing needs a development build.
- **Online reflection assistant (optional)** — a free open-weight model reached through OpenRouter, and only
  from a Supabase Edge Function that holds the key. Off by default; the person picks each entry it reads.
  See **[docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md)**.

## Documentation

- [docs/APP_CONTEXT.md](docs/APP_CONTEXT.md) — one briefing on what the app is, what is built and where it stands
- [docs/SETUP.md](docs/SETUP.md) — running the app, Supabase, sign-in providers, release checklist
- [docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md) — every step to stand up the assistant, and its safety design
- [docs/CONTENT_REVIEW.md](docs/CONTENT_REVIEW.md) — what needs scholarly sign-off before launch
