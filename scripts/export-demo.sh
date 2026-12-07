#!/usr/bin/env bash
# Static web demo of TIB for the portfolio (iloveilyalang.com/demos/tib/).
#
#   scripts/export-demo.sh <out-dir>
#
# - No Supabase: .env is ignored (EXPO_NO_DOTENV=1, EXPO_PUBLIC_* unset), so the
#   app runs in local StoreContext mode with the seed data — nothing goes to the
#   network. The bundle is checked for the project URL afterwards.
# - app.json is patched for the build only (trap restores it even on failure):
#   experiments.baseUrl → /demos/tib, web.output → "single". No prerender: static
#   output renders dates in Node and the browser disagrees (React #418).
# - manifest.json paths are rewritten to /demos/tib/, and index.html is copied
#   under every route name so a reload on a tab doesn't 404 on a static host.
# - Language is picked at runtime (?lang=en|ru, then localStorage, then the
#   browser), so one export serves both.
set -euo pipefail

if [ $# -ne 1 ]; then
  echo "usage: $0 <out-dir>" >&2
  exit 1
fi

BASE_URL="/demos/tib"
ROUTES=(tasks deadlines events profile schedule worklog)

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$1"
OUT="$(cd "$1" && pwd)"

case "$OUT" in
  "$ROOT"|"$ROOT/app"*|"$ROOT/src"*|"$ROOT/public"*|"$ROOT/assets"*)
    echo "refusing to export into $OUT" >&2
    exit 1
    ;;
esac

cd "$ROOT"

BACKUP="$(mktemp -d)"
cp app.json "$BACKUP/app.json"
restore() {
  cp "$BACKUP/app.json" "$ROOT/app.json"
  rm -rf "$BACKUP"
}
trap restore EXIT

# The baseUrl the repo builds with (GitHub Pages) — public/manifest.json carries it.
OLD_BASE="$(node -p "require('./app.json').expo.experiments?.baseUrl ?? ''")"

node -e '
const fs = require("fs");
const cfg = JSON.parse(fs.readFileSync("app.json", "utf8"));
cfg.expo.experiments = { ...(cfg.expo.experiments || {}), baseUrl: process.argv[1] };
cfg.expo.web = { ...(cfg.expo.web || {}), output: "single" };
fs.writeFileSync("app.json", JSON.stringify(cfg, null, 2) + "\n");
' "$BASE_URL"

env -u EXPO_PUBLIC_SUPABASE_URL -u EXPO_PUBLIC_SUPABASE_ANON_KEY \
  EXPO_NO_DOTENV=1 \
  npx expo export -p web --output-dir "$OUT" --clear

# Paths in the web manifest are hand-written, Expo doesn't rewrite them.
if [ -f "$OUT/manifest.json" ]; then
  node -e '
const fs = require("fs");
const [file, from, to] = process.argv.slice(1);
let s = fs.readFileSync(file, "utf8");
if (from) s = s.split(from + "/").join(to + "/");
fs.writeFileSync(file, s);
' "$OUT/manifest.json" "$OLD_BASE" "$BASE_URL"
else
  echo "note: no public/manifest.json — skipped the manifest" >&2
fi

for route in "${ROUTES[@]}"; do
  cp "$OUT/index.html" "$OUT/$route.html"
done

# Guard: the demo must not know the real backend.
if [ -f .env ]; then
  SUPA_URL="$(sed -n 's/^EXPO_PUBLIC_SUPABASE_URL=//p' .env | tr -d '"'"'"' \r')"
  if [ -n "$SUPA_URL" ] && grep -rqF "$SUPA_URL" "$OUT/_expo"; then
    echo "error: the bundle contains $SUPA_URL — .env leaked into the demo" >&2
    exit 1
  fi
fi

echo "TIB demo exported to $OUT (base $BASE_URL)"
