#!/usr/bin/env bash
# Applies the migrations to an empty PostgreSQL database and runs the RLS tests.
# Usage: DATABASE_URL=postgres://user:pass@host:5432/db supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?DATABASE_URL est requis}"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f tests/00_auth_stub.sql
for f in migrations/*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done
for t in tests/[1-9]*_test.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$t"
done
