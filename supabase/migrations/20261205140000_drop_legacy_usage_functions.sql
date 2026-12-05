-- Removes the two usage functions from the first migrations, replaced by claim_ai_use / release_ai_use
-- in 20261205130000_hardening.sql. Nothing calls them: no other function, view, trigger or Edge Function.
-- Drops functions only; no table, row, user or backup is touched.
drop function if exists public.bump_ai_usage(uuid, integer);
drop function if exists public.release_ai_usage(uuid);
