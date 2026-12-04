#!/bin/bash
set -u
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
  echo 'Python 3 is required. Install Python 3 and try again.'
  read -r -p 'Press Return to close.'
  exit 1
fi
OUT="$HOME/Desktop/OFFLINE-3.9.1-FULL-$(date +%Y%m%d-%H%M%S)"
echo 'This downloads the complete source from GitHub and creates a validated, integrated release on Desktop.'
echo 'No existing repository is modified. Internet connection is required.'
python3 ./build-full.py --output "$OUT"
RESULT=$?
if [ "$RESULT" -eq 0 ]; then open "$OUT"; else echo 'Creation failed. No existing repository was modified.'; fi
read -r -p 'Press Return to close.'
exit "$RESULT"
