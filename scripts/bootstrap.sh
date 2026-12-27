#!/bin/bash
# Set up this workspace on a new computer, for any terminal coding agent (Claude Code, OpenCode, Codex, Gemini CLI,
# Antigravity). Safe to re-run. Steps and the private files it cannot fetch: docs/setup-new-machine.md.
#   bash scripts/bootstrap.sh            tools + Python env + voices/models (~1 GB of free downloads) + self-test
#   bash scripts/bootstrap.sh --hindi    also the Hindi voice engine (IndicF5, ~1.4 GB; needs a Hugging Face login
#                                        that accepted huggingface.co/ai4bharat/IndicF5)
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; SKILL="$ROOT/.agents/skills/faceless-shorts"
FH="${FACELESS_HOME:-$HOME/.faceless-shorts}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
step() { printf '\n== %s\n' "$1"; }

step "system tools (git, node 22+, ffmpeg, uv)"
if [ "$(uname -s)" = "Darwin" ]; then
  command -v brew >/dev/null || { echo "Homebrew is needed first: https://brew.sh (one command), then re-run."; exit 1; }
  for t in git node ffmpeg uv; do command -v "$t" >/dev/null || brew install "$t"; done
  [ -d "/Applications/Google Chrome.app" ] || brew install --cask google-chrome
elif command -v apt-get >/dev/null; then
  missing=""; for t in git ffmpeg curl; do command -v "$t" >/dev/null || missing="$missing $t"; done
  [ -n "$missing" ] && sudo apt-get install -y $missing
  command -v node >/dev/null || echo "Install Node.js 22+ (https://nodejs.org) and re-run."
  command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
else   # Windows (Git Bash): scripts/windows/install.ps1 installs the tools with winget first
  for t in git node ffmpeg uv; do command -v "$t" >/dev/null || echo "MISSING $t: run scripts/windows/install.cmd"; done
fi

step "video engine (Python env, Kokoro voice, Whisper, YouTube client)"
bash "$SKILL/scripts/setup.sh" || exit 1
bash "$SKILL/scripts/setup.sh" --youtube | tail -2
# the Hindi voice is the owner's clone: install its engine when asked, or when the owner's voice has been unpacked here
{ [ "${1:-}" = "--hindi" ] || [ -d "$FH/voices/owner/hi" ]; } && bash "$SKILL/scripts/setup.sh" --indic | tail -2

step "agent instructions"
# AGENTS.md is the one rule file. Claude Code, OpenCode and Codex read it as is; Gemini CLI / Antigravity read GEMINI.md,
# so a local link (a copy on Windows; git-ignored) points them at the same file. Skills live in .agents/skills and .claude/skills.
case "$(uname -s)" in MINGW*|MSYS*) cp -f "$ROOT/AGENTS.md" "$ROOT/GEMINI.md" ;; *) [ -e "$ROOT/GEMINI.md" ] || ln -s AGENTS.md "$ROOT/GEMINI.md" ;; esac
echo "AGENTS.md linked for Gemini CLI / Antigravity; open the agent in $ROOT"

step "self-test"
bash "$SKILL/scripts/selftest.sh" | tail -3

step "private files (never in git)"
for f in pixabay.key youtube-client.json youtube-token.json meta.json voices/owner; do
  [ -e "$FH/$f" ] && echo "  present  $f" || echo "  missing  $f"
done
echo "Missing ones come from the owner's Mac: there run  bash scripts/private-pack.sh,"
echo "move the file by hand (USB/AirDrop), then here run  bash scripts/private-pack.sh --unpack <file>"
