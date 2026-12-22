#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
URL="file://${DIR}/index.html"

if command -v google-chrome >/dev/null 2>&1; then
  exec google-chrome --new-window "$URL" >/dev/null 2>&1 &
elif command -v firefox >/dev/null 2>&1; then
  exec firefox "$URL" >/dev/null 2>&1 &
else
  exec xdg-open "$URL" >/dev/null 2>&1 &
fi
echo "Abrindo GARFO & A BANANA no navegador: $URL"
