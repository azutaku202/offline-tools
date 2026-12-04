#!/bin/bash
set -u
cd "$(dirname "$0")" || exit 1
PBF="$(osascript -e 'POSIX path of (choose file with prompt "Select an OpenStreetMap .osm.pbf file downloaded from Geofabrik.")' 2>/dev/null)" || exit 1
OUT="$(osascript -e 'POSIX path of (choose file name with prompt "Save offline map JSON" default name "my-region.json")' 2>/dev/null)" || exit 1
printf 'Enter the requested bounds (west longitude, south latitude, east longitude, north latitude), separated by spaces.\nExample for a small Tokyo area: 139.72 35.66 139.80 35.72\n> '
read -r WEST SOUTH EAST NORTH
printf 'Data publication date (YYYY-MM-DD), or leave empty if unknown: '
read -r SOURCE
if [ -x .map-venv/bin/python ]; then PY=.map-venv/bin/python; else
  printf 'The converter requires pyosmium. Install in a private virtual environment? This uses the network. (y/N): '
  read -r ANSWER
  case "$ANSWER" in y|Y) python3 -m venv .map-venv && .map-venv/bin/python -m pip install osmium || exit 1 ;; *) exit 1 ;; esac
  PY=.map-venv/bin/python
fi
"$PY" prepare-map.py "$PBF" "$OUT" --bbox "$WEST" "$SOUTH" "$EAST" "$NORTH" --source-date "$SOURCE"
read -r -p 'Press Enter to close.'
