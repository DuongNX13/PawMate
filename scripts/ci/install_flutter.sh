#!/usr/bin/env bash
# Install a pinned Flutter SDK on a Linux or Apple silicon runner and verify the archive hash
# against Google's release manifest. Replaces subosito/flutter-action, which
# calls actions/cache by tag and is rejected once the repo requires SHA pins.
set -euo pipefail

version="${1:?usage: install_flutter.sh <version>}"
base="https://storage.googleapis.com/flutter_infra_release/releases"
dest="${RUNNER_TOOL_CACHE:-$HOME}/flutter-${version}"

case "$(uname -s)" in
  Darwin) platform=macos arch=arm64 ;;
  *) platform=linux arch=x64 ;;
esac

manifest="$(curl -fsSL "${base}/releases_${platform}.json")"
entry="$(jq -er --arg v "$version" --arg a "$arch" \
  '[.releases[] | select(.version == $v and .channel == "stable" and .dart_sdk_arch == $a)][0] | "\(.archive) \(.sha256)"' \
  <<<"$manifest")"
archive="${entry% *}"
expected="${entry#* }"
download="/tmp/${archive##*/}"

curl -fsSL -o "$download" "${base}/${archive}"
actual="$(shasum -a 256 "$download" | cut -d' ' -f1)"
if [[ "$actual" != "$expected" ]]; then
  echo "::error::Flutter ${version} archive sha256 ${actual} does not match manifest ${expected}"
  exit 1
fi

mkdir -p "$dest"
if [[ "$platform" == macos ]]; then
  unzip -q "$download" -d "$dest"
else
  tar -xJf "$download" -C "$dest"
fi
rm "$download"
git config --global --add safe.directory "$dest/flutter"
echo "$dest/flutter/bin" >> "$GITHUB_PATH"
echo "Flutter ${version} installed, sha256 ${actual}"
