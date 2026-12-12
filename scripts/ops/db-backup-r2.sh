#!/usr/bin/env bash
# Nightly encrypted logical backup of the production DB to Cloudflare R2.
# Supabase Free has no automatic backups, so this is what meets DEC-06 RPO 24h.
# Only sizes, counts and object keys are printed; never the URL or keys.
set -euo pipefail

for var in DATABASE_URL R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET BACKUP_AGE_RECIPIENT; do
  [[ -n "${!var:-}" ]] || { echo "missing required setting: $var" >&2; exit 2; }
done
[[ $BACKUP_AGE_RECIPIENT == age1* ]] || { echo "BACKUP_AGE_RECIPIENT must be an age public key" >&2; exit 2; }

SCHEMAS=${BACKUP_SCHEMAS:-public}
PG_IMAGE=${BACKUP_PG_IMAGE:-postgres:17-alpine}
MIN_TABLES=${BACKUP_MIN_TABLES:-5}
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
KEY="pawmate/db/$(date -u +%Y/%m)/pawmate-${STAMP}.dump.age"

schema_args=()
for s in ${SCHEMAS//,/ }; do schema_args+=("--schema=$s"); done

# The URL goes in through the environment so it never shows in a process list.
docker run --rm --network "${BACKUP_DOCKER_NETWORK:-bridge}" -e DATABASE_URL -v "$WORK:/out" "$PG_IMAGE" \
  sh -c 'pg_dump --format=custom --no-owner --no-privileges "$@" --file=/out/db.dump "$DATABASE_URL"' \
  sh "${schema_args[@]}"

tables=$(docker run --rm -v "$WORK:/out" "$PG_IMAGE" pg_restore --list /out/db.dump | grep -c ' TABLE DATA ' || true)
size=$(stat -c %s "$WORK/db.dump")
echo "dump: ${size} bytes, ${tables} tables with data (schemas: ${SCHEMAS})"
(( tables >= MIN_TABLES )) || { echo "dump has fewer than $MIN_TABLES tables; refusing to upload" >&2; exit 1; }

age -r "$BACKUP_AGE_RECIPIENT" -o "$WORK/db.dump.age" "$WORK/db.dump"
rm -f "$WORK/db.dump"
( cd "$WORK" && sha256sum db.dump.age | sed "s|db.dump.age|$(basename "$KEY")|" >db.dump.age.sha256 )

export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
# R2_ENDPOINT only exists for the self-test against a local S3 stand-in.
ENDPOINT=${R2_ENDPOINT:-"https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"}
aws s3 cp --only-show-errors --endpoint-url "$ENDPOINT" "$WORK/db.dump.age" "s3://${R2_BUCKET}/${KEY}"
aws s3 cp --only-show-errors --endpoint-url "$ENDPOINT" "$WORK/db.dump.age.sha256" "s3://${R2_BUCKET}/${KEY}.sha256"
echo "uploaded: ${KEY} ($(stat -c %s "$WORK/db.dump.age") bytes encrypted)"
