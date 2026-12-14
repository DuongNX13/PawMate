#!/usr/bin/env python3
"""Reject a release security acceptance pack unless every required proof holds.

Usage: check_acceptance.py <pack.json> <observed.json> [--today YYYY-MM-DD]
`observed.json` comes from collect_acceptance.py: the pack states claims, the
collector states what GitHub and the files on disk really say.
The script cannot tell whether a named person really signed; it only checks
that each role signed this exact source.
"""
import datetime
import json
import pathlib
import re
import sys

POLICY_FILE = pathlib.Path(__file__).with_name("acceptance_policy.json")
FULL_SHA = re.compile(r"[0-9a-f]{40}")
SEVERITIES = {"low", "medium", "high", "critical"}
RISK_FIELDS = ("id", "severity", "owner", "expires", "approved_by", "reason")


def parse_date(value):
    try:
        return datetime.date.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def check_source(policy, pack, observed):
    source, release = pack.get("source_sha") or "", observed.get("release_sha")
    if not FULL_SHA.fullmatch(source):
        return ["source_sha must be a full commit hash"]
    if source == release:
        return []
    changed = observed.get("changed_paths")
    if not release or changed is None:
        return ["stale source: the difference to the release commit is unknown"]
    allowed = tuple(policy["no_impact_paths"])
    impact = [p for p in changed if not p.startswith(allowed)]
    return [f"stale source: {len(impact)} changed path(s) since {source[:7]}, e.g. {impact[0]}"] if impact else []


def check_cases(name, rule, claim, seen):
    if "artifact" not in rule:
        return []
    errors = []
    digest = claim.get("digest")
    if not digest or digest != seen.get("digest") or seen.get("artifact") != rule["artifact"]:
        errors.append(f"{name}: wrong hash for {rule['artifact']}")
    if seen.get("failed") != 0:
        errors.append(f"{name}: {seen.get('failed')} failed case(s)")
    if (seen.get("passed") or 0) < rule["min_cases"]:
        errors.append(f"{name}: {seen.get('passed')} passed cases, need {rule['min_cases']}")
    return errors


def check_control(name, rule, pack, observed):
    claim = pack.get("runs", {}).get(name)
    if not claim:
        return [f"{name}: missing from the pack"]
    seen = observed.get("runs", {}).get(name)
    if not seen:
        return [f"{name}: run not observed"]
    errors = []
    if seen.get("head_sha") != pack.get("source_sha"):
        errors.append(f"{name}: ran on {seen.get('head_sha')}, not the accepted source")
    if seen.get("workflow") != rule["workflow"]:
        errors.append(f"{name}: wrong workflow {seen.get('workflow')}")
    if (seen.get("status"), seen.get("conclusion")) != ("completed", "success"):
        errors.append(f"{name}: not successful ({seen.get('status')}, {seen.get('conclusion')})")
    return errors + check_cases(name, rule, claim, seen)


def check_risk(policy, entry, today):
    label = f"risk {entry.get('id', '?')}"
    missing = [f for f in RISK_FIELDS if not str(entry.get(f) or "").strip()]
    if missing:
        return [f"{label}: missing {missing}"]
    severity, expires = entry["severity"].lower(), parse_date(entry["expires"])
    errors = []
    if severity not in SEVERITIES:
        errors.append(f"{label}: unknown severity {severity}")
    if severity in policy["blocking_severities"]:
        errors.append(f"{label}: {severity} cannot be accepted")
    if entry.get("status") != "accepted":
        errors.append(f"{label}: not accepted")
    if expires is None:
        errors.append(f"{label}: bad date {entry['expires']}")
    elif expires < today:
        errors.append(f"{label}: expired on {entry['expires']}")
    return errors


def check_platform(name, pack, observed, accepted_risks):
    proof = pack.get("platforms", {}).get(name)
    if not proof:
        return [f"{name}: missing platform evidence"]
    if "waiver" in proof:
        ok = proof["waiver"] in accepted_risks
        return [] if ok else [f"{name}: waiver {proof['waiver']} has no valid accepted risk"]
    digest = proof.get("sha256")
    if not digest or digest != observed.get("files", {}).get(proof.get("path")):
        return [f"{name}: wrong hash for {proof.get('path')}"]
    return []


def check_approval(role, pack, today):
    entry = next((a for a in pack.get("approvals", []) if a.get("role") == role), None)
    if entry is None:
        return [f"{role}: missing approval"]
    errors = []
    if not str(entry.get("name") or "").strip():
        errors.append(f"{role}: approval has no name")
    if entry.get("source_sha") != pack.get("source_sha"):
        errors.append(f"{role}: approval is for another source")
    signed = parse_date(entry.get("date"))
    if signed is None or signed > today:
        errors.append(f"{role}: bad approval date {entry.get('date')}")
    return errors


def evaluate(policy, pack, observed, today):
    """Return every reason to reject the pack; an empty list means accepted."""
    errors = [f"collector: {e}" for e in observed.get("errors", ["no error report, treat as failed"])]
    errors += check_source(policy, pack, observed)
    for name, rule in policy["controls"].items():
        errors += check_control(name, rule, pack, observed)
    if not isinstance(pack.get("risks"), list):
        errors.append("risks: the pack must list residual risks, even when empty")
    accepted = set()
    for entry in pack.get("risks") or []:
        found = check_risk(policy, entry, today)
        errors += found
        if not found:
            accepted.add(entry["id"])
    for name in policy["platforms"]:
        errors += check_platform(name, pack, observed, accepted)
    for role in policy["approver_roles"]:
        errors += check_approval(role, pack, today)
    return errors


def load(path):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))


def main(argv):
    today = datetime.date.today()
    if "--today" in argv:
        today = datetime.date.fromisoformat(argv[argv.index("--today") + 1])
    errors = evaluate(load(POLICY_FILE), load(argv[1]), load(argv[2]), today)
    for line in errors:
        print(f"::error::{line}")
    print("ACCEPTED" if not errors else f"REJECTED: {len(errors)} reason(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
