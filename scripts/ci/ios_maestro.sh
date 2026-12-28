#!/usr/bin/env bash
# Runs the Maestro flows in mobile/.maestro on a booted iOS simulator, against
# the in-memory backend (`npm run dev:local`), so no production call or secret.
# Usage: ios_maestro.sh <simulator udid> <Runner.app> <evidence dir>
set -euo pipefail

udid="${1:?simulator udid}"
app="${2:?path to Runner.app}"
out="${3:?evidence dir}"
root="$(cd "$(dirname "$0")/../.." && pwd)"
api="http://127.0.0.1:3000"
mkdir -p "$out"

( cd "$root/backend" && exec npm run -s dev:local ) >"$out/backend.log" 2>&1 &
backend=$!
trap 'kill "$backend" 2>/dev/null || true' EXIT
curl -fsS --retry 30 --retry-delay 1 --retry-connrefused -o /dev/null "$api/health"

xcrun simctl bootstatus "$udid" -b
xcrun simctl install "$udid" "$app"

status=0
for flow in signin signup; do
  # Throwaway account: it exists only in this backend's memory.
  email="ios$RANDOM$RANDOM@pawmate.test"
  password="Aa1!$(openssl rand -hex 6)"
  echo "::add-mask::$password"
  if [[ "$flow" == signin ]]; then
    printf '{"email":"%s","password":"%s"}' "$email" "$password" |
      curl -fsS -o /dev/null -H 'content-type: application/json' --data-binary @- "$api/auth/register"
  fi
  result=pass
  maestro --device "$udid" test --no-ansi \
    -e APP_ID=com.pawmate.pawmateMobile -e EMAIL="$email" -e PASSWORD="$password" \
    --test-output-dir "$out/$flow" \
    "$root/mobile/.maestro/$flow.yaml" || result=FAIL
  xcrun simctl io "$udid" screenshot "$out/$flow-last-screen.png" || true
  echo "$flow: $result" | tee -a "$out/summary.txt"
  [[ "$result" == pass ]] || status=1
done
exit "$status"
