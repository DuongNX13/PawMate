#!/usr/bin/env python3
"""Encrypted backup of Supabase Storage files to the private backup repo.

  storage_backup.py backup            store a snapshot if any file changed
  storage_backup.py restore <dir>     upload an unpacked snapshot to STORAGE_URL

Each snapshot is an orphan branch photos/<UTC time>-<content hash>. Nothing is
stored when the newest snapshot has the same hash. Workflow logs are public, so
only counts are printed, never file names. Standard library only.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

PAGE = 1000
ATTEMPTS = 3
MAX_BYTES = 95 * 1024 * 1024  # GitHub rejects files over 100 MB
STAMP_FORMAT = "%Y%m%dT%H%M%SZ"
BRANCH_RE = re.compile(r"refs/heads/(photos/(\d{8}T\d{6}Z)-([0-9a-f]{16}))$")
BUCKET_SETTINGS = ("public", "file_size_limit", "allowed_mime_types")


class BackupError(Exception):
    """Expected failure; its message is safe for a public log."""


def setting(name):
    value = os.environ.get(name, "").strip()
    if not value:
        raise BackupError(f"missing required setting: {name}")
    return value


class Storage:
    def __init__(self, url, key):
        self.url = url.rstrip("/")
        self.headers = {"apikey": key, "User-Agent": "storage-backup"}
        if key.count(".") == 2:  # legacy JWT key; new sb_secret_ keys use apikey only
            self.headers["Authorization"] = f"Bearer {key}"

    def call(self, path, data=None, headers=None, method=None):
        request = urllib.request.Request(
            self.url + path, data=data, method=method, headers={**self.headers, **(headers or {})})
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            raise BackupError(f"storage answered HTTP {error.code}") from None
        except OSError:
            raise BackupError("storage is unreachable") from None

    def post(self, path, body):
        return self.call(path, json.dumps(body).encode(), {"Content-Type": "application/json"})

    def buckets(self):
        return json.loads(self.call("/bucket"))

    def files(self, bucket, prefix=""):
        offset = 0
        while True:
            page = json.loads(self.post(f"/object/list/{quote(bucket)}", {
                "prefix": prefix, "limit": PAGE, "offset": offset,
                "sortBy": {"column": "name", "order": "asc"}}))
            for item in page:
                path = f"{prefix}{item['name']}"
                if item.get("id") is None:  # a folder
                    yield from self.files(bucket, f"{path}/")
                else:
                    yield path, item.get("metadata") or {}
            if len(page) < PAGE:
                return
            offset += PAGE

    def download(self, bucket, path):
        return self.call(f"/object/authenticated/{quote(bucket)}/{quote(path)}")

    def upload(self, bucket, path, data, mime):
        self.call(f"/object/{quote(bucket)}/{quote(path)}", data,
                  {"Content-Type": mime, "x-upsert": "true"})


def quote(value):
    return urllib.parse.quote(value, safe="/")


def git(*args, cwd=None):
    result = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=False)
    if result.returncode:
        raise BackupError(f"git {args[0]} failed")
    return result.stdout


def snapshots(remote):
    """Stored snapshots as (branch, stamp, hash), oldest first."""
    heads = git("ls-remote", "--heads", remote, "refs/heads/photos/*")
    return sorted(m.groups() for m in map(BRANCH_RE.search, heads.splitlines()) if m)


def expired(stored, cutoff):
    """A snapshot expires once it has been out of date for the whole keep period.

    The newest always stays. Counting from when it was replaced, not created,
    keeps a file recoverable after a deletion yet does not hold it forever.
    """
    return [old[0] for old, newer in zip(stored, stored[1:]) if newer[1] < cutoff]


def list_storage(storage):
    buckets, files = [], []
    for bucket in sorted(storage.buckets(), key=lambda b: b["id"]):
        buckets.append({"id": bucket["id"], **{k: bucket.get(k) for k in BUCKET_SETTINGS}})
        for path, meta in storage.files(bucket["id"]):
            files.append({"bucket": bucket["id"], "path": path, "size": meta.get("size"),
                          "etag": meta.get("eTag"), "mime": meta.get("mimetype")})
    return {"buckets": buckets, "files": files}


def build_snapshot(storage, listing, folder):
    """Download every file into folder under its hash, plus a manifest."""
    (folder / "files").mkdir(parents=True)
    entries, total = [], 0
    for item in listing["files"]:
        data = storage.download(item["bucket"], item["path"])
        if item["size"] is not None and len(data) != item["size"]:
            raise BackupError("a downloaded file has the wrong size")
        total += len(data)
        if total > MAX_BYTES:
            raise BackupError("photos exceed the 95 MB limit; move them to object storage")
        digest = hashlib.sha256(data).hexdigest()
        (folder / "files" / digest).write_bytes(data)
        entries.append({**item, "sha256": digest})
    manifest = {"buckets": listing["buckets"], "files": entries}
    (folder / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")


def store(folder, work, remote, recipient, branch):
    repo = work / "repo"
    repo.mkdir()
    plain = work / "photos.tar"
    with tarfile.open(plain, "w") as tar:
        tar.add(folder, arcname=".")
    sealed = repo / "photos.tar.age"
    if subprocess.run(["age", "-r", recipient, "-o", sealed, plain], check=False).returncode:
        raise BackupError("encryption failed")
    if sealed.stat().st_size > MAX_BYTES:
        raise BackupError("photos exceed the 95 MB limit; move them to object storage")
    digest = hashlib.sha256(sealed.read_bytes()).hexdigest()
    (repo / "photos.tar.age.sha256").write_text(f"{digest}  photos.tar.age\n", encoding="utf-8")
    git("init", "-q", cwd=repo)
    git("add", ".", cwd=repo)
    git("-c", "user.name=pawmate-backup", "-c", "user.email=backup@localhost",
        "commit", "-qm", branch, cwd=repo)
    git("push", "-q", remote, f"HEAD:refs/heads/{branch}", cwd=repo)


def snapshot_once(storage, remote, recipient):
    listing = list_storage(storage)
    content = hashlib.sha256(json.dumps(listing, sort_keys=True).encode()).hexdigest()[:16]
    stored = snapshots(remote)
    if stored and stored[-1][2] == content:
        print(f"photos unchanged: {len(listing['files'])} files, newest snapshot is current")
        return
    branch = f"photos/{datetime.now(timezone.utc).strftime(STAMP_FORMAT)}-{content}"
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        build_snapshot(storage, listing, work / "snapshot")
        store(work / "snapshot", work, remote, recipient, branch)
    print(f"stored: {branch} ({len(listing['files'])} files, {len(listing['buckets'])} buckets)")


def backup():
    storage = Storage(setting("STORAGE_URL"), setting("STORAGE_KEY"))
    remote, recipient = setting("BACKUP_REMOTE"), setting("BACKUP_AGE_RECIPIENT")
    if not recipient.startswith("age1"):
        raise BackupError("BACKUP_AGE_RECIPIENT must be an age public key")
    keep_days = int(os.environ.get("BACKUP_KEEP_DAYS", "30"))
    # Users can add or delete files mid-run; start over with a fresh listing.
    for attempt in range(1, ATTEMPTS + 1):
        try:
            snapshot_once(storage, remote, recipient)
            break
        except BackupError:
            if attempt == ATTEMPTS:
                raise
            time.sleep(5 * attempt)
    cutoff = (datetime.now(timezone.utc) - timedelta(days=keep_days)).strftime(STAMP_FORMAT)
    for branch in expired(snapshots(remote), cutoff):
        git("push", "-q", remote, "--delete", f"refs/heads/{branch}")
        print(f"pruned: {branch}")


def restore(folder):
    storage = Storage(setting("STORAGE_URL"), setting("STORAGE_KEY"))
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    contents = {}
    for item in manifest["files"]:  # check everything before uploading anything
        if not re.fullmatch(r"[0-9a-f]{64}", item["sha256"]):
            raise BackupError("manifest is damaged")
        source = folder / "files" / item["sha256"]
        if not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest() != item["sha256"]:
            raise BackupError("a file is missing or damaged; nothing was uploaded")
        contents[item["sha256"]] = source
    existing = {bucket["id"] for bucket in storage.buckets()}
    for bucket in manifest["buckets"]:
        if bucket["id"] not in existing:
            storage.post("/bucket", {"id": bucket["id"], "name": bucket["id"],
                                     **{k: bucket[k] for k in BUCKET_SETTINGS if bucket[k] is not None}})
    for item in manifest["files"]:
        storage.upload(item["bucket"], item["path"], contents[item["sha256"]].read_bytes(),
                       item["mime"] or "application/octet-stream")
    print(f"restored: {len(manifest['files'])} files, {len(manifest['buckets'])} buckets")


def main(argv):
    try:
        if argv == ["backup"]:
            backup()
        elif len(argv) == 2 and argv[0] == "restore":
            restore(Path(argv[1]))
        else:
            print(__doc__, file=sys.stderr)
            return 2
    except BackupError as error:
        print(f"photo backup FAILED: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
