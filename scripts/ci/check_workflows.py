"""Fail when a GitHub workflow drifts from the D142-T03 hardening policy.

Policy: every workflow declares top-level permissions, every third-party
action is pinned to a full commit SHA, checkout never persists the token,
and no workflow uses triggers that run fork code with secrets.
"""

import pathlib
import re
import sys

import yaml

WORKFLOW_DIR = pathlib.Path(__file__).resolve().parents[2] / ".github" / "workflows"
SHA_PIN = re.compile(r"^[^@\s]+@[0-9a-f]{40}$")
UNSAFE_TRIGGERS = {"pull_request_target", "workflow_run"}
WRITE_SCOPES_ALLOWED = {"security-events"}
# Provenance signing needs OIDC; keep it to the one job that attests.
JOB_WRITE_ALLOWED = {"supply-chain.yml": {"id-token", "attestations"}}


def triggers_of(doc):
    # PyYAML reads the bare key `on` as boolean True.
    raw = doc.get("on", doc.get(True, {}))
    if isinstance(raw, str):
        return {raw}
    if isinstance(raw, list):
        return set(raw)
    return set(raw or {})


def check_permissions(name, scope, perms, errors, extra=frozenset()):
    if perms is None:
        return
    if isinstance(perms, str):
        if perms != "read-all":
            errors.append(f"{name}: {scope} permissions '{perms}' is broader than read")
        return
    for key, value in perms.items():
        if value == "write" and key not in WRITE_SCOPES_ALLOWED | extra:
            errors.append(f"{name}: {scope} grants {key}: write")


def check_steps(name, job_id, steps, errors):
    for step in steps or []:
        uses = step.get("uses")
        if not uses or uses.startswith("./"):
            continue
        if not SHA_PIN.match(uses):
            errors.append(f"{name}: job {job_id} uses '{uses}' without a commit SHA")
        if uses.startswith("actions/checkout@"):
            if (step.get("with") or {}).get("persist-credentials") is not False:
                errors.append(f"{name}: job {job_id} checkout must set persist-credentials: false")


def check_file(path):
    errors = []
    doc = yaml.safe_load(path.read_text(encoding="utf-8"))
    name = path.name
    unsafe = triggers_of(doc) & UNSAFE_TRIGGERS
    if unsafe:
        errors.append(f"{name}: unsafe trigger {sorted(unsafe)}")
    if "permissions" not in doc:
        errors.append(f"{name}: missing top-level permissions")
    check_permissions(name, "top-level", doc.get("permissions"), errors)
    for job_id, job in (doc.get("jobs") or {}).items():
        check_permissions(name, f"job {job_id}", job.get("permissions"), errors, JOB_WRITE_ALLOWED.get(name, frozenset()))
        check_steps(name, job_id, job.get("steps"), errors)
    return errors


def main(argv):
    paths = [pathlib.Path(p) for p in argv] or sorted(WORKFLOW_DIR.glob("*.y*ml"))
    errors = [e for p in paths for e in check_file(p)]
    for error in errors:
        print(f"::error::{error}")
    print(f"checked {len(paths)} workflow file(s), {len(errors)} problem(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
