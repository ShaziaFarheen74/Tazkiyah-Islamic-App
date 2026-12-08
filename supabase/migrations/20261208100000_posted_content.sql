-- Content the admin posts from inside the app, so the library is not fixed at build time:
--   posted_duas   — duʿāʾs and durūd, shown in the Duʿāʾ / Dhikr library under their category
--   posted_hadith — ḥadīth for the daily card on Home (optionally pinned to one date)
-- Everyone can read what is not hidden; only accounts on the admin allow-list (private.admins,
-- checked by public.is_admin()) can add, edit, hide or delete.

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- duʿāʾs & durūd
create table public.posted_duas (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 2 and 120),
  cat          text not null check (cat in ('kalimah', 'forgiveness', 'nafs', 'provision', 'salawat', 'hardship', 'morning')),
  ar           text not null default '' check (char_length(ar) <= 6000),
  tr           text not null default '' check (char_length(tr) <= 6000),
  en           text not null check (char_length(en) between 2 and 6000),
  context      text check (char_length(context) <= 1000),
  cite         text not null check (char_length(cite) between 2 and 300),
  grade        text not null check (char_length(grade) between 2 and 200),
  weak         boolean not null default false,
  dhikr        boolean not null default false,          -- can be added as a counted dhikr goal
  dhikr_target integer check (dhikr_target between 1 and 100000),
  hidden       boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   text default (auth.jwt() ->> 'email')
);

create index posted_duas_created_idx on public.posted_duas (created_at);

create trigger posted_duas_touch before update on public.posted_duas
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- daily ḥadīth
create table public.posted_hadith (
  id          uuid primary key default gen_random_uuid(),
  text        text not null check (char_length(text) between 2 and 1200),
  ar          text check (char_length(ar) <= 4000),
  who         text not null default 'The Prophet Muḥammad ﷺ' check (char_length(who) between 2 and 160),
  src         text not null check (char_length(src) between 2 and 300),
  show_on     date,                                     -- null: joins the daily rotation
  hidden      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  text default (auth.jwt() ->> 'email')
);

create index posted_hadith_show_on_idx on public.posted_hadith (show_on);

create trigger posted_hadith_touch before update on public.posted_hadith
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- access
alter table public.posted_duas enable row level security;
alter table public.posted_duas force row level security;
alter table public.posted_hadith enable row level security;
alter table public.posted_hadith force row level security;

revoke all on public.posted_duas, public.posted_hadith from anon, authenticated;
grant select on public.posted_duas, public.posted_hadith to anon, authenticated;
grant insert, update, delete on public.posted_duas, public.posted_hadith to authenticated;

-- Anyone (signed in or not) reads what is published. is_admin() is not callable by anon,
-- so the anon policy must not mention it.
create policy posted_duas_read_anon on public.posted_duas for select to anon using (not hidden);
create policy posted_duas_read on public.posted_duas for select to authenticated using (not hidden or public.is_admin());
create policy posted_duas_insert on public.posted_duas for insert to authenticated with check (public.is_admin());
create policy posted_duas_update on public.posted_duas for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy posted_duas_delete on public.posted_duas for delete to authenticated using (public.is_admin());

create policy posted_hadith_read_anon on public.posted_hadith for select to anon using (not hidden);
create policy posted_hadith_read on public.posted_hadith for select to authenticated using (not hidden or public.is_admin());
create policy posted_hadith_insert on public.posted_hadith for insert to authenticated with check (public.is_admin());
create policy posted_hadith_update on public.posted_hadith for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy posted_hadith_delete on public.posted_hadith for delete to authenticated using (public.is_admin());
