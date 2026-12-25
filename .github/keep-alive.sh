#!/usr/bin/env bash
# Supabase keep-alive: one read-only database call, so the free project isn't paused for inactivity (see
# .github/workflows/keep-alive.yml and docs/BACKEND.md). Exits non-zero, with a GitHub error line, when the backend
# can't be reached, so a failed run is the alarm.
#
# The project address and publishable key are the public values the live site ships (Vercel holds them; the repo
# doesn't), read from the site's own code so they always match what's deployed. SUPABASE_URL and SUPABASE_KEY, when
# set, are used instead.
set -euo pipefail

site="${SITE:-https://toptentacle.io}"
url="${SUPABASE_URL:-}"
key="${SUPABASE_KEY:-}"

if [ -z "$url" ] || [ -z "$key" ]; then
  html=$(curl -fsSL --retry 3 --max-time 30 "$site/")
  js=""
  for asset in $(grep -oE '/assets/[^"]+\.js' <<<"$html" | sort -u); do
    js+=$(curl -fsSL --retry 3 --max-time 30 "$site$asset")
  done
  url="${url:-$(grep -oE 'https://[a-z0-9]+\.supabase\.co' <<<"$js" | head -1 || true)}"
  key="${key:-$(grep -oE 'sb_publishable_[A-Za-z0-9_-]+' <<<"$js" | head -1 || true)}"
fi
if [ -z "$url" ] || [ -z "$key" ]; then
  echo "::error::Couldn't find the Supabase address and publishable key in $site's code. Set SUPABASE_URL and SUPABASE_KEY as repository variables."
  exit 1
fi

# list_stats: the score spread of one list, the read-only call a game's results make (granted to the public key).
body=$(mktemp)
code=$(curl -sS -o "$body" -w '%{http_code}' --retry 3 --retry-all-errors --max-time 30 \
  -H "apikey: $key" \
  "$url/rest/v1/rpc/list_stats?p_list_id=countries-population&p_mode=list") || true
if [ "$code" != "200" ] || ! grep -q '"n"' "$body"; then
  echo "::error::Supabase didn't answer (HTTP $code). If the project is paused, resume it: Supabase dashboard > the project > Resume project."
  head -c 300 "$body" || true
  echo
  exit 1
fi
echo "Supabase is awake: list_stats answered ($(grep -oE '"n" *: *[0-9]+' "$body" | head -1))."
