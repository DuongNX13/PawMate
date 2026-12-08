#!/usr/bin/env bash
# Day 141 iOS storage proof: runs the on-simulator storage test, then reads the
# app sandbox from the host so the proof does not rely on the app's own report.
set -euo pipefail

BUNDLE_ID="com.pawmate.pawmateMobile"
ROOT_DIR="${CM_BUILD_DIR:-$(pwd)}"
PROOF_DIR="${ROOT_DIR}/output-evidence/day141-ios"
TEST_FILE="integration_test/day141_ios_storage_test.dart"

: "${D141_TEST_EMAIL:?Set D141_TEST_EMAIL in the Codemagic group day141_test_account}"
: "${D141_TEST_PASSWORD:?Set D141_TEST_PASSWORD in the Codemagic group day141_test_account}"
: "${PAWMATE_API_BASE_URL:?PAWMATE_API_BASE_URL is required}"

mkdir -p "${PROOF_DIR}"

DEVICE_INFO="$(python3 "${ROOT_DIR}/scripts/ci/pick-ios-simulator.py")"
printf '%s\n' "${DEVICE_INFO}" > "${PROOF_DIR}/simulator-device.json"
DEVICE_UDID="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["udid"])' <<<"${DEVICE_INFO}")"

xcrun simctl boot "${DEVICE_UDID}" 2>/dev/null || true
xcrun simctl bootstatus "${DEVICE_UDID}" -b

# Flutter uninstalls the test app when the run ends, so the sandbox has to be
# read while the test holds the app open after logout (it writes this marker).
snapshot_sandbox() {
  local data_dir="$1"
  (cd "${data_dir}" && find . -type f | sort) > "${PROOF_DIR}/sandbox-files-after-logout.txt"
  local tmp_files caches_files token_keys prefs
  tmp_files="$( (cd "${data_dir}" && find tmp -type f 2>/dev/null) | wc -l | tr -d ' ')"
  caches_files="$( (cd "${data_dir}" && find Library/Caches -type f 2>/dev/null) | wc -l | tr -d ' ')"
  prefs="${data_dir}/Library/Preferences/${BUNDLE_ID}.plist"
  if [ -f "${prefs}" ]; then
    plutil -p "${prefs}" > "${PROOF_DIR}/preferences-after-logout.txt"
  else
    echo "no preferences plist" > "${PROOF_DIR}/preferences-after-logout.txt"
  fi
  token_keys="$(grep -ciE 'accessToken|refreshToken' "${PROOF_DIR}/preferences-after-logout.txt" || true)"
  {
    echo "host_proof=available"
    echo "tmp_files_after_logout=${tmp_files}"
    echo "caches_files_after_logout=${caches_files}"
    echo "token_keys_in_preferences=${token_keys}"
  } > "${PROOF_DIR}/host-proof-summary.txt"
}

watch_sandbox() {
  local data_dir
  while true; do
    if data_dir="$(xcrun simctl get_app_container "${DEVICE_UDID}" "${BUNDLE_ID}" data 2>/dev/null)"       && [ "$(cat "${data_dir}/Documents/d141-phase.txt" 2>/dev/null)" = "after-logout" ]; then
      snapshot_sandbox "${data_dir}"
      return 0
    fi
    sleep 0.5
  done
}

watch_sandbox &
WATCH_PID=$!
# A failed test exits early; the watcher must not outlive the step.
trap 'kill "${WATCH_PID}" 2>/dev/null || true' EXIT

cd "${ROOT_DIR}/mobile"
# Credentials go only into this throwaway test build, never into an artifact.
RAW_LOG="$(mktemp)"
set +e
flutter test "${TEST_FILE}" \
  -d "${DEVICE_UDID}" \
  --dart-define=PAWMATE_API_BASE_URL="${PAWMATE_API_BASE_URL}" \
  --dart-define=D141_TEST_EMAIL="${D141_TEST_EMAIL}" \
  --dart-define=D141_TEST_PASSWORD="${D141_TEST_PASSWORD}" \
  > "${RAW_LOG}" 2>&1
TEST_STATUS=$?
set -e
# The log becomes a build artifact, so an error that echoes the request must
# not carry the test account into it.
python3 - "${RAW_LOG}" "${PROOF_DIR}/flutter-test.log" <<'PY'
import os
import sys

text = open(sys.argv[1], encoding="utf-8", errors="replace").read()
for name in ("D141_TEST_PASSWORD", "D141_TEST_EMAIL"):
    text = text.replace(os.environ[name], f"<{name}>")
open(sys.argv[2], "w", encoding="utf-8").write(text)
PY
rm -f "${RAW_LOG}"
tail -n 40 "${PROOF_DIR}/flutter-test.log"
test "${TEST_STATUS}" = "0"

grep -o 'D141_REPORT {.*}' "${PROOF_DIR}/flutter-test.log" \
  | sed 's/^D141_REPORT //' > "${PROOF_DIR}/in-app-report.json"
test -s "${PROOF_DIR}/in-app-report.json"

kill "${WATCH_PID}" 2>/dev/null || true
wait "${WATCH_PID}" 2>/dev/null || true

if [ ! -s "${PROOF_DIR}/host-proof-summary.txt" ]; then
  echo "host_proof=unavailable (marker never seen in the app container)"     | tee "${PROOF_DIR}/host-proof-summary.txt"
  exit 1
fi
cat "${PROOF_DIR}/host-proof-summary.txt"
grep -qx "tmp_files_after_logout=0" "${PROOF_DIR}/host-proof-summary.txt"
grep -qx "token_keys_in_preferences=0" "${PROOF_DIR}/host-proof-summary.txt"
