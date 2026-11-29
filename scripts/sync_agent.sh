#!/usr/bin/env bash
# Vendors Gaming Status Agent's Linux detection and its dependencies into
# py_modules/. The result is committed: the Decky store's CI doesn't run pip.
#
#   scripts/sync_agent.sh 2026.12.1             # gsa_linux.py from that Agent release tag
#   scripts/sync_agent.sh --local ../Gaming\ Status\ Agent   # from a local checkout, for development
#
# The Agent tag must include EXTERNAL_SOURCES in gsa_linux.py (added for this
# plugin); the script refuses an older file.
set -euo pipefail

AGENT_REPO="adamjthompson/Gaming-Status-Agent"
# Decky Loader's embedded Python. psutil's abi3 wheel works on any CPython 3.6+,
# and paho-mqtt is pure Python, so this only steers pip's wheel selection.
PYTHON_VERSION="3.11"

here="$(cd "$(dirname "$0")/.." && pwd)"
dest="$here/py_modules"

if [[ $# -ne 1 && !( $# -eq 2 && "$1" == "--local" ) ]]; then
  sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

if [[ "$1" == "--local" ]]; then
  cp "$2/linux/gsa_linux.py" "$tmp/gsa_linux.py"
  ref="local:$(git -C "$2" rev-parse --short HEAD 2>/dev/null || echo unknown)"
else
  ref="$1"
  curl -fsSL "https://raw.githubusercontent.com/$AGENT_REPO/$ref/linux/gsa_linux.py" \
    -o "$tmp/gsa_linux.py"
fi

if ! grep -q '^EXTERNAL_SOURCES = ' "$tmp/gsa_linux.py"; then
  echo "gsa_linux.py at $ref has no EXTERNAL_SOURCES hook; use a newer Agent release." >&2
  exit 1
fi

# Start clean so a dependency dropped upstream doesn't linger.
find "$dest" -mindepth 1 ! -name '.keep' -exec rm -rf {} +

python3 -m pip install --quiet --target "$dest" --no-compile \
  --only-binary=:all: --platform manylinux2014_x86_64 \
  --implementation cp --python-version "$PYTHON_VERSION" \
  "paho-mqtt>=2.0,<3.0" "psutil>=5.9,<8.0"
rm -rf "$dest"/bin "$dest"/*.dist-info/RECORD

cp "$tmp/gsa_linux.py" "$dest/gsa_linux.py"
echo "$ref" > "$dest/AGENT_VERSION"
echo "Vendored gsa_linux.py ($ref), paho-mqtt and psutil into py_modules/."
