"""Print the newest available iPhone simulator as JSON (name, udid, runtime)."""
import json
import re
import subprocess

payload = json.loads(
    subprocess.check_output(
        ["xcrun", "simctl", "list", "devices", "available", "--json"],
        text=True,
    )
)
candidates = []
for runtime, devices in payload.get("devices", {}).items():
    match = re.search(r"\.iOS-(\d+)(?:-(\d+))?", runtime)
    version = tuple(int(part or 0) for part in match.groups()) if match else (0, 0)
    for device in devices:
        if device.get("isAvailable") and str(device.get("name", "")).startswith("iPhone"):
            candidates.append((version, device["name"], device["udid"]))
if not candidates:
    raise SystemExit("No available iPhone simulator found")
version, name, udid = sorted(candidates, reverse=True)[0]
print(json.dumps({"runtime_version": version, "name": name, "udid": udid}))
