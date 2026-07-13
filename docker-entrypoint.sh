#!/bin/sh
set -eu

mkdir -p /app/data

pnpm prisma migrate deploy

if [ "${1:-}" = "start" ]; then
  exec pnpm next start --hostname 0.0.0.0 --port "${PORT:-3000}"
fi

exec "$@"
