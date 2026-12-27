#!/bin/bash
# What the Desktop shortcuts run (Git Bash, in the workspace). Gets the latest workspace, then opens the coding agent,
# or with --dashboard the channel dashboard in Chrome. STUDIO_AGENT picks the agent (opencode by default, or gemini).
cd "$(dirname "$0")/../.." || exit 1
git pull --ff-only -q || echo "(could not update from GitHub; working with the copy on this computer)"
cp -f AGENTS.md GEMINI.md   # Gemini CLI reads GEMINI.md; Windows has no plain symlinks, so a fresh copy each start
if [ "${1:-}" = "--dashboard" ]; then
  (sleep 3; start http://127.0.0.1:8765) &
  exec .agents/skills/faceless-shorts/scripts/py channel/dashboard/server.py
fi
cat <<'EOF'
Channel Studio. Type what you want in plain words, for example:
  "Run today's routines"     (comments, analytics, production, reposts: AGENTS.md and the routines file)
  "Make the next Hindi Short from the plan"
  "Show me the channel stats"
EOF
exec "${STUDIO_AGENT:-opencode}"
