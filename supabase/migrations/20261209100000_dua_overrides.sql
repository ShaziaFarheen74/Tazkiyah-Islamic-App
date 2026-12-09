-- Admin edits to the built-in duʿāʾ library (src/content/duaLibrary.ts), made from the app's admin
-- page, so a wording fix no longer needs a new build. One row per built-in duʿāʾ that was changed:
-- a null field keeps the built-in text; hidden takes the duʿāʾ out of the app. Deleting the row
-- restores the original.
-- Everyone reads every row (a hidden flag must reach the app to hide anything); only accounts on
-- the admin allow-list (public.is_admin()) can add, change or remove one.

create table public.dua_overrides (
  dua_id      text primary key check (dua_id ~ '^[a-z0-9-]{1,80}$'),
  title       text check (char_length(title) between 2 and 120),
  ar          text check (char_length(ar) <= 6000),
  tr          text check (char_length(tr) <= 6000),
  en          text check (char_length(en) between 2 and 6000),
  hidden      boolean not null default false,
  updated_at  timestamptz not null default now(),
  updated_by  text default (auth.jwt() ->> 'email')
);

create trigger dua_overrides_touch before update on public.dua_overrides
  for each row execute function private.touch_updated_at();

alter table public.dua_overrides enable row level security;
alter table public.dua_overrides force row level security;

revoke all on public.dua_overrides from anon, authenticated;
grant select on public.dua_overrides to anon, authenticated;
grant insert, update, delete on public.dua_overrides to authenticated;

-- is_admin() is not callable by anon, so the anon policy must not mention it.
create policy dua_overrides_read_anon on public.dua_overrides for select to anon using (true);
create policy dua_overrides_read on public.dua_overrides for select to authenticated using (true);
create policy dua_overrides_insert on public.dua_overrides for insert to authenticated with check (public.is_admin());
create policy dua_overrides_update on public.dua_overrides for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy dua_overrides_delete on public.dua_overrides for delete to authenticated using (public.is_admin());
