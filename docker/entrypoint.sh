#!/bin/sh
# Container start: migrations, demo data (demo mode only), then the server.
set -e

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BETTER_AUTH_SECRET:?BETTER_AUTH_SECRET is required}"

node ./scripts/migrate.mjs

if [ "${TRIMESTRA_MODE:-demo}" = "demo" ]; then
  echo "Demo mode: loading sample data."
  node ./scripts/seed.mjs
  # Reset the demo every day at 00:00 (TZ, Europe/Madrid by default).
  (
    while true; do
      # Strip one leading zero so "08" is not read as octal.
      h=$(date +%H | sed "s/^0//"); m=$(date +%M | sed "s/^0//"); s=$(date +%S | sed "s/^0//")
      now=$(( h * 3600 + m * 60 + s ))
      sleep $(( 86400 - now ))
      node ./scripts/seed.mjs || echo "Demo reset failed; will retry tomorrow."
    done
  ) &
fi

exec node apps/web/server.js
