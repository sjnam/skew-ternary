#!/usr/bin/env bash
#
# publish.sh — put app/index.html at skew-ternary/ on sjnam.github.io.
#
# Copies the page into the site repository, commits and pushes with that
# repository's deploy.sh, waits for the Pages build, and then checks that
# https://sjnam.github.io/skew-ternary/ is byte-for-byte the same as this file.
# deploy.sh checks only the site's root, so this last check is done here.
#
#   ./publish.sh            (make publish)
#   SITE=~/elsewhere ./publish.sh
#
set -euo pipefail

cd "$(dirname "$0")"

SITE="${SITE:-$HOME/workspace/sjnam.github.io}"
SRC="app/index.html"
DST="skew-ternary/index.html"
URL="https://sjnam.github.io/skew-ternary/"

say() { printf '\033[1m==>\033[0m %s\n' "$*"; }
die() { printf 'publish.sh: %s\n' "$*" >&2; exit 1; }

[ -x "$SITE/deploy.sh" ] || die "${SITE}/deploy.sh not found (check SITE)"

# Never publish uncommitted changes, so the public page always matches some commit here.
git diff --quiet HEAD -- "$SRC" || die "${SRC} has uncommitted changes; commit them first"

# deploy.sh commits every change (git add -A), so stop if the site has other changes.
[ -z "$(git -C "$SITE" status --porcelain)" ] ||
  die "${SITE} has uncommitted changes; clean those up first"

if cmp -s "$SRC" "$SITE/$DST"; then
  say "the site's copy already matches ${SRC}; skipping deploy, just checking"
else
  say "updating the copy"
  cp "$SRC" "$SITE/$DST"
  rev=$(git log -1 --format='%h %s' -- "$SRC")
  "$SITE/deploy.sh" -m "skew-ternary: ${rev}"
fi

# Even after the build finishes, the CDN may serve the old copy for a while, so look a few times.
say "checking $URL"
want=$(shasum -a 256 < "$SRC" | cut -d' ' -f1)
for attempt in 1 2 3 4 5 6; do
  got=$(curl -fsSL --max-time 20 "$URL?publish=$attempt" | shasum -a 256 | cut -d' ' -f1) || got=""
  if [ "$got" = "$want" ]; then
    say "the public page matches ${SRC}"
    exit 0
  fi
  [ "$attempt" -lt 6 ] && sleep 10
done
die "the build finished, but ${URL} still differs from ${SRC} (usually a stale CDN copy; try again shortly)"
