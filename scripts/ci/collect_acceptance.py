#!/usr/bin/env python3
"""Record what GitHub and the evidence files really say about an acceptance pack.

Usage: collect_acceptance.py <pack.json> <observed.json> --repo OWNER/NAME
           --release REF [--evidence-root DIR]
Needs an authenticated `gh` and a clone holding both commits. Every failure is
written to `errors`, which check_acceptance.py rejects.
"""
import argparse
import hashlib
import io
import json
import pathlib
import subprocess
import sys
import zipfile

POLICY_FILE = pathlib.Path(__file__).with_name("acceptance_policy.json")
TIMEOUT_SECONDS = 120


def run(*command):
    return subprocess.run(command, check=True, capture_output=True, timeout=TIMEOUT_SECONDS).stdout


def count_verdicts(archive):
    with zipfile.ZipFile(io.BytesIO(archive)) as bundle:
        lines = bundle.read("verdicts.txt").decode("utf-8").splitlines()
    cases = [line for line in lines if line.strip()]
    passed = sum(line.startswith("PASS ") for line in cases)
    return {"passed": passed, "failed": len(cases) - passed}


def observe_artifact(repo, run_id, name):
    listing = json.loads(run("gh", "api", f"repos/{repo}/actions/runs/{run_id}/artifacts?per_page=100"))
    matches = [a for a in listing["artifacts"] if a["name"] == name]
    if len(matches) != 1:
        raise ValueError(f"expected one artifact {name}, found {len(matches)}")
    archive = run("gh", "api", f"repos/{repo}/actions/artifacts/{matches[0]['id']}/zip")
    digest = "sha256:" + hashlib.sha256(archive).hexdigest()
    return {"artifact": name, "digest": digest, **count_verdicts(archive)}


def observe_run(repo, run_id, rule):
    info = json.loads(run("gh", "api", f"repos/{repo}/actions/runs/{int(run_id)}"))
    seen = {
        "head_sha": info["head_sha"],
        "workflow": info["path"],
        "status": info["status"],
        "conclusion": info["conclusion"],
    }
    return {**seen, **observe_artifact(repo, run_id, rule["artifact"])} if "artifact" in rule else seen


def collect(policy, pack, args):
    errors, runs, files = [], {}, {}

    def attempt(label, action):
        try:
            return action()
        except (subprocess.SubprocessError, OSError, ValueError, KeyError, TypeError, zipfile.BadZipFile) as error:
            errors.append(f"{label}: {type(error).__name__}: {error}")
            return None

    for name, claim in pack.get("runs", {}).items():
        rule = policy["controls"].get(name)
        if rule:
            runs[name] = attempt(name, lambda: observe_run(args.repo, claim["run_id"], rule))
    for name, proof in pack.get("platforms", {}).items():
        if "path" in proof:
            path = pathlib.Path(args.evidence_root) / proof["path"]
            files[proof["path"]] = attempt(name, lambda: hashlib.sha256(path.read_bytes()).hexdigest())
    release = attempt("release", lambda: run("git", "rev-parse", "--verify", f"{args.release}^{{commit}}").decode().strip())
    changed = attempt("delta", lambda: run(
        "git", "diff", "--name-only", "--no-renames", "-z", pack["source_sha"], release, "--").decode().split("\0")[:-1])
    return {"errors": errors, "release_sha": release, "changed_paths": changed, "runs": runs, "files": files}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pack")
    parser.add_argument("observed")
    parser.add_argument("--repo", required=True)
    parser.add_argument("--release", required=True)
    parser.add_argument("--evidence-root", default=".")
    args = parser.parse_args()
    policy = json.loads(POLICY_FILE.read_text(encoding="utf-8"))
    pack = json.loads(pathlib.Path(args.pack).read_text(encoding="utf-8"))
    observed = collect(policy, pack, args)
    pathlib.Path(args.observed).write_text(json.dumps(observed, indent=2) + "\n", encoding="utf-8")
    for line in observed["errors"]:
        print(f"::error::{line}")
    print(f"observed {len(observed['runs'])} run(s), {len(observed['errors'])} error(s)")
    return 1 if observed["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
