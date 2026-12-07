#!/usr/bin/env bash
# Sends ONE made-up entry through your deployed Edge Function, exactly as the app does:
#   anonymous sign-in → reflection-assistant → OpenRouter → filtered JSON back.
# Uses one request of the provider's quota and one of that test user's daily allowance.
#
#   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_ANON_KEY=<anon key> ./scripts/smoke-test-assistant.sh
#
# Needs "Anonymous sign-ins" enabled (Authentication → Sign In / Providers). No OpenRouter key is needed here:
# the key lives only in Supabase secrets.
set -euo pipefail
: "${SUPABASE_URL:?set SUPABASE_URL}" "${SUPABASE_ANON_KEY:?set SUPABASE_ANON_KEY}"
URL="${SUPABASE_URL%/}"

TOKEN=$(curl -sS "$URL/auth/v1/signup" -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" -d '{}' \
  | python3 -c 'import sys,json; print(json.load(sys.stdin).get("access_token",""))')
[ -n "$TOKEN" ] || { echo "Could not get a test session — is anonymous sign-in enabled?"; exit 1; }

call() {
  curl -sS -w '\nHTTP %{http_code}\n' "$URL/functions/v1/reflection-assistant" \
    -H "Authorization: Bearer $TOKEN" -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" -d "$1"
}

echo "1) Without consent (expect HTTP 403, no model call):"
call '{"mode":"weekly_summary","entries":[{"date":"2026-12-04","text":"A test entry."}],"focus_areas":[]}'

echo; echo "2) A normal request (expect HTTP 200 with reflection, themes, practice, model):"
call '{"mode":"weekly_summary","consent":true,"focus_areas":["Patience"],"entries":[{"date":"2026-12-04","text":"Did I control my anger? — I struggled. I was short with my brother when he was late again. I was tired. I want to pause before I answer when I am tired."}]}'
