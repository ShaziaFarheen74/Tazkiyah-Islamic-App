# Setup guide

Tazkiyah runs fully offline with no backend. Add Supabase when you want sign-in, the encrypted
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
npx supabase secrets set GROQ_API_KEY=<your-groq-key> LLM_MODEL=openai/gpt-oss-120b AI_DAILY_LIMIT=5
npx supabase functions deploy reflection-assistant     # see docs/AI_INTEGRATION.md
```

### Authentication providers (Dashboard → Authentication)

| Provider | What to configure |
| --- | --- |
| **Email** | Enable. In *Email templates → Magic Link* include `{{ .Token }}` so people receive the 6-digit code the app asks for. Configure custom SMTP before launch. |
| **Apple** | Enable; add your iOS bundle id (`com.uniqbotz.tazkiyah`) under *Client IDs*. Native sign-in on iOS uses the identity token; Android/web use the OAuth flow (needs a Services ID + key). |
| **Google** | Enable; create OAuth credentials in Google Cloud and paste the client id/secret. |
| **Anonymous** | Enable (used only for the assistant when someone has no account). |
| **URL configuration** | Add `tazkiyah://auth-callback` to *Redirect URLs*. |

## 3. How data is stored

| Where | What | Protection |
| --- | --- | --- |
| Phone (AsyncStorage) | Everything the person writes or logs | AES-256-GCM; key in the iOS Keychain / Android Keystore (`src/lib/vault.ts`) |
| Supabase `backups` | One blob per account, only if backup is on | End-to-end encrypted with a key derived from the 12-word recovery phrase; row-level security; the server cannot read it |
| Supabase `ai_usage` | A per-day request count | Server role only; no content |
| Groq (only if the assistant is used) | The entries the person ticks, for one summary | Sent by the Edge Function; never stored or logged by Tazkiyah; enable Zero Data Retention at Groq |

The recovery phrase is shown once at sign-up and is viewable later in *Profile → Encrypted backup*
on a device that already has it. **If someone loses both their phone and their phrase, the backup
cannot be recovered** — that is what makes it private. Say so in onboarding copy and support docs.

On the web build there is no secure enclave, so the device key lives in `localStorage`; treat web
as a preview surface rather than the private-journal product.

## 4. Release checklist

- [ ] Replace the placeholder icons in `assets/` and confirm `ios.bundleIdentifier` / `android.package` in `app.json`.
- [ ] Qur'an and ḥadīth content reviewed and signed off (see `docs/CONTENT_REVIEW.md`).
- [ ] Privacy policy and terms published; App Store privacy labels: data not collected except optional account email.
- [ ] Apple requires in-app account deletion — implemented in *Profile → Delete account and data*.
- [ ] Custom SMTP for sign-in emails; a low anonymous sign-in rate limit. Keep CAPTCHA off: the app doesn't send CAPTCHA tokens yet.
- [ ] `EXPO_PUBLIC_DEMO` unset in production.
- [ ] Test on a real device: lock screen, reminders at the chosen time, backup → wipe → restore.
