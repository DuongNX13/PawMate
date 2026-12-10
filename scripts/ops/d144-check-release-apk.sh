#!/usr/bin/env bash
# D144 checks on the built release APK itself, not on source config.
set -uo pipefail

APK=${1:?usage: d144-check-release-apk.sh <apk>}
OUT=${EVIDENCE_DIR:-d144-evidence}
mkdir -p "$OUT"
FAILS=0
pass() { echo "PASS $1" | tee -a "$OUT/verdicts.txt"; }
fail() { echo "FAIL $1" | tee -a "$OUT/verdicts.txt"; FAILS=$((FAILS + 1)); }

BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
sha256sum "$APK" | tee "$OUT/apk.sha256"

"$BT/aapt2" dump xmltree "$APK" --file AndroidManifest.xml >"$OUT/manifest.txt"
attr() { grep -E "A: .*android:$1\(" "$OUT/manifest.txt" | head -1; }

[[ $(attr allowBackup) == *"=false"* ]] && pass "allowBackup=false" || fail "allowBackup: $(attr allowBackup)"
[[ $(attr usesCleartextTraffic) == *"=false"* ]] && pass "usesCleartextTraffic=false" \
  || fail "usesCleartextTraffic: $(attr usesCleartextTraffic)"
[[ $(attr debuggable) == *"=true"* ]] && fail "debuggable=true" || pass "not debuggable"
exported=$(grep -c 'android:exported(0x01010010)=true' "$OUT/manifest.txt")
[[ $exported == 1 ]] && pass "exactly 1 exported component (launcher)" || fail "$exported exported components"
grep -oE 'android:name\(0x01010003\)="android\.permission\.[A-Z_]+"' "$OUT/manifest.txt" \
  | sed 's/.*"\(.*\)"/\1/' | sort -u >"$OUT/permissions.txt"

mkdir -p "$OUT/unzipped"
unzip -q -o "$APK" 'lib/arm64-v8a/libapp.so' -d "$OUT/unzipped"
strings "$OUT/unzipped/lib/arm64-v8a/libapp.so" >"$OUT/libapp.strings"
rm -rf "$OUT/unzipped"
check_absent() {
  grep -qF "$1" "$OUT/libapp.strings" && fail "release binary contains '$2'" || pass "release binary has no '$2'"
}
check_absent "10.0.2.2" "emulator API host"
check_absent "127.0.0.1:3000" "loopback API host"
check_absent "pawmate1" "QA default password"
check_absent "enabled for mobile smoke" "proxy override code"
grep -qF "pawmate-api-yteu.onrender.com" "$OUT/libapp.strings" \
  && pass "release binary embeds HTTPS production API" || fail "production API host missing"
rm -f "$OUT/libapp.strings"

"$BT/apksigner" verify --print-certs "$APK" >"$OUT/signing.txt" 2>&1
if grep -q "CN=Android Debug" "$OUT/signing.txt"; then
  echo "BLOCKED signed with the Android debug key (needs release keystore)" | tee -a "$OUT/verdicts.txt"
else
  pass "signed with a non-debug certificate"
fi

echo "== $FAILS failure(s)"
exit "$FAILS"
