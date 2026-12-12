#!/usr/bin/env bash
# Operator-run restore check for the R2 backups. Needs the age private key, so it
# runs on the operator's machine, never in CI. Restores into a throwaway local
# container and prints row counts; it never touches production.
# Usage: db-restore-verify.sh <age-identity-file> [object-key]  (default: newest)
set -euo pipefail

IDENTITY=${1:?usage: db-restore-verify.sh <age-identity-file> [object-key]}
for var in R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET; do
  [[ -n "${!var:-}" ]] || { echo "missing required setting: $var" >&2; exit 2; }
done
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
# R2_ENDPOINT only exists for the self-test against a local S3 stand-in.
ENDPOINT=${R2_ENDPOINT:-"https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"}
S3=(aws s3 --endpoint-url "$ENDPOINT")

KEY=${2:-$("${S3[@]}" ls --recursive "s3://${R2_BUCKET}/pawmate/db/" | awk '{print $4}' | grep '\.dump\.age$' | sort | tail -1)}
[[ -n $KEY ]] || { echo "no backups found" >&2; exit 1; }
WORK=$(mktemp -d); CONTAINER=pawmate-restore-verify
trap 'docker rm -f "$CONTAINER" >/dev/null 2>&1 || true; rm -rf "$WORK"' EXIT

"${S3[@]}" cp --only-show-errors "s3://${R2_BUCKET}/${KEY}" "$WORK/db.dump.age"
"${S3[@]}" cp --only-show-errors "s3://${R2_BUCKET}/${KEY}.sha256" "$WORK/expected.sha256"
[[ $(sha256sum "$WORK/db.dump.age" | cut -d' ' -f1) == $(cut -d' ' -f1 "$WORK/expected.sha256") ]] \
  || { echo "checksum mismatch for $KEY" >&2; exit 1; }
age -d -i "$IDENTITY" -o "$WORK/db.dump" "$WORK/db.dump.age"

docker run -d --name "$CONTAINER" -e POSTGRES_PASSWORD=verify -v "$WORK:/in" postgis/postgis:17-3.5 >/dev/null
for _ in $(seq 1 60); do docker exec "$CONTAINER" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
start=$SECONDS
docker exec "$CONTAINER" psql -qU postgres -c 'CREATE EXTENSION IF NOT EXISTS pgcrypto' >/dev/null
docker exec "$CONTAINER" pg_restore -U postgres -d postgres --no-owner --no-privileges /in/db.dump \
  || echo "pg_restore reported warnings (see above)"
echo "restored $KEY in $((SECONDS - start))s; row counts:"
docker exec "$CONTAINER" psql -U postgres -At -c "ANALYZE" >/dev/null
docker exec "$CONTAINER" psql -U postgres -At -F' ' -c \
  "SELECT relname, n_live_tup FROM pg_stat_user_tables WHERE schemaname='public' ORDER BY relname"
