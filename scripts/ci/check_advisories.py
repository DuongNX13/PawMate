#!/usr/bin/env python3
"""Fail unless every npm advisory is fixed or covered by an unexpired exception.

Usage: check_advisories.py <full-audit.json> <prod-audit.json> <exceptions.json> [--today YYYY-MM-DD]
The audit files are `npm audit --json` output with and without `--omit=dev`.
"""
import datetime
import json
import sys

BLOCKING_PROD = {"high", "critical"}
REQUIRED_FIELDS = ("id", "package", "severity", "scope", "owner", "expires", "reason")


def advisories(audit):
    found = {}
    for name, vuln in audit.get("vulnerabilities", {}).items():
        for via in vuln.get("via", []):
            if isinstance(via, dict):
                ghsa = via.get("url", "").rsplit("/", 1)[-1]
                found[ghsa] = {"package": name, "severity": via.get("severity", "")}
    return found


def parse_exceptions(raw, today):
    errors, valid = [], {}
    for entry in raw.get("exceptions", []):
        missing = [f for f in REQUIRED_FIELDS if not entry.get(f)]
        if missing:
            errors.append(f"exception {entry.get('id', '?')} missing {missing}")
            continue
        expires = datetime.date.fromisoformat(entry["expires"])
        if expires < today:
            errors.append(f"exception {entry['id']} expired on {entry['expires']}")
            continue
        valid[entry["id"]] = entry
    return errors, valid


def main(argv):
    today = datetime.date.today()
    if "--today" in argv:
        today = datetime.date.fromisoformat(argv[argv.index("--today") + 1])
    full, prod, exc = (json.load(open(p, encoding="utf-8")) for p in argv[1:4])
    errors, valid = parse_exceptions(exc, today)
    prod_ids = advisories(prod)
    for ghsa, info in advisories(full).items():
        if ghsa in prod_ids and info["severity"] in BLOCKING_PROD:
            errors.append(f"{ghsa} ({info['package']}, {info['severity']}) is in production deps; must be fixed")
        elif ghsa not in valid:
            errors.append(f"{ghsa} ({info['package']}, {info['severity']}) has no unexpired exception")
    for line in errors:
        print(f"::error::{line}")
    print(f"advisories checked: {len(advisories(full))}, exceptions valid: {len(valid)}, errors: {len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
