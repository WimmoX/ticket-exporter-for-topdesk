#!/usr/bin/env bash
# Builds the Chrome Web Store package: dist/ticket-exporter-for-topdesk-<version>.zip
# Only the files the extension needs at runtime go in (no tests, store assets or git data).
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")
out="dist/ticket-exporter-for-topdesk-${version}.zip"

# Run the tests first: never ship a package with failing tests.
for t in test/*.test.js; do node "$t" > /dev/null; done

mkdir -p dist
rm -f "$out"
zip -q -r "$out" manifest.json LICENSE src icons -x '*.DS_Store'

echo "Gemaakt: $out"
unzip -l "$out" | tail -n +4 | sed '$d' | sed '$d' | awk '{print "  " $4}'
