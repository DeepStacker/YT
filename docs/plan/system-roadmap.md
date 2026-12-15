# System roadmap: make the engine cheaper to run, faster, and a framework (proposed 2026-12-03)

The owner, 2026-12-03: "check our code base about our engine... how we can improve our system itself... eventually we can
create this like a framework... so that the LLM can be utilized efficiently without wasting tokens... without losing edge."
This is a proposal measured from the repo on that date; nothing here is built yet. "Edge" = everything the gates, engines
and research already give us stays; only how it is stored, loaded and run changes.

## What we measured (2026-12-03)

| Where the cost is | Measured | Why it matters |
|---|---|---|
| `AGENTS.md`, loaded into every session and every sub-agent | 8,935 words (~12k tokens), 51 dated owner quotes, history of superseded rules | paid on every turn of every agent, mostly history, not instructions |
| Required reading before a video: SKILL.md + STYLE.md + plan + film-grammar | ~22,000-25,000 words (~30-35k tokens) | read in full by each producer before any work |
| One producer run (UPI Short, top model) | ~580k tokens, 196 tool calls, 2.8 h | much of it is gate trial-and-error and image review |
| `engage.py` | 39 KB (~10k tokens to read), 3 date gates and growing; prints ~40 "ok" lines per run | every rule change means reading it whole; every run floods the context |
| A 5-second ending change (dam scalers, 3 Dec) | 83 min: render 34 min, `small` copy 28.6 min, `qa_render` 10.5 min | the whole Short is re-rendered and re-encoded for one line |
| Engine code duplicated across styles | captions.js x6, sheet.js x5, board.js x5; 7 byte-identical sets | a fix has to land in up to six places |
| Styles in use | inside-out, studio-3d, real-footage; five more styles (deep-dive, night-file, paper-atlas, stick-story, tall-tale) carry 4.6 MB of engine | dead weight for search and reading |
| Routines (pins, analytics, languages fix, engagement) | session cron prompts run by Claude | mechanical work billed as model tokens, and lost when the session ends |
| Shared records | `video-metrics.csv` with unquoted commas (clean.py parses around it), several JSON registries | "what is done, what is not" needs grep and judgement |

## The target: one studio for many brands, run from a web dashboard (owner, 2026-12-03)

The owner: "every channel is like an individual entity... each have their own context... we should make things easy...
eventually we should have a dashboard so the user doesn't come into the codebase every time; they should work from the
web, and under the hood the LLM will be connected." Today the three channels share one `channel/series.json`, one set of
records and one long rulebook, and every task starts from the codebase. The target:

1. **A brand is an entity.** `brands/<key>/` per brand (Peel the Stack, Peel the Stack Hindi, Mechanism, any future one):
   `brand.json` (name, language, audience, voice, look, series, posting slots, its rule overrides such as Hinglish
   packaging) and `context.md` (one page: promise, audience, tone, what is working, open lessons), the only brand context
   an LLM task loads. Each brand lists its **outlets**: YouTube channel, Instagram account, Facebook Page, blog, later
   others, each with how it is reached (API or by hand in Chrome) and a credential reference
   (`~/.faceless-shorts/secrets/<brand>/`, never in git).
2. **One registry** (SQLite): brands, outlets, videos, posts (one row per video per outlet: status, id, time, link),
   comments, approvals, metrics snapshots, jobs. It replaces `published.json`, `reposts.json`, the pending-pins files and
   most of `pending-checks.md`, and answers "what is done, what is not, on which outlet".
3. **One worker with a job queue.** Typed jobs (build, render, upload, repost, pin, stats, reply-draft, research...) with
   the heavy-slot limit, a memory guard and **pause / resume all**. Mechanical jobs run as plain scripts with no LLM.
4. **The LLM only for judgement**, called by the worker through Claude Code in headless mode (the owner's existing plan,
   no API spending): research, scripts, frame review, comment replies, weekly review. Each call gets a small brief (the
   brand's `context.md`, the task, the one rule reference it needs), not the whole repository.
5. **The dashboard is where the owner works.** Brand switcher; per brand: Overview (all outlets' numbers), Board (idea →
   research → script → locked → built → reviewed → approved → scheduled → published, per outlet), Calendar (slots per
   outlet), Inbox (comments from every outlet with drafted replies), Approvals (uploads, money, accounts, anything that
   needs the owner), an **Ask** box that turns a request into a job ("a Short on FASTag for Mechanism"), Pause/Resume, and
   a usage panel (tokens, YouTube quota, machine load). Local on 127.0.0.1 first (secrets stay on the Mac); reaching it
   from the phone later (e.g. Tailscale, free) needs the owner's yes.

**Approved by the owner, 2026-12-03, with two conditions:** the remaining video work is finished first, and the new
system must do cleanly everything done today (the detailed research before every video, demand and hook checks, scripts,
storyboard lock, voice, renders, frame review, SEO, thumbnails, uploads, reposts, blog, pins and replies, analytics,
income links, Hindi editions, cleanup): each becomes an acceptance check before an old path is replaced.
Order: phase 1 below (tokens) → A brand folders generated from `series.json` (no behaviour change) → B registry + worker,
routines moved into jobs → C dashboard v2 on the registry → D the Ask box and LLM jobs → phases 2-4 below (render
cache, layout lint, schema, one engine) continue as engine work alongside.

## Plan, in order of payoff per effort

### Phase 1: stop paying for context we don't need (tokens; no behaviour change)
1. **AGENTS.md becomes rules only (~1,500 words).** Every dated quote, "why" and superseded rule moves to
   `docs/decisions.md` (one entry per decision: date, owner's words, rule, link), read only when a rule is questioned.
   Saves ~10k tokens per agent per turn.
2. **SKILL.md becomes an index (~2,000 words) plus topic references** (`references/languages.md`, `endings.md`,
   `studio-3d.md`, `scripted-scenes.md`, `publishing.md`...), read only for the task at hand. Producers stop reading
   ~30k tokens up front.
3. **Gates speak in failures only, with the fix.** `engage.py`, `check`, `qa_voice` print only FAIL lines by default
   (`--all` for the full list), each with a rule id and a concrete fix ("line 29 is 5.4 s; the limit is 5.0 s: cut ~2
   words"); `--json` for tools. One `doctor <video>` runs every cheap gate at once.
4. **Mechanical routines leave the model.** Pins, stats import, the languages fix and metrics run from launchd scripts with
   logs; Claude is called only for judgement (comment replies, frame review, topic choice).

### Phase 2: re-render only what changed (speed and machine load)
5. **Line-level render cache.** Shots are already pure functions of time, so each line's frame range can be cached by a
   hash of its inputs (script line, timing, engine files) and only changed lines re-rendered, then spliced with ffmpeg.
   Today's ending fix: 83 min to a few minutes.
6. **`small` becomes opt-in.** The under-10 MB copy only served the Studio upload dialog; `youtube.py upload` sends the
   master. Saves ~28 min per Short.
7. **`qa_render` reuses the render's own stats** (black, frozen, loudness gathered while encoding) instead of a second
   full decode.
8. **One machine job queue** with a heavy slot, a memory guard (Chatterbox reached 20 GB) and `jobs pause` /
   `jobs resume`, so "pause everything" is one command and two heavy jobs never overlap.

### Phase 3: get it right the first time (fewer review loops)
9. **Layout lint in the engine.** Labels, captions, badges and cards register their boxes while drawing; `check`
   reports text off-frame, overlaps and text in the caption zone, the faults found by eye on 3 Dec (end card over a
   label; UPI labels off-frame). Fewer contact sheets read as images.
10. **A versioned script schema and a scaffolder.** JSON Schema for script.json; `new <video> --brief brief.md` writes a
    skeleton that already satisfies the structural gates (hook block, mid/end CTA with end card, late payoff, act/cam).
11. **Rules as a versioned policy, not date gates.** `engage.py` split into small rule modules with ids;
    `"rules": 7` in script.json picks the policy, so old videos keep passing without `*_FROM` dates scattered in code.

### Phase 4: a framework
12. **One engine.** Fold the duplicated files into `shared/`; archive the five unused styles (after checking that no
    live video folder uses them) to `~/PeelTheStack-archive/styles/`.
13. **One state store.** A SQLite registry (video, channel, status, YouTube id, schedule, playlist, pins) replaces
    hand-edited CSV/JSON parsing; the dashboard, gates, upload and clean read it. It answers "what is done, what is not".
14. **A CLI and a clean split.** `stack new | plan | lock | build | doctor | review | publish`, with the generic engine
    (scenes, renderer, voice, mix, gates) separate from the channels' private edge (research, rules, voices, accounts),
    so the engine could be reused or opened later without giving the edge away.

## Risks and how each step stays safe
- Every phase lands behind the existing tests (145) plus new ones; a re-render of a reference video must match frame
  for frame before the cache or the shared engine replaces the old path.
- Phase 1 moves text, it does not delete rules: each rule in the slim AGENTS.md links its decision entry.
- Nothing here changes uploads, accounts or spending.
