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

## Repos behind the "AI makes the whole video" claims (checked with `gh api`, 27 Dec)

Most "no human" demos are one of three things: Claude writing Remotion/HyperFrames code (2D text and charts only), a
paid video API (Veo, Kling, Seedance, MiniMax) behind a wrapper with a cherry-picked 10 s demo, or a one-object Blender
MCP demo. Our pipeline already covers the whole chain they advertise; what none of them solves is our real gap,
movie-grade 3D picture.

| Repo | Verdict | Reason |
|---|---|---|
| heygen-com/hyperframes (Apache-2.0, very active) | TRY | HTML+GSAP to MP4 for agents, same model as our headless Chrome; block catalog (kinetic type, charts, captions) for hooks and stake cards |
| ahujasid/blender-mcp (GPL-3.0, active) | TRY | The one real route to film-like 3D on this Mac; keep as a tool, not inside our engine |
| dgrauet/ltx-2-mlx (MIT code; check the LTX weights licence) | TRY | Only credible local AI-video route on Apple Silicon; generic B-roll under our AI rules; download ~10-25 GB needs the owner's yes |
| Neywa-Labs/mlx-audio + Qwen3-TTS (Apache-2.0) | TRY (English only) | Voice A/B against Kokoro; Qwen3-TTS has no Hindi |
| ManimCommunity/manim (MIT) | TRY | Diagram/maths Shorts only |
| ComfyUI + MCP, Draw Things | Maybe | Hosts for local image models; slow on MPS |
| OpenMontage (AGPL), ViMax, Pixelle-Video, TheoremExplainAgent | Ideas only | Paid APIs or CUDA; borrow storyboard approval and self-critique loops, no code |
| remotion + remotion-dev/skills | Ideas only | We already render in Chrome; read the skills for animation patterns |
| anthropics/skills | Ideas only | No video skill; canvas-design / algorithmic-art patterns |
| MoneyPrinterTurbo, ShortGPT, short-video-maker, n8n "faceless automation" | Skip | Stock-clip mass production, exactly what YouTube demonetises; weaker than ours |
| Hunyuan3D (licence excludes UK), TRELLIS, Wan2.2, Mochi (CUDA) | Skip | Licence or no workable Mac path |
| Hindi voice | Keep IndicF5 | No open Hindi model with cloning found that beats it |

Model news: Claude Opus 5.6 and Sonnet 5.6 released 21 Dec 2026 (anthropic.com/news/claude-opus-5-6); gains in
vision, spatial reasoning and front-end work, the skills our 3D scenes and frame checks use. Switch with `/model`.
