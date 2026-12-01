#!/bin/sh
# Prepared on Windows; NOT executed, NOT macOS syntax/runtime acceptance.
# Requires a user-selected booted simulator UUID; no boot/install/settings writes.
set -eu
if [ "$#" -ne 1 ]; then
  printf '%s\n' 'Usage: prepare-ios-device.sh <booted-simulator-UUID>' >&2
  exit 2
fi
case "$1" in *[!A-Fa-f0-9-]*|'') printf '%s\n' 'Invalid simulator UUID' >&2; exit 2;; esac
command -v xcrun >/dev/null
command -v python3 >/dev/null
python3 - "$1" <<'PY'
import subprocess
import sys

commands = [
    ['xcrun', '--version'],
    ['xcrun', 'simctl', 'list', 'devices', 'booted'],
    ['xcrun', 'simctl', 'getenv', sys.argv[1], 'SIMULATOR_MODEL_IDENTIFIER'],
]
for command in commands:
    try:
        subprocess.run(command, check=True, timeout=10)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
PY
printf '%s\n' 'READ_ONLY_PREFLIGHT_ONLY: no compile, render, VoiceOver or gesture acceptance'
