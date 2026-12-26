#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

[ -d node_modules ] || npm install
[ -f lib/assets/resvg.wasm ] || node scripts/copy-wasm.mjs

echo "Device URL: http://$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}'):${PORT:-3000}/image/mini"
exec node scripts/serve.mjs
