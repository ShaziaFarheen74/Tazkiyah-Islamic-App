-- Tazkiyah backend schema.
-- The server never sees readable reflections: it stores one opaque, end-to-end encrypted blob per
-- account plus a small usage counter for the opt-in Reflection assistant.

-- ---------------------------------------------------------------------------------------------
-- 1. Encrypted backups (one row per account)
-- ---------------------------------------------------------------------------------------------
create table if not exists public.backups (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  ciphertext     text not null,                -- "v1.<nonce>.<AES-256-GCM ciphertext>" — key never leaves the device
  key_check      text not null,                -- non-secret fingerprint so the app can say "wrong recovery phrase"
  schema_version integer not null default 1,
  updated_at     timestamptz not null default now(),
  constraint backups_ciphertext_size check (octet_length(ciphertext) < 8 * 1024 * 1024),
  constraint backups_key_check_len check (char_length(key_check) between 8 and 64)
);

alter table public.backups enable row level security;
alter table public.backups force row level security;

-- Only the signed-in owner can touch their row; anonymous (assistant-only) sessions cannot keep backups.
create policy "backups: owner can read" on public.backups
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "backups: owner can insert" on public.backups
  for insert to authenticated
  with check ((select auth.uid()) = user_id and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);

create policy "backups: owner can update" on public.backups
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);

create policy "backups: owner can delete" on public.backups
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.backups from anon;

-- ---------------------------------------------------------------------------------------------
-- 2. Reflection assistant usage (rate limiting only — no content is ever stored)
-- ---------------------------------------------------------------------------------------------
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null default (now() at time zone 'utc')::date,
  count   integer not null default 0,
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;
alter table public.ai_usage force row level security;
-- No policies on purpose: only the service role (Edge Function) can read or write.
revoke all on public.ai_usage from anon, authenticated;

-- Atomically counts one request. Returns false when the daily limit is already reached.
create or replace function public.bump_ai_usage(p_user uuid, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.ai_usage as u (user_id, day, count)
  values (p_user, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = u.count + 1 where u.count < p_limit
  returning u.count into v_count;
  return v_count is not null;
end;
$$;

revoke all on function public.bump_ai_usage(uuid, integer) from public, anon, authenticated;
grant execute on function public.bump_ai_usage(uuid, integer) to service_role;
