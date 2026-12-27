# Running the channels without prompting, and the "Claude does everything" tools (27 Dec 2026)

Why: the owner sees growth only on days we work, and routines kept stopping (owner, 27 Dec). Session crons
(`CronCreate`, `/loop`) fire only while a Claude Code session is open and idle, have no catch-up, and die with the
session. A launchd job running `claude -p --permission-mode auto` was blocked by Claude's own safety check: Anthropic's
permission-modes doc lists an unattended agent loop in auto mode as blocked by design. It must not be worked around.

## How to run routines with no one prompting (official options, code.claude.com/docs)

| Option | Runs where | Needs a session open? | Fits us? |
|---|---|---|---|
| Desktop app scheduled tasks, "Local task" (desktop-scheduled-tasks) | This Mac: files, tokens, GPU | Desktop app open, Mac awake; one catch-up run on wake | **Best fit.** Owner creates each task once, presses "Run now" once to approve its prompts |
| `claude -p` from launchd, `--permission-mode dontAsk` + allow rules in `~/.claude/settings.json`, `denyInsteadOfPrompting` (headless, permissions) | This Mac | No (Mac awake, user logged in) | Documented unattended pattern; owner installs it and writes the allow/deny list. Chrome under `-p` not documented |
| Cloud routines (`/schedule`, routines) | Anthropic cloud, fresh repo clone | No | Cannot reach this Mac's tokens, renders or Chrome; only research/reading that needs no secrets |
| GitHub Actions (claude-code-action) | GitHub runners | No | Same limits as cloud; never put channel tokens in GitHub secrets |
| Agent SDK daemon | This Mac | No | Needs a paid API key (subscription login not allowed for SDK apps): breaks zero budget |
| Background sessions `claude --bg`, Remote Control | This Mac | Something must start them | Remote Control lets the owner approve or steer from the phone |

Hooks, skills, plugins, subagents and Workflows make a run reusable or parallel; none of them schedules anything.

Usage: unattended runs draw the same weekly plan; cap each with `--max-turns` / `--max-budget-usd` and keep the
1/7-per-day pace. Uploads, deletions, pushes and spending stay with the owner (AGENTS.md core principle 5).

## What the YouTube videos claim, checked

| Tool / claim | Verdict | Why |
|---|---|---|
| "Fully autonomous faceless channel, no human, $X/month" | Hype | No evidence; YouTube's July 2025 "inauthentic content" rule demonetises mass-produced look-alike videos. Our per-video sources, story, scenes and human upload gate are the defence |
| Claude Code subagents / agent teams | Already in use | Producer agents |
| Remotion official skills (remotion.dev/docs/ai/skills) | Try (2D only) | Free for teams of 3 or fewer; could make cards/charts/captions; does not replace the three.js 3D path |
| WhisperX | Try | Better word timing than plain Whisper; could replace the Whisper fallback while the forced aligner is incomplete (download needs the owner's yes) |
| Manim | Try | Free, strong for diagram/maths scenes |
| Blender MCP (ahujasid) | Try once | One hero-object quality test against three.js; not a pipeline rebuild |
| ComfyUI + Comfy MCP | Maybe | Local open-weights stills only if the Mac's speed allows |
| OpenMontage | Read only | Agentic video pipeline, mostly paid cloud providers; AGPL; ideas only |
| claude-flow/Ruflo, BMAD, SuperClaude | Skip | Software-dev frameworks; add token burn, nothing for video |
| claude-youtube skill, "YouTube automation" MCPs, Composio/Rube | Skip | Hold channel OAuth tokens, some route them through third parties; our scripts use the official API |
| n8n | Skip | Duplicates our Python + routines |
| vidIQ generation, ElevenLabs, paid video MCPs | Skip | Cost credits/money (zero budget); not local open-weights |

No verified better free Hindi voice than IndicF5 was found. Nothing found beats our headless-Chrome 3D pipeline.
Before adopting any third-party plugin or MCP: read its code, pin the version, check the licence and star activity.

Sources: code.claude.com/docs/en/{desktop-scheduled-tasks, headless, permissions, permission-modes, routines,
scheduled-tasks, agent-sdk/overview, remote-control, agent-view}; remotion.dev/docs/ai/skills; github.com/ruvnet/ruflo;
github.com/calesthio/OpenMontage; searchenginejournal.com (YouTube mass-produced content update, July 2025).
