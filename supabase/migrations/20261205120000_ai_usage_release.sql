-- Gives one assistant use back when the model provider failed (outage, timeout, provider rate limit),
-- so a failed request never eats into someone's daily allowance. Service role only.
create or replace function public.release_ai_usage(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage
     set count = count - 1
   where user_id = p_user
     and day = (now() at time zone 'utc')::date
     and count > 0;
$$;

revoke all on function public.release_ai_usage(uuid) from public, anon, authenticated;
grant execute on function public.release_ai_usage(uuid) to service_role;
