#!/usr/bin/env bash
# petal publish: test a frozen copy of site/, then publish it to petal.space.fast, commit exactly those files and push.
#
#   ./publish.sh quick "message"            smoke test (~1 min): demo songs, copy, small tweaks
#   ./publish.sh full  "message"            smoke + full regression set (~3 min): engine, scheduler, layout, saved state
#   ./publish.sh quick --dry-run "message"  everything except publish, commit and push
#
# The copy is frozen at the start, so edits made while the tests run can't leak into the publish or the commit.
# Only site/ is committed, through a temporary index; other in-progress edits in the repo stay uncommitted.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
BRANCH=main
# where to publish: SPACE / TEAM env vars, else the local (untracked) .spacefast/space.json that `sf` writes
SPACE="${SPACE:-$(python3 -c 'import json;print(json.load(open(".spacefast/space.json"))["space"])' 2>/dev/null || true)}"
TEAM="${TEAM:-$(python3 -c 'import json;print(json.load(open(".spacefast/space.json"))["team"])' 2>/dev/null || true)}"
[ -n "$SPACE" ] && [ -n "$TEAM" ] || { echo "publish: set SPACE and TEAM, or link the folder with sf first" >&2; exit 1; }
COAUTHOR="Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"

MODE="" MSG="" DRY=0
for a in "$@"; do
  case "$a" in
    quick|full) [ -z "$MODE" ] && MODE="$a" || MSG="${MSG:+$MSG }$a" ;;
    --dry-run|-n) DRY=1 ;;
    -h|--help) sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) MSG="${MSG:+$MSG }$a" ;;
  esac
done
die() { echo "publish: $*" >&2; exit 1; }
[ -n "$MODE" ] || die 'usage: ./publish.sh quick|full [--dry-run] "message"'
[ -n "$MSG" ] || die 'a commit message is required: ./publish.sh '"$MODE"' "message"'

# --- preflight ---------------------------------------------------------------
[ "$(git branch --show-current)" = "$BRANCH" ] || die "not on $BRANCH"
[ -n "$(git status --porcelain -- site)" ] || die "no changes in site/ since the last commit, nothing to publish"
command -v node >/dev/null || die "node not found"
command -v sf >/dev/null || die "sf (Spacefast CLI) not found"
LOCK="$ROOT/.git/petal-publish.lock"
mkdir "$LOCK" 2>/dev/null || die "another publish is running (remove $LOCK if not)"

T0=$(date +%s) SRV="" WORK=""
cleanup() {
  [ -n "$SRV" ] && kill "$SRV" 2>/dev/null && wait "$SRV" 2>/dev/null || true
  [ -n "$WORK" ] && rm -rf "$WORK"
  rmdir "$LOCK" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM

# --- 1. freeze site/ (tracked + untracked, minus gitignored) -----------------
WORK="$(mktemp -d "${TMPDIR:-/tmp}/petal-publish.XXXXXX")"
FROZEN="$WORK/site"
mkdir -p "$FROZEN"
FILES="$WORK/files.txt"
git ls-files -z -co --exclude-standard -- site | while IFS= read -r -d '' f; do
  [ -f "$f" ] || continue                                  # tracked but deleted: left out (and removed in the commit)
  mkdir -p "$FROZEN/$(dirname "${f#site/}")"
  cp -p "$f" "$FROZEN/${f#site/}"
  printf '%s\n' "$f" >> "$FILES"
done
echo "froze $(wc -l < "$FILES" | tr -d ' ') files from site/ ($(du -sh "$FROZEN" | cut -f1))"

# --- 2. serve it on a free port (never 8765 or 8791) -------------------------
PORT=$(python3 -c '
import socket
while True:
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close()
    if p not in (8765, 8791): print(p); break')
python3 -m http.server "$PORT" --bind 127.0.0.1 -d "$FROZEN" >/dev/null 2>&1 &
SRV=$!
for _ in $(seq 50); do curl -sf -o /dev/null "http://127.0.0.1:$PORT/index.html" && break; sleep 0.1; done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/index.html" || die "test server didn't start on port $PORT"
echo "serving the frozen copy at http://127.0.0.1:$PORT/"

# --- 3. tests -----------------------------------------------------------------
if [ ! -d tests/node_modules/playwright ]; then
  echo "installing test dependencies…"
  (cd tests && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --no-audit --no-fund --silent) || die "npm install failed"
fi
SETS=smoke; [ "$MODE" = full ] && SETS="smoke full"
echo "running: $SETS"
# shellcheck disable=SC2086
PETAL_URL="http://127.0.0.1:$PORT/" node tests/run.mjs $SETS || die "tests failed, nothing published (screenshots: tests/out/)"
kill "$SRV" 2>/dev/null || true; wait "$SRV" 2>/dev/null || true; SRV=""

# --- 4. the commit, built in a temporary index from the frozen files ----------
HEAD_BEFORE=$(git rev-parse HEAD)
IDX="$WORK/index"
build_tree() {   # $1 = parent commit; prints the tree id of parent + the frozen site/
  GIT_INDEX_FILE="$IDX" git read-tree "$1"
  while IFS= read -r f; do
    blob=$(git hash-object -w --path="$f" "$FROZEN/${f#site/}")
    GIT_INDEX_FILE="$IDX" git update-index --add --cacheinfo "100644,$blob,$f"
  done < "$FILES"
  git ls-tree -r --name-only "$1" -- site | while IFS= read -r f; do  # deleted from site/: drop from the commit too
    grep -qxF "$f" "$FILES" || GIT_INDEX_FILE="$IDX" git update-index --force-remove -- "$f"
  done
  GIT_INDEX_FILE="$IDX" git write-tree
}
TREE=$(build_tree HEAD)
CHANGES=$(git diff --stat HEAD "$TREE")
[ -n "$CHANGES" ] || die "the frozen site/ matches HEAD, nothing to publish"
N=$(($(printf '%s\n' "$CHANGES" | wc -l) - 1))
echo "commit will contain:"
if [ "$N" -gt 20 ]; then printf '%s\n' "$CHANGES" | head -15; echo "   … $((N - 15)) more"; printf '%s\n' "$CHANGES" | tail -1; else printf '%s\n' "$CHANGES"; fi | sed 's/^/  /'

if [ "$DRY" = 1 ]; then
  echo "dry run: checking the publish plan with sf --dry-run"
  sf publish "$FROZEN" --prebuilt --space "$SPACE" -T "$TEAM" --dry-run --json --no-open > "$WORK/plan.json" \
    || die "sf publish --dry-run failed"
  python3 - "$WORK/plan.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))["data"]
print("  sf would upload %d files, %.1f MB to %s" % (d["files"]["count"], d["files"]["totalBytes"] / 1e6, d["target"]["spaceRef"]))
PY
  echo "dry run passed in $(( $(date +%s) - T0 ))s: not published, committed or pushed"
  exit 0
fi

# --- 5. publish, commit, push --------------------------------------------------
echo "publishing to ${SPACE}…"
STATE="$ROOT/.spacefast/state.json"
OLDVER=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get("lastVersionId",""))' "$STATE" 2>/dev/null || true)
sf publish "$FROZEN" --prebuilt --space "$SPACE" -T "$TEAM" --message "$MSG" --no-open --wait --json > "$WORK/publish.json" \
  || { cat "$WORK/publish.json" >&2; die "sf publish failed, nothing committed"; }

[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || echo "note: HEAD moved during the run, committing on top of the new HEAD"
PARENT=$(git rev-parse HEAD)
[ "$PARENT" = "$HEAD_BEFORE" ] || TREE=$(build_tree "$PARENT")    # rebuild on the new HEAD
COMMIT=$(printf '%s\n\n%s\n' "$MSG" "$COAUTHOR" | git commit-tree "$TREE" -p "$PARENT")
git update-ref -m "publish: $MSG" HEAD "$COMMIT" "$PARENT"
git reset -q
echo "committed $(git rev-parse --short HEAD): $MSG"
git push -q origin "HEAD:$BRANCH" || die "push failed (published and committed locally; push by hand)"
echo "pushed to origin/$BRANCH"

python3 - "$WORK/publish.json" "$STATE" "$OLDVER" <<'PY'
import json, re, sys
txt = open(sys.argv[1]).read()
try: st = json.load(open(sys.argv[2]))
except Exception: st = {}
if st.get("lastVersionId") and st["lastVersionId"] != sys.argv[3]:     # sf recorded this publish
    ver, vid = st.get("lastVersionUrl", ""), st["lastVersionId"]
else:                                                                 # fall back to sf's JSON output
    ver = (re.findall(r'https://[\w-]+--v\d+\.space\.fast/?', txt) or [""])[-1]
    vid = (re.findall(r'ver_[0-9a-f]+', txt) or [""])[0]
m = re.search(r'--v(\d+)\.', ver)
print("live:    " + (st.get("lastSpaceUrl") or "https://petal.space.fast/"))
print("version: " + " ".join(x for x in ["v" + m.group(1) if m else "", ver, vid] if x))
PY
echo "done in $(( $(date +%s) - T0 ))s"
