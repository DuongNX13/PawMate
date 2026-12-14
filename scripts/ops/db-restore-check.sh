#!/usr/bin/env bash
# Restores an unpacked backup into a throwaway local Postgres and checks that
# every public table and the sign-in accounts arrive. Never touches production. Quiet by default because restore
# errors can quote row data; SHOW_COUNTS=1 prints details for local use only.
# Usage: db-restore-check.sh <dir with public.dump, auth-schema.dump, auth.dump>
set -euo pipefail

DIR=${1:?usage: db-restore-check.sh <backup-dir>}
for f in public.dump auth-schema.dump auth.dump; do
  [[ -s $DIR/$f ]] || { echo "missing from backup: $f" >&2; exit 1; }
done
IMAGE=${RESTORE_PG_IMAGE:-postgis/postgis:17-3.5}
NAME="pawmate-restore-$$"
LOG=$(mktemp)
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -f "$LOG"' EXIT

docker run -d --name "$NAME" -e POSTGRES_PASSWORD=verify "$IMAGE" >/dev/null
# TCP, not the socket: the image's temporary init server only listens on the socket.
ready=0
for _ in $(seq 1 90); do
  docker exec "$NAME" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1 && { ready=1; break; }
  sleep 1
done
(( ready )) || { echo "restore database did not start" >&2; exit 1; }
for f in public.dump auth-schema.dump auth.dump; do
  docker exec -i "$NAME" sh -c "cat >/tmp/$f" <"$DIR/$f"
done

# Stand-ins for what Supabase provides outside the public schema.
docker exec -i "$NAME" psql -q -v ON_ERROR_STOP=1 -U postgres >/dev/null <<'SQL'
CREATE SCHEMA extensions;
CREATE EXTENSION pgcrypto SCHEMA extensions;
CREATE EXTENSION "uuid-ossp" SCHEMA extensions;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS 'SELECT NULL::uuid';
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS 'SELECT NULL::text';
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS 'SELECT NULL::jsonb';
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE ROLE pawmate_runtime;
CREATE ROLE pawmate_reminder_worker;
SQL

start=$SECONDS
# The public schema already exists in a new database, so skip creating it.
# Auth constraints go on after the data, so orphaned identities are caught.
if ! docker exec "$NAME" sh -c '
  set -e
  restore() { pg_restore -U postgres -d postgres --no-owner --no-privileges --exit-on-error "$@"; }
  pg_restore --list /tmp/public.dump | grep -vE " (SCHEMA - public|COMMENT - SCHEMA public) " >/tmp/list
  restore -L /tmp/list /tmp/public.dump
  restore --section=pre-data /tmp/auth-schema.dump
  restore /tmp/auth.dump
  restore --section=post-data /tmp/auth-schema.dump' >"$LOG" 2>&1; then
  echo "restore check FAILED" >&2
  if [[ ${SHOW_COUNTS:-0} == 1 ]]; then cat "$LOG" >&2
  else grep -E 'ERROR: .*(does not exist|already exists)$' "$LOG" >&2 || echo "details hidden (may contain data)" >&2; fi
  exit 1
fi

expected=$(docker exec "$NAME" sh -c "grep -c ' TABLE DATA ' /tmp/list")
tables_sql="FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND c.relname<>'spatial_ref_sys'"
actual=$(docker exec "$NAME" psql -U postgres -At -c "SELECT count(*) $tables_sql")
[[ $expected == "$actual" ]] || { echo "restore check FAILED: expected $expected tables, got $actual" >&2; exit 1; }
accounts=$(docker exec "$NAME" psql -U postgres -At -c \
  "SELECT EXISTS (SELECT FROM auth.users) AND EXISTS (SELECT FROM auth.identities)")
[[ $accounts == t ]] || { echo "restore check FAILED: no sign-in accounts restored" >&2; exit 1; }
echo "restore check passed: ${actual} tables and sign-in accounts in $((SECONDS - start))s"

if [[ ${SHOW_COUNTS:-0} == 1 ]]; then
  docker exec "$NAME" psql -U postgres -At -F' ' -c \
    "SELECT c.relname, (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', c.relname), false, true, '')))[1] $tables_sql ORDER BY 1"
fi
