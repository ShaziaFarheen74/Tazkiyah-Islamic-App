# Usage counts and the admin dashboard

The app's maker can see who uses Rah-e-Tazkiyah, from where, when, and which parts, at **/admin**.
Nothing anyone writes is ever sent, so it cannot appear there.

## What is sent

Only while Profile → **Help improve the app** is on (it is on by default, and explained on onboarding step 4):

| Field | Example | Where it comes from |
|---|---|---|
| Install id | random UUID | made on the phone the first time |
| Name | Ayesha | the name chosen at onboarding |
| Platform, app version | web, 1.0.0 | the app |
| Device | iPhone, Android phone, Windows, iPhone app | the server, from the user agent |
| Country, region, city | IN, Tamil Nadu, Chennai | the server, from Vercel's location headers (approximate). The IP address is not stored. |
| Events | `screen /reflect`, `reflection_completed` | the app, with the time |

Screen paths have ids removed (`/entry/:id`). Actions: `onboarding_completed`, `reflection_completed`,
`note_saved`, `weekly_saved`, `quran_logged`, `salah_logged`, `dhikr_counted`, `adhkar_counted`,
`voice_typing_used`, `help_me_begin_opened`, `assistant_used`, `journal_exported`. The same action within a
minute counts once.

## How it flows

1. `src/lib/usage.ts` queues events and sends them every 15 seconds, and when the app is backgrounded or the
   tab is hidden, to `/api/track`. The phone apps post to `EXPO_PUBLIC_SITE_URL` (default
   `https://rah-e-tazkiyah.vercel.app`).
2. `api/track.ts` (a Vercel Function) checks the batch, adds device and location, and calls
   `public.ingest_usage` in Supabase with `USAGE_INGEST_KEY`.
3. `ingest_usage` checks the key, limits each install to 500 events per 10 minutes, and writes to
   `private.app_installs` and `private.usage_events`. The `private` schema is not exposed by the API.
4. `/admin` signs in with a phone number and password. `public.admin_overview` and `public.admin_person`
   return data only when the signed-in account is in `private.admins`.

## Setup

- Vercel environment variables: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `USAGE_INGEST_KEY` (sensitive; equals `select value from private.settings where key = 'ingest_key'`).
- Migration: `supabase/migrations/20261207100000_usage_analytics.sql`.
- Admin accounts. Supabase phone sign-in needs an SMS provider, so the dashboard maps a number to a private
  address that never receives mail: `p<last 10 digits>@admin.rah-e-tazkiyah.app` (`adminEmail` in
  `src/lib/auth.ts`). Create one in the Supabase SQL editor, replacing the number and password:

  ```sql
  -- creates the sign-in (password stored as a bcrypt hash) and adds it to the admin list
  do $$ declare uid uuid := gen_random_uuid(); em text := 'p0000000000@admin.rah-e-tazkiyah.app'; begin
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em,
      extensions.crypt('choose-a-password', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true), 'email', now(), now());
    insert into private.admins (email) values (em);
  end $$;
  ```

  Once signed in, **Change password** on the dashboard sets a new one.
- To rotate the ingest key, update `private.settings` and the Vercel variable together, then redeploy.

## Notes

- "Active today" uses the UTC day.
- Turning sharing off stops sending at once; what was already sent stays until deleted. To delete one
  person: `delete from private.app_installs where install_id = '…';` (their events go with it).
