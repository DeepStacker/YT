# Creator Studio: what we adopt and what we build (decision, 27 Dec 2026)

Owner's brief (27 Dec): use existing frameworks wherever they do the job well and almost free; build our own only
when nothing fits. Decided by Claude on the owner's instruction ("you make a decision on your own"). Platform work has
not started; this is the plan that the blueprint (docs/platform/demo.html) shows. Stack follows
~/.claude/NEW-PROJECT-STANDARD.md (Rust/Axum, Next.js, Tauri, NATS JetStream, PostgreSQL, Keycloak, Docker).
Repo facts (stars, last push, licence) were checked with `gh api` on 27 Dec; full notes in
docs/research/autonomy-tools-2026-12.md.

## Decisions

| Part | Decision | Why | Fallback |
|---|---|---|---|
| Agent "team" layer | **Build, thin**: each role is a data file (prompt, skills, allowed tools, model tier) run through an adapter per coding agent: `claude -p` (Claude Agent SDK for hooks), `codex exec --json`, `opencode run`, `gemini -p` | No multi-agent framework (CrewAI, LangGraph, Mastra, AutoGen, MetaGPT) drives installed coding-agent CLIs; the CLIs already read AGENTS.md/skills and speak MCP | `rig` (Rust, MIT) for the API-key-only path |
| Workflow engine | **Build, thin**: run = graph of steps in Postgres, outbox to NATS JetStream work queue, retries with backoff, cron table, idempotent steps keyed run/step | A desktop app can't host Temporal; Hatchet/Restate add a service per user; our flow is mostly linear | Hatchet (MIT, Postgres-only) for the cloud tier; Restate needs licence review (BSL) |
| Tools for agents | **Adopt** `rmcp` (official Rust MCP SDK) in the API; **adopt** FastMCP to wrap today's Python scripts first | MCP is the one interface all major coding agents share | MCP TypeScript SDK for Node renderers |
| Approval queue | **Build** | Core of the product and of monetisation safety; nothing open-source fits | none |
| Dashboard | **Adopt** Next.js + shadcn dashboard starter (Kiranism/next-shadcn-dashboard-starter, MIT) as the base | Matches the web standard; admin frameworks (refine stale, react-admin CRUD-only) don't fit | own layout |
| Frame-accurate review | **Build** on HTML5 video / vidstack (MIT) + time-coded notes in Postgres | No mature open-source review tool found | none |
| Publishing | **Keep our own** YouTube + Meta API code behind a `Publisher` trait (port to Rust later) | Already works; Postiz (AGPL, ~5 services incl. Temporal) is too heavy for a desktop app and still needs our own Google/Meta app reviews | Postiz as a separate, unmodified service when users ask for TikTok/LinkedIn/X |
| Comment inbox | **Build** (YouTube commentThreads + Meta webhooks, drafts, approve) | No open-source inbox covers YouTube comments (Chatwoot is support chat) | none |
| Analytics | **Build** the import into Postgres + own charts; Metabase only internally | No open-source YouTube analytics product; Metabase AGPL embedding limits | Grafana for ops |
| Thumbnail/title A/B | **Skip automation** | YouTube's Test & Compare is Studio-only and excludes Shorts; we compare across videos instead | none |
| Files | **Adopt** SeaweedFS (S3) + Postgres metadata | Standard; no CMS needed (Directus BSL, Strapi/Payload unnecessary) | MinIO / cloud S3 |
| Login | **Adopt** Keycloak | Standard | none |
| Observability | **Adopt** OpenTelemetry + OpenLLMetry; Langfuse only on the cloud tier | Light and matches the standard | Phoenix (licence limits resale) |
| Media generation | **Keep** our engine (three.js in headless Chrome, ffmpeg, Kokoro, IndicF5, Whisper); **try** HyperFrames blocks, Blender MCP, LTX-MLX | Nothing found beats it for free on a Mac | n/a |
| Rejected | n8n (Sustainable Use licence bans resale), Windmill (AGPL), Inngest (SSPL-style), Mixpost (YouTube in paid tier), claude-squad (AGPL), OpenHands (duplicates the coding agents), MoneyPrinterTurbo-style stock-clip generators (mass-produced content) | | |

## Licence rule
Run AGPL software only as a separate, unmodified service over HTTP; never fork or link it into our code. No BSL, SSPL
or fair-code component inside the product without a written review.

## What only we build (the product)
Agent team and daily plan; approval queue; time-coded video review; unified comment inbox; analytics with next-step
advice; token vault, per-user quota accounting; 3D/voice pipeline wrapper; Hindi-aware metadata checks; revenue tracking;
multi-tenant isolation.

## First step when the owner says go
Wrap our existing scripts as an MCP server with FastMCP (new video, build step, frame sheet, thumbnails, queue upload,
comments, stats). It helps our own channels immediately, works with Claude Code, Codex and OpenCode, and becomes the
platform's tool layer.

## Open items to verify before committing
Postiz Shorts and comment-reply support; Gemini CLI and OpenCode skill support; Google OAuth verification and Meta App
Review timelines; YouTube quota-extension process.
