#!/usr/bin/env bash
# Nightly encrypted logical backup of the production DB to a private Git repo.
# Supabase Free has no automatic backups, so this is what meets DEC-06 RPO 24h.
# Each backup is its own orphan branch, so old ones can be deleted without
# rewriting history. Workflow logs are public: print no data, sizes or URLs.
set -euo pipefail

for var in DATABASE_URL BACKUP_REMOTE BACKUP_AGE_RECIPIENT; do
  [[ -n "${!var:-}" ]] || { echo "missing required setting: $var" >&2; exit 2; }
done
[[ $BACKUP_AGE_RECIPIENT == age1* ]] || { echo "BACKUP_AGE_RECIPIENT must be an age public key" >&2; exit 2; }

HERE=$(cd "$(dirname "$0")" && pwd)
PG_IMAGE=${BACKUP_PG_IMAGE:-postgres:17-alpine}
MIN_TABLES=${BACKUP_MIN_TABLES:-5}
KEEP_DAYS=${BACKUP_KEEP_DAYS:-30}
# Never prune below this many, so a long outage cannot erase the last backups.
KEEP_MIN=${BACKUP_KEEP_MIN:-7}
MAX_BYTES=$((95 * 1024 * 1024)) # GitHub rejects files over 100 MB
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
BRANCH="backup/${STAMP}"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
mkdir "$WORK/out" "$WORK/repo"

# The URL goes in through the environment so it never shows in a process list.
dump() {
  local file=$1; shift
  docker run --rm --user "$(id -u):$(id -g)" --network "${BACKUP_DOCKER_NETWORK:-bridge}" -e DATABASE_URL \
    -v "$WORK/out:/out" "$PG_IMAGE" \
    sh -c 'f=$1; shift; pg_dump --format=custom --no-owner --no-privileges "$@" --file="/out/$f" "$DATABASE_URL"' sh "$file" "$@"
}
count_tables() {
  docker run --rm -v "$WORK/out:/out:ro" "$PG_IMAGE" pg_restore --list "/out/$1" | grep -c ' TABLE DATA ' || true
}

# spatial_ref_sys belongs to the postgis extension, which recreates it.
dump public.dump --schema=public --exclude-table=public.spatial_ref_sys
# Accounts live in Supabase's auth schema. A new project brings its own auth
# structure, so a recovery loads auth.dump only; auth-schema.dump records the
# structure the data came from and lets the restore check run without Supabase.
dump auth-schema.dump --schema-only --table=auth.users --table=auth.identities
dump auth.dump --data-only --table=auth.users --table=auth.identities

tables=$(count_tables public.dump)
auth_tables=$(count_tables auth.dump)
echo "dumped: ${tables} public tables, ${auth_tables} auth tables"
(( tables >= MIN_TABLES )) || { echo "fewer than $MIN_TABLES public tables; refusing to store" >&2; exit 1; }
(( auth_tables == 2 )) || { echo "auth.users or auth.identities missing; refusing to store" >&2; exit 1; }

tar -C "$WORK/out" -cf "$WORK/backup.tar" public.dump auth-schema.dump auth.dump
age -r "$BACKUP_AGE_RECIPIENT" -o "$WORK/repo/backup.tar.age" "$WORK/backup.tar"
rm -f "$WORK/backup.tar"
(( $(stat -c %s "$WORK/repo/backup.tar.age") <= MAX_BYTES )) || { echo "backup is over the 95 MB limit" >&2; exit 1; }
( cd "$WORK/repo" && sha256sum backup.tar.age >backup.tar.age.sha256 )

cd "$WORK/repo"
git init -q
git add backup.tar.age backup.tar.age.sha256
git -c user.name=pawmate-backup -c user.email=backup@localhost commit -qm "backup ${STAMP}"
git push -q "$BACKUP_REMOTE" "HEAD:refs/heads/${BRANCH}"
echo "stored: ${BRANCH}"

# Branch names sort by time. Prune only after the new backup is stored.
cutoff="backup/$(date -u -d "${KEEP_DAYS} days ago" +%Y%m%dT%H%M%SZ)"
mapfile -t old < <(git ls-remote --heads "$BACKUP_REMOTE" 'refs/heads/backup/*' | sed 's|.*refs/heads/||' \
  | sort -r | tail -n "+$((KEEP_MIN + 1))" | awk -v c="$cutoff" '$0 < c')
for b in "${old[@]}"; do git push -q "$BACKUP_REMOTE" --delete "refs/heads/$b"; echo "pruned: $b"; done

# A backup that cannot be restored is not a backup: fail the run so it is seen.
"$HERE/db-restore-check.sh" "$WORK/out"
