#!/usr/bin/env bash
# Operator-run check of a stored backup: download, checksum, decrypt, restore into
# a throwaway container, print row counts. Needs Docker and the age private key,
# so it runs on the operator's machine, never in CI.
# Usage: db-restore-verify.sh <age-identity-file> [backup-branch]  (default: newest)
set -euo pipefail

IDENTITY=$(realpath "${1:?usage: db-restore-verify.sh <age-identity-file> [backup-branch]}")
REMOTE=${BACKUP_REMOTE:-https://github.com/DuongNX13/pawmate-db-backup.git}
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

BRANCH=${2:-$(git ls-remote --heads "$REMOTE" 'refs/heads/backup/*' | sed 's|.*refs/heads/||' | sort | tail -1)}
[[ -n $BRANCH ]] || { echo "no backups found" >&2; exit 1; }
git -c core.autocrlf=false clone -q --depth 1 --branch "$BRANCH" "$REMOTE" "$WORK/repo"
( cd "$WORK/repo" && sha256sum --quiet -c backup.tar.age.sha256 )
age -d -i "$IDENTITY" "$WORK/repo/backup.tar.age" | tar -C "$WORK" -xf -
echo "decrypted ${BRANCH}"
SHOW_COUNTS=1 "$HERE/db-restore-check.sh" "$WORK/public.dump"
