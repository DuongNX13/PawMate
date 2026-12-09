#!/usr/bin/env bash
# Install a pinned Flutter SDK on a Linux runner and verify the archive hash
# against Google's release manifest. Replaces subosito/flutter-action, which
# calls actions/cache by tag and is rejected once the repo requires SHA pins.
set -euo pipefail

version="${1:?usage: install_flutter.sh <version>}"
base="https://storage.googleapis.com/flutter_infra_release/releases"
dest="${RUNNER_TOOL_CACHE:-$HOME}/flutter-${version}"

manifest="$(curl -fsSL "${base}/releases_linux.json")"
entry="$(jq -er --arg v "$version" \
  '[.releases[] | select(.version == $v and .channel == "stable")][0] | "\(.archive) \(.sha256)"' \
  <<<"$manifest")"
archive="${entry% *}"
expected="${entry#* }"

curl -fsSL -o /tmp/flutter.tar.xz "${base}/${archive}"
actual="$(sha256sum /tmp/flutter.tar.xz | cut -d' ' -f1)"
if [[ "$actual" != "$expected" ]]; then
  echo "::error::Flutter ${version} archive sha256 ${actual} does not match manifest ${expected}"
  exit 1
fi

mkdir -p "$dest"
tar -xJf /tmp/flutter.tar.xz -C "$dest"
rm /tmp/flutter.tar.xz
git config --global --add safe.directory "$dest/flutter"
echo "$dest/flutter/bin" >> "$GITHUB_PATH"
echo "Flutter ${version} installed, sha256 ${actual}"
