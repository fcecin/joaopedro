#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
URL="file://${DIR}/index.html"

if command -v google-chrome >/dev/null 2>&1; then
  nohup google-chrome --new-window "$URL" >/dev/null 2>&1 </dev/null &
elif command -v firefox >/dev/null 2>&1; then
  nohup firefox "$URL" >/dev/null 2>&1 </dev/null &
else
  nohup xdg-open "$URL" >/dev/null 2>&1 </dev/null &
fi
echo "Abrindo DINO HERÓI METROIDVANIA no navegador: $URL"
