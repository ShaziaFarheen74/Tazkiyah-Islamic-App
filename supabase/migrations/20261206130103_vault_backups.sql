-- Phrase-addressed, end-to-end encrypted backups (additive; nothing existing is changed or dropped).
--
-- The app derives three independent values from the 12-word recovery phrase (HKDF-SHA256, separate labels):
--   K_backup   encrypts the backup on the device          → never sent anywhere
--   lookup_id  hex(32 bytes), finds the backup             → stored here
--   auth_token 32 bytes, proves the right to use it        → only sha256(auth_token) is stored here
-- The server never sees the phrase, K_backup or any plaintext. A backup is not tied to an auth user,
-- so it survives reinstalling the app and can be restored on any device with the phrase.
-- Backups are kept until the person deletes them.
--
-- Only the service role (inside the vault-backup Edge Function, after verifying the caller's JWT)
-- can touch these tables. Rate limits are enforced here, in the database.

create table if not exists public.vault_backups (
  lookup_id  text primary key check (lookup_id ~ '^[0-9a-f]{64}$'),
  auth_hash  text not null check (auth_hash ~ '^[0-9a-f]{64}$'),
  ciphertext text not null check (octet_length(ciphertext) <= 8388608 and ciphertext ~ '^v1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$'),
  version    bigint not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vault_rate (
  bucket       text not null,
  window_start timestamptz not null,
  count        integer not null default 0,
  primary key (bucket, window_start)
);
create index if not exists vault_rate_window_idx on public.vault_rate (window_start);

alter table public.vault_backups enable row level security;
alter table public.vault_backups force row level security;
alter table public.vault_rate enable row level security;
alter table public.vault_rate force row level security;
-- No policies: anon and authenticated roles can neither read nor write. Only service_role (bypasses RLS).
revoke all on table public.vault_backups from public, anon, authenticated;
revoke all on table public.vault_rate from public, anon, authenticated;
grant select, insert, update, delete on table public.vault_backups to service_role;
grant select, insert, update, delete on table public.vault_rate to service_role;

-- Counts one event in a fixed window; true while the count is within p_max.
create or replace function public.vault_rate_hit(p_bucket text, p_window_secs integer, p_max integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_secs) * p_window_secs);
  n integer;
begin
  insert into public.vault_rate as r (bucket, window_start, count) values (p_bucket, w, 1)
  on conflict (bucket, window_start) do update set count = r.count + 1
  returning r.count into n;
  if random() < 0.02 then
    delete from public.vault_rate where window_start < now() - interval '2 days';
  end if;
  return n <= p_max;
end;
$$;

create or replace function public.vault_rate_count(p_bucket text, p_window_secs integer)
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select count from public.vault_rate
    where bucket = p_bucket and window_start = to_timestamp(floor(extract(epoch from now()) / p_window_secs) * p_window_secs)), 0);
$$;

-- One entry point for every backup operation. Returns jsonb with a "status":
--   ok | not_found | conflict | rate_limited | invalid
-- "not_found" is also the answer for a wrong auth proof, so a caller learns nothing about other backups.
create or replace function public.vault_backup(
  p_action text,
  p_user uuid,
  p_lookup text,
  p_auth_hash text,
  p_ciphertext text default null,
  p_expected_version bigint default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  b public.vault_backups%rowtype;
  u text := 'u:' || p_user::text;
  f text := 'f:' || p_user::text;
begin
  if p_user is null or p_action not in ('head', 'get', 'put', 'delete')
     or p_lookup is null or p_lookup !~ '^[0-9a-f]{64}$'
     or p_auth_hash is null or p_auth_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if p_action = 'put' and (p_ciphertext is null or octet_length(p_ciphertext) > 8388608
     or p_ciphertext !~ '^v1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$') then
    return jsonb_build_object('status', 'invalid');
  end if;

  -- Limits: 60 requests/hour per session, 30/hour per backup, 10 failed lookups/day per session.
  if public.vault_rate_count(f, 86400) >= 10 then
    return jsonb_build_object('status', 'rate_limited', 'retry_after', 3600);
  end if;
  if not public.vault_rate_hit(u, 3600, 60) or not public.vault_rate_hit('l:' || p_lookup, 3600, 30) then
    return jsonb_build_object('status', 'rate_limited', 'retry_after', 600);
  end if;

  select * into b from public.vault_backups where lookup_id = p_lookup for update;

  if found and b.auth_hash <> p_auth_hash then
    perform public.vault_rate_hit(f, 86400, 1000000);
    return jsonb_build_object('status', 'not_found');
  end if;

  if p_action in ('head', 'get', 'delete') and not found then
    perform public.vault_rate_hit(f, 86400, 1000000);
    return jsonb_build_object('status', 'not_found');
  end if;

  if p_action = 'head' then
    return jsonb_build_object('status', 'ok', 'version', b.version, 'updated_at', b.updated_at, 'size', octet_length(b.ciphertext));
  elsif p_action = 'get' then
    return jsonb_build_object('status', 'ok', 'version', b.version, 'updated_at', b.updated_at, 'ciphertext', b.ciphertext);
  elsif p_action = 'delete' then
    if p_expected_version is not null and p_expected_version <> b.version then
      return jsonb_build_object('status', 'conflict', 'version', b.version, 'updated_at', b.updated_at);
    end if;
    delete from public.vault_backups where lookup_id = p_lookup;
    return jsonb_build_object('status', 'ok', 'deleted', true);
  end if;

  -- put
  if not found then
    -- The device believed a backup existed (it was deleted elsewhere): ask rather than silently recreate.
    if coalesce(p_expected_version, 0) <> 0 then
      return jsonb_build_object('status', 'conflict', 'version', 0);
    end if;
    insert into public.vault_backups (lookup_id, auth_hash, ciphertext, version)
    values (p_lookup, p_auth_hash, p_ciphertext, 1)
    on conflict (lookup_id) do nothing;
    if not found then
      return jsonb_build_object('status', 'conflict', 'version', null);
    end if;
    return jsonb_build_object('status', 'ok', 'version', 1, 'updated_at', now());
  end if;

  if p_expected_version is null or p_expected_version <> b.version then
    return jsonb_build_object('status', 'conflict', 'version', b.version, 'updated_at', b.updated_at);
  end if;
  update public.vault_backups
     set ciphertext = p_ciphertext, version = b.version + 1, updated_at = now()
   where lookup_id = p_lookup;
  return jsonb_build_object('status', 'ok', 'version', b.version + 1, 'updated_at', now());
end;
$$;

revoke all on function public.vault_rate_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.vault_rate_count(text, integer) from public, anon, authenticated;
revoke all on function public.vault_backup(text, uuid, text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.vault_rate_hit(text, integer, integer) to service_role;
grant execute on function public.vault_rate_count(text, integer) to service_role;
grant execute on function public.vault_backup(text, uuid, text, text, text, bigint) to service_role;
