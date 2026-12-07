# Setup guide

Rah-e-Tazkiyah runs fully offline with no backend. Add Supabase when you want sign-in, the encrypted
backup, account deletion and the Reflection assistant.

## 1. Run the app

```bash
npm install
npx expo start            # press w for web, or scan the QR code with a development build
```

Face ID, notifications, Apple sign-in and secure storage need a **development build**, not Expo Go:

```bash
npx eas-cli@latest build --profile development --platform ios     # or android
```

Checks:

```bash
npm run typecheck
npm test
```

## 2. Create the Supabase project

1. Create a **new** project at supabase.com and copy **Project URL** and the **publishable key** (`sb_publishable_…`) into
   `.env.local` (`cp .env.example .env.local`).
2. Push the schema and deploy the functions:

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push
npx supabase functions deploy delete-account
npx supabase secrets set OPENROUTER_API_KEY=<your-openrouter-key> AI_DAILY_LIMIT=5   # defaults to a free :free model
npx supabase functions deploy reflection-assistant     # see docs/AI_INTEGRATION.md
```

### The hosted project

The Supabase project used for this app already has the schema applied and both functions deployed
(`reflection-assistant`, `delete-account`), so the CLI steps above are only needed for a fresh
project. What is still added by hand:

| Where | Name | Needed for |
| --- | --- | --- |
| App build environment (`.env.local`, EAS, or your web host) | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Everything online. Both are public values; without them the app runs offline only. |
| Supabase → Edge Functions → Secrets | `OPENROUTER_API_KEY` | The optional online reflection assistant. An API key from openrouter.ai — no credit needed: only free `:free` models are ever called. Without it the weekly screen uses the on-device Reflection mirror; nothing else is affected. |
| Supabase → Authentication | The provider settings in the table below | Sign-in, and therefore the encrypted backup |

The functions read Supabase's own keys from the environment Supabase provides
(`SUPABASE_PUBLISHABLE_KEYS` / `SUPABASE_SECRET_KEYS`, falling back to the legacy pair), so no
Supabase key is ever added as a secret by hand.

### Authentication providers (Dashboard → Authentication)

| Provider | What to configure |
| --- | --- |
| **Email** | Enable. In *Email templates → Magic Link* include `{{ .Token }}` so people receive the 6-digit code the app asks for. Configure custom SMTP before launch. |
| **Apple** | Enable; add your iOS bundle id (`com.rahetazkiyah.app`) under *Client IDs*. Native sign-in on iOS uses the identity token; Android/web use the OAuth flow (needs a Services ID + key). |
| **Google** | Enable; create OAuth credentials in Google Cloud and paste the client id/secret. |
| **Anonymous** | Enable (used only for the assistant when someone has no account). |
| **URL configuration** | Add `tazkiyah://auth-callback` to *Redirect URLs*. |

## 3. How data is stored

| Where | What | Protection |
| --- | --- | --- |
| Phone (AsyncStorage) | Everything the person writes or logs | AES-256-GCM; key in the iOS Keychain / Android Keystore (`src/lib/vault.ts`) |
| Supabase `backups` | One blob per account, only if backup is on | End-to-end encrypted with a key derived from the 12-word recovery phrase; row-level security; the server cannot read it |
| Supabase `ai_usage` | A per-day request count | Server role only; no content |
| OpenRouter and the model host it routes to (only if the person switches the online assistant on) | The entries the person ticks, for one summary | Sent by the Edge Function; never stored or logged by Rah-e-Tazkiyah. Free-model hosts may keep or train on the text, and the consent screen says so |
| Nowhere (voice typing) | Speech is turned into text by the phone's or browser's on-device recogniser | No audio file is written or uploaded; the mic is hidden where only cloud recognition exists |

The recovery phrase is shown once at sign-up and is viewable later in *Profile → Encrypted backup*
on a device that already has it. **If someone loses both their phone and their phrase, the backup
cannot be recovered** — that is what makes it private. Say so in onboarding copy and support docs.

On the web build there is no secure enclave, so the device key lives in `localStorage`; treat web
as a preview surface rather than the private-journal product.

## 4. Installable web app (PWA)

The web build can be installed to a phone or computer home screen and opens without a connection.

```bash
npm run export:web        # expo export -p web, then scripts/build-pwa.mjs writes dist/sw.js
```

Upload the `dist/` folder to any static host. The host must:

- serve the site over **HTTPS** (browsers only allow installing and offline support on HTTPS, or on `localhost`);
- serve it from the **root of the domain** (the manifest, icons and worker use `/…` addresses);
- send `index.html` for any address that is not a file, such as `/ibadah` (a "single-page app" rewrite);
- not cache `sw.js` for long (`Cache-Control: no-cache` is the usual setting), so updates are noticed.

| File | Role |
| --- | --- |
| `public/manifest.json` | Name, colours and icons the browser uses when installing |
| `public/index.html` | Page template: manifest link, theme colour, iOS home-screen tags |
| `public/icons/` | App icons (192, 512, maskable 512, Apple touch icon), drawn by `node scripts/make-icons.mjs` |
| `scripts/sw.template.js` + `scripts/build-pwa.mjs` | The service worker and the step that lists every exported file in it |
| `src/lib/pwa.ts` | Registers the worker (production builds only) and powers *Profile → Install Rah-e-Tazkiyah* |

How it behaves:

- **Offline** — on the first visit the worker downloads the whole app (about 4 MB) and serves it from
  then on. It only handles the app's own files. Requests to Supabase are never cached, and nothing a
  person writes is stored by the worker.
- **Updates** — a new deploy is downloaded in the background and takes over the next time the app is
  fully closed and reopened. A single reload keeps the old version.
- **Installing** — Android and desktop Chrome/Edge show their own install dialog; on iPhone and iPad it
  is Safari → Share → *Add to Home Screen*. *Profile → Install Rah-e-Tazkiyah* shows whichever applies.
- **Not available in the web app** — reminders, prayer-time notifications and the Face ID / fingerprint
  lock. Those need the iOS or Android app.
- **Storage** — as noted above, on the web the device key sits in `localStorage` beside the data, so
  the journal is only as private as the browser profile it lives in. Clearing site data erases it.

The icons in `public/icons/` are a stand-in drawn from the app's arch motif. To replace them, swap the
four PNGs (keeping names and sizes) and `assets/favicon.png`.

## 5. Release checklist

- [ ] Replace the placeholder icons in `assets/` and confirm `ios.bundleIdentifier` / `android.package` in `app.json`.
- [ ] Qur'an and ḥadīth content reviewed and signed off (see `docs/CONTENT_REVIEW.md`).
- [ ] Privacy policy and terms published; App Store privacy labels: data not collected except optional account email.
- [ ] Apple requires in-app account deletion — implemented in *Profile → Delete account and data*.
- [ ] Custom SMTP for sign-in emails; a low anonymous sign-in rate limit. Keep CAPTCHA off: the app doesn't send CAPTCHA tokens yet.
- [ ] Web app: final icons in `public/icons/`; host serves HTTPS, the single-page rewrite and an uncached `sw.js`; install and offline tested on a real iPhone and Android phone.
- [ ] `EXPO_PUBLIC_DEMO` unset in production.
- [ ] Test on a real device: lock screen, reminders at the chosen time, backup → wipe → restore.

## Voice typing (native builds)

Voice typing uses `expo-speech-recognition`, which has native code, so it is **not in Expo Go** (the
mic simply doesn't appear there). To try it on a phone, make a development build:

```bash
npx expo prebuild --clean
```
```bash
npx expo run:ios
```
```bash
npx expo run:android
```

or in the cloud:

```bash
npx eas-cli@latest build --profile development --platform all
```

The permission texts are set in `app.json` (`expo-speech-recognition` plugin). Recognition always
runs with `requiresOnDeviceRecognition: true`: on Android the phone may first need the offline
speech pack for its language (Settings → Google → Voice / On-device speech recognition); the app
offers the download dialog when that is missing. On the web it works only in browsers with on-device
Web Speech (`processLocally`, e.g. recent Chrome and Edge) and is hidden elsewhere.

