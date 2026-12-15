#!/usr/bin/env bash
# Builds the frontend and packages the plugin the way Decky installs it:
#   out/gaming-status-<version>.zip
#     gaming-status/{dist/index.js, main.py, plugin.json, package.json, LICENSE, README.md, py_modules/}
# Install it on a Deck from Decky's Settings > Developer > Install Plugin from ZIP.
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
cd "$here"

[[ -f py_modules/gsa_linux.py ]] || { echo "py_modules is empty; run scripts/sync_agent.sh first." >&2; exit 1; }

version="$(node -p 'require("./package.json").version')"
# pnpm pinned exactly, like the lockfile it installs from.
npx -y pnpm@9.15.9 install --frozen-lockfile
npx -y pnpm@9.15.9 run build

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
pkg="$stage/gaming-status"
mkdir -p "$pkg/dist"
cp dist/index.js "$pkg/dist/"
cp main.py plugin.json package.json LICENSE README.md "$pkg/"
cp -R py_modules "$pkg/py_modules"
find "$pkg" \( -name '__pycache__' -o -name '.keep' -o -name '.DS_Store' \) -exec rm -rf {} +

mkdir -p out
rm -f "out/gaming-status-$version.zip"
(cd "$stage" && zip -qr "$here/out/gaming-status-$version.zip" gaming-status)
echo "out/gaming-status-$version.zip"
