#!/usr/bin/env python3
"""CodeQL canary oracle: bad.js must raise command injection, clean.js nothing."""
import json
import pathlib
import sys

EXPECTED_RULE = "js/command-line-injection"


def results(sarif_dir):
    for path in pathlib.Path(sarif_dir).glob("*.sarif"):
        for run in json.loads(path.read_text(encoding="utf-8")).get("runs", []):
            for res in run.get("results", []):
                loc = res["locations"][0]["physicalLocation"]["artifactLocation"]["uri"]
                yield res.get("ruleId", ""), pathlib.Path(loc).name


def main(sarif_dir):
    found = list(results(sarif_dir))
    print("sarif files:", len(list(pathlib.Path(sarif_dir).glob("*.sarif"))), "results:", found)
    errors = []
    if (EXPECTED_RULE, "bad.js") not in found:
        errors.append(f"{EXPECTED_RULE} not reported in bad.js")
    if any(name == "clean.js" for _, name in found):
        errors.append("clean.js produced alerts")
    for line in errors:
        print(f"::error::{line}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
