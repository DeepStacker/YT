# Project Rules: Faceless Shorts Workspace

This workspace (`e:\YT` on Windows, `~/WorkSpace/dupcq/YT` on the Mac) makes the **Peel the Stack** YouTube channel: narrated faceless Shorts (9:16) and long videos (16:9), built with the **`faceless-shorts`** skill.

- **Installed Workspace Skill**: `.agents/skills/faceless-shorts/SKILL.md` (the single copy; `SKILL` below means that folder).
- **Always-Active Requirement**: On every video or shorts task in this workspace, read `.agents/skills/faceless-shorts/SKILL.md` and the selected style's `styles/<style>/STYLE.md` in full before planning or editing code.
- **One shared engine (2026-11-16)**: a video folder holds only its own files (`script.json` with `"style"`, `src/shots.js`, extra kit files in `src/core/`, `data/`). `SKILL/tools/capture.mjs` (run from the video folder) serves everything else from `SKILL/styles/<style>/example`; a same-path file in the video folder overrides the engine's. Improve the engine in the skill, never by copying it into a video. Build outputs (`data/*.wav`, `review/`, `renders/`) are not in git. After a video is published, free its space with `scripts/py SKILL/scripts/clean.py --published --apply --archive ~/PeelTheStack-masters`. This deletes the rebuildable files and moves the master MP4s out of the repo; the archive is the only copy of each master (owner approved, 2026-11-19).

## Core Principles (Never Violate)
1. **Code or Real Footage, Local, Free**: All visuals, timing, audio, and renders are generated locally via HTML5 Canvas / Three.js, headless Chrome (`tools/capture.mjs`), ffmpeg, local Kokoro-82M TTS (`scripts/voice.py`, or the local Chatterbox emotion engine), local Whisper word alignment (`scripts/words.py`), and numpy/scipy synthesis (`tools/mix.py`). The one exception (owner's decision, 2026-11-16): the **Real Footage** style uses free stock clips from Pexels/Pixabay (free account key, free licence) via `scripts/footage.py`. Never generate AI images/video, spend user money/credits, or require paid APIs.
2. **Originality & Accuracy**: Never copy another creator's script, shots, or frames. Verify facts against reliable sources and record them in `script.json` `"sources"`. No gore or medical misinformation.
3. **Never Ship Uninspected Frames**: Never present a video without rendering and visually inspecting `review/all.jpg` (`node SKILL/tools/capture.mjs sheet`) and key full-size frames (`node SKILL/tools/capture.mjs frames`).
4. **Never Clobber User Work**: Never overwrite an existing video project without asking; never upload to YouTube or any external host without explicit user request and confirmation.

## Engagement Rules (owner's standing rule, 2026-11-16: apply to every video)
Research and evidence grades: `docs/engagement-research.md`. Full rules: SKILL.md §2b. `scripts/py scripts/engage.py <proj>` must print **ENGAGE OK** before shots are built.
1. **Hook in the first 2-4 s**: open on the most surprising moment, then rewind.
2. **Length:** Shorts 30-60 s (longer stories become a numbered series with an open question at each ending); long videos 8-10 min (see below).
3. **Two calls to action**: light mid-video, specific at the end; comment asks are real questions, never "comment WORD" bait.
4. **Human feel**: direct "you" address, a recurring host character who looks at the camera, the owner's or an emotional voice when available.
5. **An emotional beat at least every 15 s in a Short (25 s in a long video)**, visible on screen.
6. **Measure** every upload in `docs/video-metrics.csv` against our own earlier videos.
- **Strategy and visuals gate (owner's standing rule, 2026-11-19): every video is planned for attention, subscribers and earnings, and the picture must explain, not just the voice.** `engage.py` enforces it and must print ENGAGE OK before any voice is made:
  - script.json `"strategy"`: audience, search (what people type), hook_number, why_views (evidence), earning (why it pays), shorts (long videos: the Shorts cut from it), next (the video it leads to).
  - Scripted videos: a new scene at least every 9 s (long) / 5 s (Short); at least 40% illustrated animations (the money scenes in `core/money.js`, charts, sites, flows; not just cards and big numbers); never more than 2 text-only scenes in a row. Money explainers use `"look": "bold"`.
  - Before building, look at the frames of every illustrated scene (estimated timing via `estimate.py` in a scratch copy is enough) and fix overlaps or cut-off text.
- **Long videos run 8-10 minutes, at a calm pace (owner's rule, 2026-11-20).** YouTube allows mid-roll ads only from 8:00, so long videos must reach at least 8 minutes (`engage.py` fails a shorter wide video unless `engage.short_ok` gives a reason). Pace: script.json `"speed": 0.93` and `"gap": 0.45` for long videos (the first money video felt too fast at 1.0 / 0.24). Reach 8 minutes with more researched substance (history, examples, counter-arguments, what it means for the viewer), never padding.
- **Tell it as a story (owner's rule, 2026-11-20).** Long videos need a story spine, not a list of facts: the viewer as the main character where possible (for example, "a Saturday at Costco": door, aisles, checkout, food court, gas), an open question in the first 20% (`"open_loop": true`) answered in the last 30% (`"payoff": true`), and a story beat or new question at least every 90 s (`"rehook": true`). Use psychology that respects the viewer (curiosity, stakes, "here's where it gets strange", sunk cost explained honestly), never false cliffhangers. `engage.py` enforces the flags.
- **Audience and niche (owner's decision, 2026-11-16):** English videos for US/UK viewers first, in **tech/AI and finance**; a Hindi version of each video goes to a second channel for Indian viewers (same shots, translated script with `keys` + `labels`). Revenue reasoning: `docs/engagement-research.md` §5.
- **Topics and audience level (2026-11-16):** topics come from the weekly routine (`python3 channel/topics.py`, scored in `docs/content-plan.md` §8) and the series queue (`docs/content-plan.md` §11), not ad hoc; a topic the owner asks for directly (for example GTA 6, 2026-11-19) overrides the routine, but still gets the same research, strategy and gates. Write for the informed non-engineer (§9): start from what they already believe, no 101 padding, at least three things they would not know. Scope is the whole stack (AI first, then security, internet and infrastructure).
- **Build order for speed (2026-11-16, measured in `docs/build-speed.md`):** `engage.py --estimate` before any voice; `voice.py` re-speaks only changed sentences; `capture.mjs video` renders with 4 browsers when its order probe passes. Shots must be pure functions of time.
- **Publishing (owner's standing instruction, 2026-11-16):** every finished, checked video goes Public; stop and ask only if YouTube shows a warning or the content is unusual. Claude uploads through the Studio upload dialog's file input, which takes files under 10 MB: Shorts as rendered (or a two-pass copy), long videos as a two-pass `.small.mp4` copy (about 270-430 kbps; flat motion graphics stay readable, but it is less sharp than the master, so the owner may drag in the full master instead). One Short a day at most; the owner can override for a specific post. After publishing: add the row to `docs/video-metrics.csv`, the playlist, subtitles (`.srt`), end screen and the Related-video link (`channel/README.md`).
- **Thumbnails (updated 2026-11-18/20):** long videos use the picture layout: script.json `"thumb": { "big", "sub", "bg", "scene" }` (one big claim, a short label, the video's key animation drawn finished, a different colour per video); `capture.mjs thumb <file> <t> ""`. The older host layout (big claim + shocked host) is kept only for variety: six host thumbnails in a row got a 0.5% click rate. Shorts use a frame of the video.
- **Scripted first (2026-11-16):** build explainers from `"scene"` specs in script.json (SKILL.md, Scripted videos; references `videos/nova-part-2/` (classic look), `videos/gas-stations/` and `videos/costco/` (bold look + illustrated money scenes)). Write shot code only for a picture the scene library lacks, as one new scene type in the engine. Dark Files (`night-file`) stay hand-coded 3D Shorts.
- **Long videos earn, Shorts bring viewers:** make the long 16:9 video first (`"format": "wide"` in script.json: scene card, chapter list, talking host, progress bar; see `videos/nova-en/`), then cut Shorts from it. Give long videos `"chapters"` (each 10 s or more) so `deliver.py` writes YouTube chapter timestamps. "Made for kids" videos lose comments and personalised ads, so kids' stories can't use rules 3-4 fully.

## The Seven Styles (9:16 Vertical, 1080×1920)
- **`deep-dive`** (Deep Dive 3D — flagship): 3D stylized people in sunlit sets → cyan x-ray body → macro blood/organ interiors, shallow DOF, 24 fps, `am_michael`, 30–45 s.
- **`night-file`** (Night File 3D): dark 3D spaces with one light cone, faceless rim-lit witnesses + solid-red glowing subject, typewriter dates & evidence inserts, `am_onyx` ×0.95, `"tension"` music, 30–45 s.
- **`inside-out`** (Inside Out): flat 2D shapes, cyan x-ray views, bold 1–3 word captions with one yellow keyword, 30 fps, `am_michael`, 25–40 s. Also the engine for long 16:9 videos (`"format": "wide"`), scripted scenes, the `"look": "bold"` colour look and the illustrated money scenes (`src/core/money.js`); used for all tech, AI and money explainers.
- **`stick-story`** (Stick Story): ink-black stick figures with expressive white eyes, day/night rooms (`glow: true` at night), gold numbered step cards, `am_puck`, 30–45 s.
- **`paper-atlas`** (Paper Atlas): cut-paper history on aged parchment with edges/shadows, crimson routes, gold date ribbons, `bm_george`, 30–45 s.
- **`real-footage`** (Real Footage): real stock video clips per line (Pexels/Pixabay, key in `~/.faceless-shorts/pexels.key`), cut to the narration with push-ins and a grade, same captions/facts/sound; any voice/language, 25–60 s. Stock people are illustrations, never the subject of a claim.
- **`tall-tale`** (Tall Tale 3D): flat 2D `Toon` cutouts facing camera in sunny 3D worlds, one-word captions, `am_michael` ×1.05, `"bounce"` music, 40–60 s.

## Mandatory Production Pipeline
1. **First-Time Machine Setup**: Ensure Node 22+, ffmpeg/ffprobe, Chrome, and `~/.faceless-shorts/venv` + Kokoro/Whisper models pass `setup.sh` ("All set") and `selftest.sh` ("SELFTEST PASSED").
2. **Intake (1 concise message)**: When the owner asks for a video directly, research and build without waiting (owner's instruction: work autonomously). Otherwise ask only what is unknown (topic or 3 ideas, optional style/reference, length, voice, voiceover mode [AI / own recording / captions-only], music, end line/handle).
3. **Plan (1 screen; wait for "Build it?" only when the owner hasn't already asked for the video)**: Title, conversational sentence-grouped narration split into cut lines with `caps` chunks, shot list mapped to lines/words, any new kit components, and sources.
4. **Build**:
   - Scaffold via `new_video.sh <style> <short-name> --dir videos` (in this workspace videos live in `videos/`; without `--dir` it goes to `~/faceless-shorts/`).
   - Write `script.json` (spell numbers as spoken; split sentences across 1–3 cut lines).
   - Fill `"strategy"` and run `scripts/py SKILL/scripts/engage.py . --estimate` until ENGAGE OK, before any voice.
   - Run `voice.py` + `words.py` (or `words.py --audio` / `estimate.py`); then listen through a Whisper transcript for mispronounced lines and re-speak them (change the wording slightly: only that line is re-recorded).
   - Author `src/shots.js` (pure function of time `draw(lt, d, t)` using `cut(i)` and `Wd('word', line)`) and reusable `src/core/kit.js` parts.
   - Run `node SKILL/tools/capture.mjs check` (`CHECK OK`) → `node SKILL/tools/capture.mjs cues` → `scripts/py SKILL/tools/mix.py .`.
   - **Any language**: set `"lang"` / a language voice (`voice.py --list`); translated versions reuse shots via line `"keys"` + `"labels"` (see SKILL.md §1). Example: `videos/phone-before-bed-hi/`.
   - **Emotion**: `"engine": "emotion"` (Chatterbox, local; `setup.sh --emotion`), `"emotion"` per sentence, optional `"voice_ref"`.
   - **Faces** (Deep Dive / Night File): `pose({ ...FACE.surprised })`, `mixFace(a, b, k)`.
5. **QA & Render**: Inspect contact sheet + full frames for visual mode consistency (whole x-ray body except head), prop attachment, cause-before-effect, caption/face collision avoidance (caption zone `y 1250–1550`; bold-look Shorts put captions lower, around `y 1640`), palette compliance, and clean audio mix; then render final MP4 via `node SKILL/tools/capture.mjs video` (sharper master: `QS='&res=1.5&shadow=4096'`).
6. **Deliver**: `node SKILL/tools/capture.mjs thumb renders/<name>.thumb.jpg <t> "BIG *TITLE"` (clean frame + title) and `scripts/py scripts/deliver.py .` (`.srt` / `.vtt` closed captions, transcript, upload text).

## macOS Execution Notes
- Runs natively (Node, ffmpeg via Homebrew, Google Chrome); the GPU renders 3D at full quality, ~1-2 min per short.
- The Python env lives in `~/.faceless-shorts/venv`; the optional emotion engine in `~/.faceless-shorts/venv-emotion`.

## Windows Execution Notes (`e:\YT`)
- Always run `.sh` scripts and `scripts/py` with Git Bash (`"C:\Program Files\Git\bin\bash.exe"`), not bare `bash` in PowerShell (which invokes WSL `C:\Windows\System32\bash.exe`).
- If rendering 3D styles without hardware GPU acceleration, use `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024' FPS=24` and inform the user of render duration up front.
