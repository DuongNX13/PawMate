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

# Flutter may uninstall the test app; without the container only the in-app
# report exists, and the summary must say so instead of claiming a host proof.
if ! DATA_DIR="$(xcrun simctl get_app_container "${DEVICE_UDID}" "${BUNDLE_ID}" data 2>/dev/null)"; then
  echo "host_proof=unavailable (app container removed after the test)" \
    | tee "${PROOF_DIR}/host-proof-summary.txt"
  exit 0
fi

(cd "${DATA_DIR}" && find . -type f | sort) > "${PROOF_DIR}/sandbox-files-after-logout.txt"
TEMP_FILES="$( (cd "${DATA_DIR}" && find tmp Library/Caches -type f 2>/dev/null) | wc -l | tr -d ' ')"
PREFS_PLIST="${DATA_DIR}/Library/Preferences/${BUNDLE_ID}.plist"
if [ -f "${PREFS_PLIST}" ]; then
  plutil -p "${PREFS_PLIST}" > "${PROOF_DIR}/preferences-after-logout.txt"
else
  echo "no preferences plist" > "${PROOF_DIR}/preferences-after-logout.txt"
fi
TOKEN_KEYS="$(grep -ciE 'accessToken|refreshToken' "${PROOF_DIR}/preferences-after-logout.txt" || true)"

{
  echo "host_proof=available"
  echo "temp_files_after_logout=${TEMP_FILES}"
  echo "token_keys_in_preferences=${TOKEN_KEYS}"
} | tee "${PROOF_DIR}/host-proof-summary.txt"

test "${TEMP_FILES}" = "0"
test "${TOKEN_KEYS}" = "0"
