#!/bin/bash
set -u
cd "$(dirname "$0")" || exit 1
if [ "$#" -ge 1 ]; then REPO="$1"; else
  REPO="$(osascript -e 'POSIX path of (choose folder with prompt "Select the offline-tools repository folder")' 2>/dev/null)" || exit 1
fi
python3 ./upgrade.py "$REPO" --dry-run || { echo 'Verification failed. No original files were changed.'; read -r -p 'Press Return to close.'; exit 1; }
read -r -p 'Apply OFFLINE 3.9.1? (y/N): ' ANSWER
case "$ANSWER" in y|Y) python3 ./upgrade.py "$REPO" || { read -r -p 'Press Return to close.'; exit 1; } ;; *) echo 'Cancelled.' ;; esac
read -r -p 'Press Return to close.'
