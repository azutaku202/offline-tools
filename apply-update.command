#!/bin/bash
set -u
cd "$(dirname "$0")" || exit 1
if [ "$#" -ge 1 ]; then REPO="$1"; else
  REPO="$(osascript -e 'POSIX path of (choose folder with prompt "Select the offline-tools repository folder (Ver.3.8).")' 2>/dev/null)" || { echo 'Cancelled.'; exit 1; }
fi
python3 ./apply-update.py "$REPO" --dry-run || { echo 'Dry run failed. No repository files changed.'; read -r -p 'Press Enter to close.'; exit 1; }
printf '\nApply the update? (y/N): '
read -r ANSWER
case "$ANSWER" in y|Y) python3 ./apply-update.py "$REPO" ;; *) echo 'Cancelled. No files changed.' ;; esac
read -r -p 'Press Enter to close.'
