#!/bin/bash
# Run all unit tests (faceless-shorts skill + channel dashboard) using the skill's Python environment.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PY="$ROOT/.agents/skills/faceless-shorts/scripts/py"

echo "==> Running faceless-shorts skill tests"
"$PY" -m unittest discover -s "$ROOT/.agents/skills/faceless-shorts/tests" -p 'test_*.py' "$@"

echo "==> Running channel dashboard tests"
"$PY" -m unittest discover -s "$ROOT/channel/dashboard/tests" -p 'test_*.py' "$@"
