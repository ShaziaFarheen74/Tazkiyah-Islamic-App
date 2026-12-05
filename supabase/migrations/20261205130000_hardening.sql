-- Hardening before first deploy (safety review).
--   1. Explicit table permissions, so backups work whatever a project's default grants are.
--   2. The assistant's daily limit can't be bypassed by creating fresh anonymous accounts:
--        * anonymous (signed-out) users get a smaller allowance than real accounts;
--        * one overall daily cap across everyone protects the shared model-provider quota.
--      Both are checked and counted in a single database step.

-- ---------------------------------------------------------------------------------------------
-- 1. Explicit grants (row-level security still decides which rows each person can touch)
-- ---------------------------------------------------------------------------------------------
revoke all on public.backups from anon;
grant select, insert, update, delete on public.backups to authenticated;
grant all on public.backups to service_role;

revoke all on public.ai_usage from anon, authenticated;
grant all on public.ai_usage to service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. Overall daily counter (one row per UTC day, no user ids, no content)
-- ---------------------------------------------------------------------------------------------
create table if not exists public.ai_usage_total (
  day   date primary key default (now() at time zone 'utc')::date,
  count integer not null default 0
);
alter table public.ai_usage_total enable row level security;
alter table public.ai_usage_total force row level security;
-- No policies on purpose: only the service role (through the functions below) can touch it.
revoke all on public.ai_usage_total from anon, authenticated;
grant all on public.ai_usage_total to service_role;

-- Replaces bump_ai_usage / release_ai_usage from the first migrations. Those stay in place (unused,
-- service role only) and are removed separately by 20261205140000_drop_legacy_usage_functions.sql.

-- Counts one assistant use. Returns:
--   'ok'        counted
--   'limit'     this person has used today's allowance (p_limit, or p_anon_limit when anonymous)
--   'capacity'  the overall daily cap for everyone is reached
create or replace function public.claim_ai_use(p_user uuid, p_limit integer, p_anon_limit integer, p_global_limit integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_anon  boolean;
  v_max   integer;
  v_count integer;
begin
  select coalesce(u.is_anonymous, false) into v_anon from auth.users u where u.id = p_user;
  if not found then return 'limit'; end if;
  v_max := case when v_anon then least(p_limit, p_anon_limit) else p_limit end;

  insert into public.ai_usage as a (user_id, day, count)
  values (p_user, v_today, 1)
  on conflict (user_id, day) do update set count = a.count + 1 where a.count < v_max
  returning a.count into v_count;
  if v_count is null or v_count > v_max then
    -- v_count > v_max only when v_max is 0 and this was the first insert of the day: undo it.
    if v_count is not null then update public.ai_usage set count = count - 1 where user_id = p_user and day = v_today; end if;
    return 'limit';
  end if;

  v_count := null;
  insert into public.ai_usage_total as t (day, count)
  values (v_today, 1)
  on conflict (day) do update set count = t.count + 1 where t.count < p_global_limit
  returning t.count into v_count;
  if v_count is null or v_count > p_global_limit then
    if v_count is not null then update public.ai_usage_total set count = count - 1 where day = v_today; end if;
    update public.ai_usage set count = count - 1 where user_id = p_user and day = v_today and count > 0;
    return 'capacity';
  end if;

  return 'ok';
end;
$$;

-- Gives one use back (person and overall) when the model provider failed. Service role only.
create or replace function public.release_ai_use(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage set count = count - 1
   where user_id = p_user and day = (now() at time zone 'utc')::date and count > 0;
  update public.ai_usage_total set count = count - 1
   where day = (now() at time zone 'utc')::date and count > 0;
$$;

revoke all on function public.claim_ai_use(uuid, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_ai_use(uuid, integer, integer, integer) to service_role;
revoke all on function public.release_ai_use(uuid) from public, anon, authenticated;
grant execute on function public.release_ai_use(uuid) to service_role;
