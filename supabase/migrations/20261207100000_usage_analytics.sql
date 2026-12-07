-- Usage counts for the app's maker, and the admin dashboard that reads them.
--
-- What is stored: an install id (random, made on the phone), the name the person chose, their phone type,
-- country / region / city (from the request, added by the Vercel function), and events such as
-- "screen /reflect" or "reflection_completed" with a time. Never anything the person wrote.
--
-- The tables live in the private schema, which the API does not expose. Writes only go through
-- public.ingest_usage (which needs the ingest key held by the Vercel function); reads only through
-- the admin_* functions, which check the private admin allow-list.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.settings (key text primary key, value text not null);
alter table private.settings enable row level security;
insert into private.settings (key, value)
values ('ingest_key', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (key) do nothing;

-- Emails allowed into /admin. Add with: insert into private.admins (email) values ('you@example.com');
create table if not exists private.admins (email text primary key check (email = lower(email)));
alter table private.admins enable row level security;

create table if not exists private.app_installs (
  install_id  uuid primary key,
  name        text,
  platform    text,
  device      text,
  app_version text,
  country     text,
  region      text,
  city        text,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  events      integer not null default 0
);
alter table private.app_installs enable row level security;

create table if not exists private.usage_events (
  id          bigint generated always as identity primary key,
  install_id  uuid not null references private.app_installs (install_id) on delete cascade,
  name        text not null,
  screen      text,
  at          timestamptz not null,
  received_at timestamptz not null default now(),
  country     text,
  city        text
);
alter table private.usage_events enable row level security;
create index if not exists usage_events_at_idx on private.usage_events (at desc);
create index if not exists usage_events_install_idx on private.usage_events (install_id, received_at desc);

-- ---------------------------------------------------------------------------------------------
-- Writing: called by the Vercel function /api/track with the ingest key.
-- ---------------------------------------------------------------------------------------------
create or replace function public.ingest_usage(p_key text, p_install jsonb, p_events jsonb, p_geo jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id     uuid;
  v_recent integer;
  v_n      integer;
begin
  if p_key is null or p_key is distinct from (select value from private.settings where key = 'ingest_key') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_events) is distinct from 'array' then return 0; end if;
  v_id := (p_install ->> 'id')::uuid;

  -- A runaway client can't flood the table: at most 500 events per install per 10 minutes.
  select count(*) into v_recent from private.usage_events
   where install_id = v_id and received_at > now() - interval '10 minutes';
  if v_recent >= 500 then return 0; end if;

  insert into private.app_installs as a (install_id, name, platform, device, app_version, country, region, city)
  values (
    v_id,
    nullif(left(btrim(p_install ->> 'name'), 40), ''),
    left(p_install ->> 'platform', 20),
    left(p_geo ->> 'device', 40),
    left(p_install ->> 'appVersion', 20),
    left(p_geo ->> 'country', 2),
    left(p_geo ->> 'region', 60),
    left(p_geo ->> 'city', 80)
  )
  on conflict (install_id) do update set
    name        = coalesce(excluded.name, a.name),
    platform    = coalesce(excluded.platform, a.platform),
    device      = coalesce(excluded.device, a.device),
    app_version = coalesce(excluded.app_version, a.app_version),
    country     = coalesce(excluded.country, a.country),
    region      = coalesce(excluded.region, a.region),
    city        = coalesce(excluded.city, a.city),
    last_seen   = now();

  insert into private.usage_events (install_id, name, screen, at, country, city)
  select v_id,
         left(e ->> 'name', 40),
         left(e ->> 'screen', 80),
         -- Times from the phone are trusted only within the last week and never in the future.
         least(now(), greatest(now() - interval '7 days', coalesce((e ->> 'at')::timestamptz, now()))),
         left(p_geo ->> 'country', 2),
         left(p_geo ->> 'city', 80)
    from jsonb_array_elements(p_events) with ordinality as t(e, i)
   where i <= 100 and coalesce(e ->> 'name', '') <> '';
  get diagnostics v_n = row_count;

  update private.app_installs set events = events + v_n where install_id = v_id;
  return v_n;
end;
$$;
revoke all on function public.ingest_usage(text, jsonb, jsonb, jsonb) from public;
grant execute on function public.ingest_usage(text, jsonb, jsonb, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Reading: only for signed-in admins (email code sign-in, email on the allow-list).
-- ---------------------------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (select 1 from private.admins where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.admin_overview(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)));
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'generated_at', now(),
    'days', greatest(1, least(coalesce(p_days, 30), 365)),
    'totals', (
      select jsonb_build_object(
        'people',       count(*),
        'active_today', count(*) filter (where last_seen >= date_trunc('day', now())),
        'active_7d',    count(*) filter (where last_seen > now() - interval '7 days'),
        'new_7d',       count(*) filter (where first_seen > now() - interval '7 days'))
      from private.app_installs),
    'events', (select count(*) from private.usage_events where at > v_since),
    'countries', coalesce((
      select jsonb_agg(x) from (
        select coalesce(country, '') as country, count(*) as people
          from private.app_installs group by 1 order by 2 desc, 1 limit 20) x), '[]'::jsonb),
    'cities', coalesce((
      select jsonb_agg(x) from (
        select coalesce(city, '') as city, coalesce(country, '') as country, count(*) as people
          from private.app_installs group by 1, 2 order by 3 desc, 1 limit 20) x), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(x) from (
        select coalesce(device, platform, '') as device, count(*) as people
          from private.app_installs group by 1 order by 2 desc limit 10) x), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(x order by x.day) from (
        select (at at time zone 'utc')::date as day, count(distinct install_id) as people, count(*) as events
          from private.usage_events where at > v_since group by 1) x), '[]'::jsonb),
    'screens', coalesce((
      select jsonb_agg(x) from (
        select screen, count(*) as views, count(distinct install_id) as people
          from private.usage_events where name = 'screen' and at > v_since and screen is not null
         group by 1 order by 2 desc limit 15) x), '[]'::jsonb),
    'actions', coalesce((
      select jsonb_agg(x) from (
        select name, count(*) as times, count(distinct install_id) as people
          from private.usage_events where name <> 'screen' and at > v_since
         group by 1 order by 2 desc limit 15) x), '[]'::jsonb),
    'people', coalesce((
      select jsonb_agg(x) from (
        select install_id, name, city, region, country, device, platform, app_version, first_seen, last_seen, events
          from private.app_installs order by last_seen desc limit 300) x), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_overview(integer) from public;
grant execute on function public.admin_overview(integer) to authenticated;

create or replace function public.admin_person(p_install uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'person', (select to_jsonb(a) from private.app_installs a where install_id = p_install),
    'events', coalesce((
      select jsonb_agg(x) from (
        select name, screen, at, city, country from private.usage_events
         where install_id = p_install order by at desc limit 150) x), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_person(uuid) from public;
grant execute on function public.admin_person(uuid) to authenticated;

-- Only the Vercel function (using the publishable key, so the anon role) writes usage.
revoke execute on function public.ingest_usage(text, jsonb, jsonb, jsonb) from authenticated;
