"""Fail when a required status check has no job that is guaranteed to run.

A required check that is renamed, deleted, skipped by `if:` or allowed to fail
with `continue-on-error` would either block every PR or report green without
doing the work. Matrix jobs are expanded by their `name` template.
"""

import pathlib
import re
import sys

import yaml

REPO = pathlib.Path(__file__).resolve().parents[2]


def expand_names(job_id, job):
    name = job.get("name", job_id)
    matrix = (job.get("strategy") or {}).get("matrix") or {}
    found = re.findall(r"\$\{\{\s*matrix\.(\w+)\s*\}\}", name)
    if not found:
        return [name]
    key = found[0]
    return [re.sub(r"\$\{\{\s*matrix\.\w+\s*\}\}", str(v), name) for v in matrix.get(key, [])]


def collect_jobs(workflow_dir):
    jobs = {}
    for path in sorted(pathlib.Path(workflow_dir).glob("*.y*ml")):
        doc = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        for job_id, job in (doc.get("jobs") or {}).items():
            for name in expand_names(job_id, job):
                jobs[name] = (path.name, job)
    return jobs


def check(required_file, workflow_dir):
    required = [
        line.strip()
        for line in pathlib.Path(required_file).read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.startswith("#")
    ]
    jobs = collect_jobs(workflow_dir)
    errors = []
    for name in required:
        if name not in jobs:
            errors.append(f"required check '{name}' has no job")
            continue
        file, job = jobs[name]
        if "if" in job:
            errors.append(f"required check '{name}' in {file} can be skipped by if:")
        if job.get("continue-on-error"):
            errors.append(f"required check '{name}' in {file} sets continue-on-error")
        for step in job.get("steps") or []:
            if step.get("continue-on-error"):
                errors.append(f"required check '{name}' in {file} has a step with continue-on-error")
    return errors


def main(argv):
    required_file = argv[0] if argv else REPO / "scripts/ci/required_checks.txt"
    workflow_dir = argv[1] if len(argv) > 1 else REPO / ".github/workflows"
    errors = check(required_file, workflow_dir)
    for error in errors:
        print(f"::error::{error}")
    print(f"required checks: {len(errors)} problem(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
