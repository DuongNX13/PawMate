#!/usr/bin/env bash
# D142-T05 gate self-test: each security gate must pass a clean fixture and
# fail a harmless bad one. Bad fixtures are generated at run time so the repo
# never holds a secret-shaped string or a vulnerable lockfile that Dependabot
# or the secret scan would pick up.
set -euo pipefail

repo="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures=0

expect() {
  local want="$1" label="$2"
  shift 2
  local got=0
  "$@" >"$work/last.log" 2>&1 || got=$?
  if { [[ "$want" == pass ]] && [[ $got -eq 0 ]]; } || { [[ "$want" == fail ]] && [[ $got -ne 0 ]]; }; then
    echo "ok   ${label} (exit ${got})"
  else
    echo "::error::${label}: expected ${want}, got exit ${got}"
    tail -n 20 "$work/last.log"
    failures=$((failures + 1))
  fi
}

install_gitleaks() {
  local version=8.30.1
  local sum=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
  local tgz="$work/gitleaks.tgz"
  curl -fsSL -o "$tgz" "https://github.com/gitleaks/gitleaks/releases/download/v${version}/gitleaks_${version}_linux_x64.tar.gz"
  echo "${sum}  ${tgz}" | sha256sum -c --quiet
  tar -xzf "$tgz" -C "$work" gitleaks
}

secret_fixtures() {
  mkdir -p "$work/secret-clean" "$work/secret-bad"
  echo 'DATABASE_URL=${DATABASE_URL}' >"$work/secret-clean/app.env.example"
  # Random token in GitHub PAT format: matches the rule, grants nothing.
  local token
  token="ghp_$(python3 -c 'import secrets,string;print("".join(secrets.choice(string.ascii_letters+string.digits) for _ in range(36)))')"
  echo "GITHUB_TOKEN=${token}" >"$work/secret-bad/leak.env"
}

vulnerable_fixture() {
  local dir="$1" ws_version="$2"
  mkdir -p "$dir"
  printf '{"name":"fixture","version":"1.0.0","private":true,"dependencies":{"ws":"%s"}}\n' "$ws_version" >"$dir/package.json"
  (cd "$dir" && npm install --package-lock-only --ignore-scripts --no-audit --no-fund >/dev/null)
}

audit_gate() {
  (cd "$1" && npm audit --omit=dev --audit-level=high)
}

workflow_fixtures() {
  mkdir -p "$work/wf-bad"
  cat >"$work/wf-bad/bad.yml" <<'YAML'
name: bad
on:
  pull_request_target:
permissions:
  contents: write
jobs:
  x:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
YAML
}

required_job_fixtures() {
  mkdir -p "$work/req-missing" "$work/req-skipped"
  cp "$repo"/.github/workflows/*.yml "$work/req-missing/"
  python3 - "$work/req-missing/ci.yml" <<'PY'
import sys, yaml
p = sys.argv[1]
d = yaml.safe_load(open(p))
d["jobs"].pop("secret-scan")
yaml.safe_dump(d, open(p, "w"))
PY
  cp "$repo"/.github/workflows/*.yml "$work/req-skipped/"
  python3 - "$work/req-skipped/ci.yml" <<'PY'
import sys, yaml
p = sys.argv[1]
d = yaml.safe_load(open(p))
d["jobs"]["backend-lint-test"]["if"] = "false"
yaml.safe_dump(d, open(p, "w"))
PY
}

sbom_fixtures() {
  local out="$work/sbom/sbom"
  mkdir -p "$out"
  for f in sbom-backend sbom-mobile sbom-backend-image; do
    echo '{"components":[{"name":"fixture"}]}' >"$out/$f.cdx.json"
  done
  python3 "$repo/scripts/ci/sbom_manifest.py" build "$out" sha256:fixture >/dev/null
  cp -r "$work/sbom" "$work/sbom-tampered"
  echo '{"components":[{"name":"swapped"}]}' >"$work/sbom-tampered/sbom/sbom-mobile.cdx.json"
}

advisory_fixtures() {
  local d="$work/adv"
  mkdir -p "$d"
  local vuln='{"vulnerabilities":{"pkg":{"via":[{"url":"https://github.com/advisories/GHSA-test-0000-0000","severity":"%s"}]}}}'
  printf "$vuln" moderate >"$d/full.json"
  printf "$vuln" high >"$d/full-high.json"
  echo '{"vulnerabilities":{}}' >"$d/prod-empty.json"
  cp "$d/full-high.json" "$d/prod-high.json"
  local entry='{"id":"GHSA-test-0000-0000","package":"pkg","severity":"moderate","scope":"dev","owner":"ci","expires":"%s","reason":"fixture"}'
  printf "{\"exceptions\":[$entry]}" 2099-12-31 >"$d/exc-valid.json"
  printf "{\"exceptions\":[$entry]}" 2000-01-01 >"$d/exc-expired.json"
  echo '{"exceptions":[]}' >"$d/exc-none.json"
}

install_gitleaks
secret_fixtures
expect pass "secret scan: clean fixture" "$work/gitleaks" dir --no-banner --redact "$work/secret-clean"
expect fail "secret scan: sentinel token" "$work/gitleaks" dir --no-banner --redact "$work/secret-bad"

vulnerable_fixture "$work/audit-clean" 8.23.1
vulnerable_fixture "$work/audit-bad" 8.21.0
expect pass "dependency audit: patched ws" audit_gate "$work/audit-clean"
expect fail "dependency audit: ws 8.21.0 (high)" audit_gate "$work/audit-bad"

advisory_fixtures
adv="$work/adv"
check_adv="$repo/scripts/ci/check_advisories.py"
expect pass "advisory exceptions: covered and unexpired" python3 "$check_adv" "$adv/full.json" "$adv/prod-empty.json" "$adv/exc-valid.json"
expect fail "advisory exceptions: exception expired" python3 "$check_adv" "$adv/full.json" "$adv/prod-empty.json" "$adv/exc-expired.json"
expect fail "advisory exceptions: advisory not listed" python3 "$check_adv" "$adv/full.json" "$adv/prod-empty.json" "$adv/exc-none.json"
expect fail "advisory exceptions: production high cannot be excepted" python3 "$check_adv" "$adv/full-high.json" "$adv/prod-high.json" "$adv/exc-valid.json"

workflow_fixtures
expect pass "workflow policy: repo workflows" python3 "$repo/scripts/ci/check_workflows.py"
expect fail "workflow policy: unpinned and over-privileged" python3 "$repo/scripts/ci/check_workflows.py" "$work/wf-bad/bad.yml"

required_job_fixtures
expect pass "required jobs: repo workflows" python3 "$repo/scripts/ci/check_required_jobs.py"
expect fail "required jobs: secret-scan removed" python3 "$repo/scripts/ci/check_required_jobs.py" "$repo/scripts/ci/required_checks.txt" "$work/req-missing"
expect fail "required jobs: backend skipped by if" python3 "$repo/scripts/ci/check_required_jobs.py" "$repo/scripts/ci/required_checks.txt" "$work/req-skipped"

sbom_fixtures
expect pass "sbom manifest: untouched" python3 "$repo/scripts/ci/sbom_manifest.py" verify "$work/sbom/sbom/sbom-manifest.json"
expect fail "sbom manifest: sbom swapped" python3 "$repo/scripts/ci/sbom_manifest.py" verify "$work/sbom-tampered/sbom/sbom-manifest.json"

acceptance_tests() {
  (cd "$repo/scripts/ci" && python3 -m unittest test_check_acceptance)
}
expect pass "acceptance pack: valid and defective packs" acceptance_tests

echo "gate self-test: ${failures} failure(s)"
exit "$failures"
