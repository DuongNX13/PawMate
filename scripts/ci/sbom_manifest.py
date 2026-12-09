"""Bind build inputs, SBOMs and the backend image into one hash manifest.

build:  python sbom_manifest.py build  <out_dir> <image_id>
verify: python sbom_manifest.py verify <manifest.json>

verify recomputes every recorded hash so a lockfile or SBOM swapped after
the run is rejected. Both modes refuse SBOMs that carry credential-looking
strings, because SBOMs are uploaded as public artifacts on this repo.
"""

import hashlib
import json
import os
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
INPUTS = [
    "backend/package.json",
    "backend/package-lock.json",
    "backend/Dockerfile",
    "mobile/pubspec.yaml",
    "mobile/pubspec.lock",
]
SBOMS = {
    "backend": "sbom-backend.cdx.json",
    "mobile": "sbom-mobile.cdx.json",
    "backend-image": "sbom-backend-image.cdx.json",
}
CREDENTIAL_PATTERNS = [
    re.compile(r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}"),
    re.compile(r"[a-z]+://[^\s\"/:@]+:[^\s\"/@]+@"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"\b(sk_live|ghp|gho|github_pat|xox[bp])_[A-Za-z0-9_]{10,}"),
]


def sha256(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def credential_hits(path):
    text = pathlib.Path(path).read_text(encoding="utf-8", errors="replace")
    return [p.pattern for p in CREDENTIAL_PATTERNS if p.search(text)]


def component_count(path):
    return len(json.loads(pathlib.Path(path).read_text(encoding="utf-8")).get("components", []))


def build(out_dir, image_id):
    out = pathlib.Path(out_dir)
    problems = []
    sboms = {}
    for key, name in SBOMS.items():
        path = out / name
        hits = credential_hits(path)
        if hits:
            problems.append(f"{name} matches credential pattern(s) {hits}")
        sboms[key] = {"file": name, "sha256": sha256(path), "components": component_count(path)}
    manifest = {
        "schema": "pawmate-sbom-manifest/1",
        "commit": os.environ.get("GITHUB_SHA", "local"),
        "run": f"{os.environ.get('GITHUB_RUN_ID', 'local')}/{os.environ.get('GITHUB_RUN_ATTEMPT', '0')}",
        "runner": {
            "os": os.environ.get("ImageOS", "local"),
            "image_version": os.environ.get("ImageVersion", "local"),
        },
        "tools": {"syft": os.environ.get("SYFT_VERSION", "unknown")},
        "inputs": {p: sha256(REPO / p) for p in INPUTS},
        "backend_image_id": image_id,
        "sboms": sboms,
    }
    (out / "sbom-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    rows = [f"| {k} | {v['components']} | `{v['sha256'][:16]}` |" for k, v in sboms.items()]
    summary = ["### SBOM", "", "| Artifact | Components | sha256 |", "|---|---|---|", *rows, ""]
    (out.parent / "sbom-summary.md").write_text("\n".join(summary), encoding="utf-8")
    return problems


def verify(manifest_path):
    manifest_path = pathlib.Path(manifest_path)
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    problems = []
    for rel, digest in manifest["inputs"].items():
        if sha256(REPO / rel) != digest:
            problems.append(f"input {rel} does not match the manifest")
    for key, entry in manifest["sboms"].items():
        path = manifest_path.parent / entry["file"]
        if sha256(path) != entry["sha256"]:
            problems.append(f"sbom {key} does not match the manifest")
        hits = credential_hits(path)
        if hits:
            problems.append(f"sbom {key} matches credential pattern(s) {hits}")
    return problems


def main(argv):
    if len(argv) == 3 and argv[0] == "build":
        problems = build(argv[1], argv[2])
    elif len(argv) == 2 and argv[0] == "verify":
        problems = verify(argv[1])
    else:
        print(__doc__)
        return 2
    for problem in problems:
        print(f"::error::{problem}")
    print(f"{argv[0]}: {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
