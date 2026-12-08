#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [ -d "$HOME/.nvm" ] && ! command -v node >/dev/null 2>&1; then
  export NVM_DIR="$HOME/.nvm"
  if [ -s "$NVM_DIR/nvm.sh" ]; then
    set +u
    . "$NVM_DIR/nvm.sh"
    nvm use --silent default || nvm use --silent node || true
    set -u
  fi
fi
for cmd in git python3 node; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    printf 'Required command missing: %s\n' "$cmd" >&2
    exit 1
  fi
done
# Use a dedicated checkout so no existing project changes are overwritten.
repo="$HOME/OFFLINE-BGM-release/offline-tools"
mkdir -p "$(dirname "$repo")"
if [ ! -e "$repo" ]; then
  git clone --depth 1 --branch main https://github.com/azutaku202/offline-tools.git "$repo"
elif [ ! -d "$repo/.git" ]; then
  echo 'Release directory already exists but is not a git checkout. Stopping.' >&2
  exit 1
fi
printf '%s\n' 'OFFLINE BGM release: verify, integrate, commit, and push to main.'
python3 publish_bgm.py --repo "$repo" --confirm-rights --push
printf '\n%s\n' 'Git push succeeded. Check release CI and GitHub Pages deployment:'
printf '%s\n' 'https://github.com/azutaku202/offline-tools/actions'
