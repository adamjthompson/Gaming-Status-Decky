#!/usr/bin/env bash
# Vendors Gaming Status Agent's Linux detection, its emulator support, its
# Gaming Status Server client, and their dependencies into py_modules/. The result is committed: the Decky store's CI doesn't run pip.
#
#   scripts/sync_agent.sh 2026.12.1             # gsa_linux.py from that Agent release tag
#   scripts/sync_agent.sh --local ../Gaming\ Status\ Agent   # from a local checkout, for development
#
# The Agent tag must include EXTERNAL_SOURCES in gsa_linux.py (added for this
# plugin), linux/gsa_server.py (Linux agent 1.4.0), and linux/gsa_emulators.py
# (the first release after 2026.12.10); the script refuses an older one.
set -euo pipefail

AGENT_REPO="adamjthompson/Gaming-Status-Agent"
# Decky Loader's embedded Python. psutil's abi3 wheel works on any CPython 3.6+,
# paho-mqtt is pure Python, and websockets falls back to pure Python if its
# compiled part doesn't load, so this only steers pip's wheel selection.
PYTHON_VERSION="3.11"
AGENT_FILES=(gsa_linux.py gsa_server.py gsa_emulators.py)

here="$(cd "$(dirname "$0")/.." && pwd)"
dest="$here/py_modules"

if [[ $# -ne 1 && !( $# -eq 2 && "$1" == "--local" ) ]]; then
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

if [[ "$1" == "--local" ]]; then
  for file in "${AGENT_FILES[@]}"; do
    cp "$2/linux/$file" "$tmp/"
  done
  ref="local:$(git -C "$2" rev-parse --short HEAD 2>/dev/null || echo unknown)"
else
  ref="$1"
  for file in "${AGENT_FILES[@]}"; do
    curl -fsSL "https://raw.githubusercontent.com/$AGENT_REPO/$ref/linux/$file" \
      -o "$tmp/$file"
  done
fi

if ! grep -q '^EXTERNAL_SOURCES = ' "$tmp/gsa_linux.py"; then
  echo "gsa_linux.py at $ref has no EXTERNAL_SOURCES hook; use a newer Agent release." >&2
  exit 1
fi

# Exact versions and hashes (see that file): pip refuses any other download.
# Installed into a temporary folder first, so a failed sync leaves
# py_modules/ as it was.
python3 -m pip install --quiet --target "$tmp/vendor" --no-compile --no-deps \
  --require-hashes -r "$here/scripts/requirements-vendor.txt" \
  --only-binary=:all: --platform manylinux2014_x86_64 \
  --implementation cp --python-version "$PYTHON_VERSION"
rm -rf "$tmp/vendor"/bin "$tmp/vendor"/*.dist-info/RECORD
for file in "${AGENT_FILES[@]}"; do
  cp "$tmp/$file" "$tmp/vendor/"
done
echo "$ref" > "$tmp/vendor/AGENT_VERSION"

# Start clean so a dependency dropped upstream doesn't linger.
find "$dest" -mindepth 1 ! -name '.keep' -exec rm -rf {} +
cp -R "$tmp/vendor/." "$dest/"
echo "Vendored ${AGENT_FILES[*]} ($ref), paho-mqtt, psutil, and websockets into py_modules/."
