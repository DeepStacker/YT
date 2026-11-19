#!/bin/bash
# Start a new video from a style's working example: its script.json and src/shots.js (the engine stays shared in the skill).
#   bash new_video.sh <style> <short-name> [--dir <parent>]     → ~/faceless-shorts/<short-name>/
#   bash new_video.sh --list                                    the styles
set -eu
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
if [ "${1:-}" = "--list" ]; then for d in "$SKILL"/styles/*/; do echo "$(basename "$d")"; done; exit 0; fi
USAGE="usage: new_video.sh <style> <short-name> [--dir <parent>]   (styles: $(ls "$SKILL/styles" | tr '\n' ' '))"
STYLE="${1:?$USAGE}"; NAME="${2:?$USAGE}"; shift 2
PARENT="$HOME/faceless-shorts"
while [ $# -gt 0 ]; do case "$1" in --dir) PARENT="${2:?}"; shift 2 ;; *) echo "unknown option $1" >&2; exit 2 ;; esac; done
SRC="$SKILL/styles/$STYLE/example"
[ -d "$SRC" ] || { echo "no style '$STYLE' ($USAGE)" >&2; exit 2; }
DST="$PARENT/$NAME"
[ -e "$DST" ] && { echo "$DST already exists: pick another name" >&2; exit 2; }
# Only the video's own files are copied; the engine (page, core, fonts, vendor) is shared: tools/capture.mjs serves it
# from the style's example for any file the video folder does not have.
mkdir -p "$DST/src" "$DST/data" "$DST/renders" "$DST/review"
cp "$SRC/script.json" "$DST/"; cp "$SRC/src/shots.js" "$DST/src/"
echo "$DST"
echo "style: $STYLE. Read $SKILL/styles/$STYLE/STYLE.md, then rewrite script.json + src/shots.js"
