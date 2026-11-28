#!/usr/bin/env bash
# Renders the Store screenshots (1280x800) from scene.html with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")"
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
tmp=$(mktemp -d)
for scene in popup result; do
  n=$([ "$scene" = popup ] && echo 1 || echo 2)
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --user-data-dir="$tmp" --window-size=1280,800 \
    --screenshot="$PWD/$n-$scene.png" "file://$PWD/scene.html#$scene" 2>/dev/null
done
rm -rf "$tmp"
ls -la *.png
