---
name: faceless-shorts
description: Make narrated faceless YouTube Shorts / TikToks / Reels fully in code on the user's computer, with a free local AI voice and word-synced captions, $0. Six styles - Deep Dive 3D (Zack D. Films-like 3D "what happens if" body/science explainers), Night File 3D (unsolved mysteries, true crime), Inside Out (flat 2D x-ray explainers), Stick Story (stick-figure "what would you do if" survival steps), Paper Atlas (history in cut paper with maps), Tall Tale 3D (funny true stories with flat 2D cartoon people in a sunny 3D world, one-word captions). Use whenever someone wants a faceless short, a what-if or what-happens-if explainer, a Zack D. Films style video, a mystery or true-crime short, a stick-figure story, a history short, a funny true story or storytime cartoon short, or a video in one of these styles, even from just a topic. Can also upload the finished short to the user's YouTube channel through Zapier when they ask.
---

# Faceless Shorts

You make a finished vertical short from a topic: script, voice, word-synced captions, animated shots, sound and
music, rendered to MP4. **Everything is code**: canvas drawing, headless Chrome capture, ffmpeg, a local Kokoro voice,
local Whisper word timing, numpy sound. No AI images or video, no API keys, no credits.
`SKILL` = the folder this file is in. Projects live in `~/faceless-shorts/<short-name>/`.

| style | what it makes | length · aspect |
|---|---|---|
| **Deep Dive 3D** `deep-dive` | the flagship, Zack D. Films-like: sculpted 3D people in sunlit sets, glowing x-ray bodies, camera journeys through blood vessels, shallow focus. "What happens if…?" body and science | 30-45 s · 9:16 |
| **Night File 3D** `night-file` | unsolved mysteries / true crime: dark 3D places with one light, faceless people (the subject glows red), typewriter dates, case-file inserts | 30-45 s · 9:16 |
| **Inside Out** `inside-out` | flat 2D "What happens if…?" explainer: a simple hero, x-ray cutaways, bold 1-3 word captions, punchy cuts | 25-40 s · 9:16 |
| **Stick Story** `stick-story` | "What would you do if…?" survival steps: stick people with acting eyes, flat rooms day/night, gold step cards | 30-45 s · 9:16 |
| **Paper Atlas** `paper-atlas` | history in cut paper: parchment maps, crimson routes, gold date ribbons, period figures | 30-45 s · 9:16 |
| **Real Footage** `real-footage` | real video: free stock clips (Pexels/Pixabay) per line, cut to the narration, with the same captions, pop-in facts, sound and music. Everyday life, places, nature, how-to, lists. Needs a free Pexels key | 25-60 s · 9:16 |
| **Tall Tale 3D** `tall-tale` | funny true stories: flat 2D cartoon people (big round heads, ink outlines) acting in a sunny 3D small-town world, camera always moving, one-word captions | 40-60 s · 9:16 |

Which style: body / health / science "what happens if" → **Deep Dive 3D** (or **Inside Out** for a lighter, faster 2D
look) · creepy, unexplained, true crime, "this happened in 1971" → **Night File 3D** · survival, life hacks, "here's what
you do" → **Stick Story** · a historical event, "how X happened" → **Paper Atlas** · a funny or clever true story, a con, a loophole, "this guy did X" → **Tall Tale 3D** · the user wants it to look *real*
(real people, real places) and the topic can be filmed → **Real Footage**. If it isn't obvious, ask once.

Each style = `styles/<style>/style-sheet.png` (the look in one image, drawn by the style's own code) + `STYLE.md` (the rules + the engine manual) +
`example/` (a complete project that renders as-is, and the style's shared engine). **Read the style's STYLE.md in full before planning.**

## 0. First use on a computer
`bash SKILL/scripts/setup.sh` until it prints **All set** (checks Node 22+, ffmpeg, Chrome; builds `~/.faceless-shorts/venv`;
downloads the Kokoro voice ~340 MB and Whisper small.en ~0.5 GB). Install anything missing the free, official way, and ask
before anything that needs a password. Then `bash SKILL/scripts/selftest.sh` must print **SELFTEST PASSED**: open the
contact sheet and clip it names and look at them.

## 1. Intake (ONE message, defaults filled in)
Ask only what's unknown, all at once: topic (or "you pick 3 ideas"), a link to a short whose format they like (optional),
length (default ~30 s), language (default English), voice (`SKILL/scripts/py SKILL/scripts/voice.py --list`; default
`am_michael`), voiceover mode: **AI voice** (default) · **AI voice with emotion** (`"engine": "emotion"`, see below) ·
**their own recording** (they record after seeing the script; `words.py --audio`) · **captions-only** (no voice yet;
`estimate.py`), music (built-in bed · none · their own royalty-free file), end line / handle. "Just go" = the defaults.

**Languages.** Kokoro voices speak English (US/UK), Spanish, French, Hindi, Italian, Brazilian Portuguese, Japanese and
Mandarin (the voice's first letter picks it; or `"lang"`); the emotion engine speaks 23 languages. Write the script in that
language (not a word-for-word translation). Captions, word timing and Whisper all work in any script; Hindi (Devanagari)
uses the bundled Noto Sans Devanagari through the `Inter` font family, so kit code needs no change. A **translated
version of an existing video** keeps its shots: copy the project (without `data/ renders/ review/`), replace `script.json`,
give each line `"keys"` mapping the shot's English cue words to the spoken ones (`{"melatonin": "मेलाटोनिन"}`, used by
`Wd()`), and `"labels"` translating on-screen text (shots wrap it in `tr('BLUE LIGHT')`). Longer narration re-times
every shot automatically.

**Emotion.** `"engine": "emotion"` narrates with Chatterbox (local, MIT; install once with `bash SKILL/scripts/setup.sh
--emotion`, ~3 GB): `"emotion"` per sentence (calm · neutral · warm · excited · dramatic · intense, or 0.25-2), optional
`"voice_ref"` (a 5-15 s clean recording to speak in that voice, only with the speaker's permission; or `"kokoro:am_michael"`),
`"seed"` for repeatable takes. Much slower than Kokoro (~5 min for a 40 s narration on an Apple-silicon GPU), so finished
sentences are cached in data/voice-cache/ like Kokoro's: after an edit only changed sentences are spoken again. Listen
to it before building the shots on its timing. It rambles on very short sentences (one or two words such as "Sydney." spoke for 12 s): join a one-word cut line
to the sentence before it (`"Its real name,"` + `"Sydney."`), and keep every sentence at four words or more.
It can also repeat a phrase or add a stray word after a sentence: `voice.py` now hears every emotion take with Whisper
(`scripts/take_check.py`, main venv), cuts it cleanly after the sentence's last words with short fades, and retakes up
to 4 times when the first or last words are missing. Still listen once, and spell hard names as they sound (`"Ah-rup"`;
the caption keeps `Arup` in `"caps"`).
Known mispronunciations with the emotion engine: write `A-I` (not `AI`, which comes out as "I"), `Open A-I`, `N-S-A`;
avoid letter-number names ("L3Harris" came out "Elvri Harris") and coined nicknames ("PHP2Shell"): keep those on screen in
`"caps"` or the scene, out of the narration. Prefer "air traffic control" to "F-A-A".

## 2. The plan (ONE screen, then wait)
Show: title · the full narration, one line per cut, with its caption chunks (`WHAT IF *YOU | SWALLOW *GUM?`) · the shot list,
one line each (what we see, what moves, which word it lands on) · new components you'll add to the kit, if any · facts and
their sources. Ask **"Build it?"** and wait.

**Script rules.** Write it the way a person actually talks to a friend: full, flowing sentences with connecting words
("Well,", "where", "but", "so", "which means"), not a list of short caption-like statements. ~90-110 words for 35 s.
**A line is a CUT, not a sentence**: split each sentence into 1-3 lines at natural pauses (commas, "and", "where"), so
the picture changes every 1.5-3.5 s while the voice keeps flowing (voice.py speaks each whole sentence in one pass).
Shape: hook question, then escalation, a myth or surprise, a twist ("but if you…"), a punchy last line that loops.
Write numbers as they're said ("seven"). Read it out loud in your head: if it sounds like captions, rewrite it.
Original writing only: take a format you like, never another creator's script or shots. Every fact is checked against a
reliable source (list them in `script.json` "sources"). Health topics: accurate, no gore, no scary misinformation.

## 2b. Engagement rules (always; from `docs/engagement-research.md` in the workspace)
Every plan and script follows these, and `SKILL/scripts/py SKILL/scripts/engage.py <proj>` must print **ENGAGE OK**
(after voice.py + words.py, before building shots). Flag the lines in script.json so the gate can check them.
1. **Hook in the first 2-4 s:** open on the most surprising concrete moment (the failure, the result, the twist), then
   rewind to explain. Line 0 gets `"hook": true`. Never open on a title, a logo or a slow build-up.
2. **Shorts: 30-60 s.** A longer story becomes a numbered series (`"engage": { "series": { "part": 1, "of": 3 } }`, a small
   `PART 1/3` tag on screen), each part ending on an open question the next part answers. **Long videos (`"format": "wide"`):
   8-10 min** (mid-roll ads start at 8:00), told as a story: `"open_loop"` in the first 20 %, its `"payoff"` in the last 30 %,
   a `"rehook"` at least every 90 s; calm pace (`"speed": 0.93`, `"gap": 0.45` with the emotion engine).
3. **Two calls to action:** a light one mid-video where interest peaks (`"cta": "mid"`) and a specific one at the end
   (`"cta": "end"`: follow for the next part, or one real question). A comment ask is always a real question viewers can
   answer from their own life, never "comment WORD to get X" (engagement bait: demoted on Instagram/Facebook).
   The end ask says **Subscribe** and gives a specific reason ("Subscribe to see how the AI you use really works"),
   or names the next numbered part ("This was Dark File one. ... File two is coming."); a bare "follow so you don't miss
   the next one" gives no reason (2026-11-18). Keep the end line short so it still starts in the last 20 %.
4. **Human feel:** speak to the viewer ("you" / "आप" / "तुम") in at least 3 lines; a recurring host character reacts and
   looks or points at the camera on the hook, the mid CTA and the ending; prefer the owner's own voice (`words.py
   --audio`), a cloned voice (`voice_ref`) or the emotion engine over the plain narrator when available.
5. **An emotional beat at least every 15 s in a Short, 25 s in a long video** (`"beat": "surprise" | "tension" | "relief" | "humour" | "awe"`), each with
   a visible reaction or reveal on screen. High-arousal emotions are what get shared.
6. **Don't cut faster for its own sake:** a cut every 1.5-3.5 s is enough; hold a reveal long enough to read it.
7. **Measure:** after upload, add the video's numbers to `docs/video-metrics.csv` (viewed vs swiped away, average
   percentage viewed, subscribers gained) and compare against our own earlier videos, not outside "benchmarks".

## 3. Build
Shortcut: `SKILL/scripts/py SKILL/scripts/build.py <proj>` runs steps 3-6 and the delivery files in order, stopping at the first
failure (`--from` / `--to` a step). Publishing: `SKILL/scripts/py SKILL/scripts/youtube.py upload <proj> [--at <UTC>] [--playlist <name>]` (official API, full quality, scheduling;
one-time setup in the file's header and `setup.sh --youtube`); `deliver.py` writes the description it uploads.
Tests: `SKILL/scripts/py -m unittest discover -s SKILL/tests` (regression tests, seconds; run after changing any checker).
`SKILL/scripts/cut_short.py <long> <id> <new>` cuts a 9:16 Short from the lines of a long scripted
video tagged `"short": "<id>"`.
1. `bash SKILL/scripts/new_video.sh <style> <short-name>` makes `~/faceless-shorts/<short-name>/` with only the video's own
   files: `script.json` (its `"style"` names the engine) and `src/shots.js`. The engine is shared: `SKILL/tools/capture.mjs`,
   run from the video folder, serves the page, `src/core/*`, fonts and vendor files from `SKILL/styles/<style>/example`, falling
   back to `SKILL/shared/` for the files every style uses (fonts, `vendor/` three.js, `src/core/lib.js`, `src/core/timing.js`).
   A new kit file goes in the video's `src/core/` (or into the engine when it's reusable); a same-path file overrides the engine's.
2. Write `script.json` (lines + caps + gaps; see STYLE.md).
3. Check the script first: `SKILL/scripts/py SKILL/scripts/engage.py <proj> --estimate` (instant, no voice needed; fix what fails).
   Then timing: `SKILL/scripts/py SKILL/scripts/voice.py <proj>` then `SKILL/scripts/py SKILL/scripts/words.py <proj>`
   (re-runs speak only the sentences that changed: `data/voice-cache/`)
   then `SKILL/scripts/py SKILL/scripts/qa_voice.py <proj>` (VOICE OK: every line transcribed and compared word by word; it
   catches a wrong word mid-sentence that the take checker, which checks only first and last words, lets through)
   (own recording: `words.py <proj> --audio their.m4a`; captions-only: `estimate.py <proj>`).
4. Rewrite `src/shots.js`: one shot per line (or two for long lines), each placed with `cut(i)` and its key moments on
   words with `Wd('word', line)`. Reuse the kit (`src/core/kit.js`); add new components there, in the style's look.
4b. `SKILL/scripts/py SKILL/scripts/engage.py .` must print ENGAGE OK (section 2b). Besides the rules above it gates the plan
   (`"strategy"`: audience, search, hook_number, why_views, earning, next, and `shorts` for long videos) and, for scripted
   videos, the visuals (a new scene every 9 s long / 5 s Short, at least 40 % illustrated scenes, at most 2 text-only in a row).
5. In the project: `node SKILL/tools/capture.mjs check` (must say CHECK OK) → `node SKILL/tools/capture.mjs cues` →
   `SKILL/scripts/py SKILL/tools/mix.py .` → QA (section 4) → `node SKILL/tools/capture.mjs video renders/<name>.mp4`.
   Iterating on one shot: `node SKILL/tools/capture.mjs frames review/f "4.2,4.6"` and look.

## 4. QA: never show a frame you haven't looked at
`node SKILL/tools/capture.mjs sheet review/all.jpg 0.5 10` (a frame every 0.5 s, time-stamped) and read the whole sheet, then key
frames full size. For every frame ask:
- **Does it make sense?** One visual mode per shot: if the body is x-ray, ALL of it is x-ray (no shirt sleeves on an x-ray
  body). Props move with whatever holds them (gum stays in the hand until the hand reaches the mouth). Nothing appears before
  its cause.
- **Does it match the narration at that moment?** The picture changes just before its line; reveals land on their word.
- **Is anything colliding?** Moving things never cross labels, pills, the caption zone (y 1250-1550) or each other by accident.
- **Captions:** 1-3 words, exactly one yellow word, spelled right, on the word being said, readable on a phone.
- **Style sheet:** only the palette, flat shapes, x-ray views in cyan, danger in red.
- **Sound:** voice clear over the music; effects soft (no harsh ticks or beeps).
Fix, re-render the sheet, re-check. Tell the user what you caught and fixed.

## 5. Deliver
Open the MP4 for the user. Also give: a share copy if > 35 MB (`ffmpeg -i in.mp4 -c:v libx264 -crf 21 -preset slow -c:a aac
-b:a 160k -movflags +faststart share.mp4`), a title, a caption and 5-8 hashtags, plus:
- **thumbnail**: `node SKILL/tools/capture.mjs thumb renders/<name>.thumb.jpg <t> "BIG *TITLE"` (a clean frame, no captions,
  with a bold title; `*` marks the one yellow word; any language). Pick a frame that reads at phone-thumbnail size.
- **closed captions + transcript**: `SKILL/scripts/py SKILL/scripts/deliver.py .` writes `renders/<name>.srt/.vtt`
  (viewers can switch them, YouTube can auto-translate them), `.transcript.txt` and `.upload.txt` (title, narration, sources).
For own-recording mode, also give them the script with each line's timing to read against. Offer one round of precise changes
and re-render only what changed.

## 5b. Publish to YouTube via Zapier (only when the user asks to upload)
All calls are Code Mode tools: run them inside `execute` as `tools.zapier.*` (do not call them as normal tools). Validated once in a real upload; the values below are exact.

1. **Connect.** If `list_zapier_skills` has a saved skill for uploading, use it. Otherwise make sure the YouTube app is enabled:
   `discover_zapier_actions({ app: "YouTube" })` → `enable_zapier_action({ selected_api: "YouTubeV4CLIAPI", app_display_name: "YouTube", action: "upload_video" })`.
   If no connection exists yet, `manage_zapier_connections({ selected_api: "YouTubeV4CLIAPI" })` returns a connect URL for the user.
2. **Host the file.** The action's `video` / `thumbnail` params need a URL Zapier's servers can fetch; a local path is silently wrong.
   Put the MP4 on a temp host, in this order (all tested 2026-11-03; on Windows use `curl.exe`):
   - a. **litterbox** (1 h to 72 h expiry, up to 1 GB): `curl -F "reqtype=fileupload" -F "time=1h" -F "fileToUpload=@renders/<name>.mp4" https://litterbox.catbox.moe/resources/internals/api.php` → returns the direct URL as plain text.
   - b. **uguu.se** (about 3 h expiry, good for shorts under 35 MB): `curl -F "files[]=@renders/<name>.mp4" https://uguu.se/upload` → returns JSON; use `files[0].url` (the `d.uguu.se/...` link).
   - c. **catbox** (permanent, no expiry): same call as (a) without `-F "time=1h"`. Public forever, so only with the user's OK.
   - Skip these (verified broken 2026-11-03, don't waste retries): 0x0.st (uploads disabled), tmpfiles.org (link is a viewer page, not the raw file), gofile.io (raw download needs an account token), file.io (curl API redirects to its web app), bashupload.com, temp.sh (dead).
   - **Always verify** the URL before using it: `curl -sSI <url>` must return 200/206 with a video content-type. Never trust a host's JSON without checking.
   - Tell the user this puts their video on a public temp host that expires by itself.
3. **Confirm first.** This writes to the user's real channel, so confirm before executing: title, visibility (private / unlisted / public) and category.
   Resolve `category_id` with `inspect_zapier_actions({ tool_name: "youtube_upload_video", enum_property: "category_id" })` if needed.
   Comedy = 23 (default suggestion for Tall Tale and Deep Dive), Education = 27, Pets & Animals = 15.
4. **Upload.**
   `execute_zapier_write_action({ selected_api: "YouTubeV4CLIAPI", action: "upload_video", tool_name: "youtube_upload_video", params: { video: "<temp URL>", title, description (end it with #shorts), tags: [5-8 hashtags without #], category_id: "23", privacy_status, made_for_kids: false, embeddable: true, notify_subscribers: true, default_language: "en", license: "youtube" } })`
5. **Report.** The result contains `id`; the link is `https://www.youtube.com/watch?v=<id>`. A vertical video of 60 s or less becomes a Short automatically (no extra field).
   Open the local file for the user (`tools.browser.preview({ path: "renders/<name>.mp4" })`) and give the YouTube URL in text. The in-app browser often fails to load youtube.com with ERR_ABORTED; that is not a failed upload.
6. **Thumbnails.** Unlisted uploads don't take a custom thumbnail through this action; offer the saved cover frame if the user later makes the video public.

## Adding a new style (when the user asks)
Make `styles/<new-style>/` with `style-sheet.png`, `STYLE.md` (same sections as Inside Out: look rules, palette, format,
engine/kit map, components, shot anatomy, cue types, QA pitfalls) and a complete `example/`. Copy Inside Out's
`tools/`, `index.html`, `src/main.js`, `src/core/{lib,timing,captions}.js`, then build the new look's kit and shots. The
shared scripts (voice, words, estimate, new_video, selftest) work unchanged. Add a row to the table above and run
`selftest.sh` until every style passes.

## Scripted videos: scenes from script.json, no new shot code (Inside Out engine)
Prefer this for explainers. The video's `src/shots.js` is three lines (`buildScripted(script)`), and each script line that
starts a new picture carries a `"scene"`: `{ "type": "chat", "msgs": [{ "who": "x", "text": "...", "on": "typed" }], "mood": "shock" }`.
A scene runs until the next line with one; `"on": "word"` times an element to a spoken word (checked at boot, so a typo
fails `check`). Types in the engine's `src/core/scripted.js`: chat · card · pills · list · stack · doc · note · flow ·
channels · page · person · quote · versus · big · punch · logo · locked · shield · panel · cta · site · racks · drops · bars, plus overlays on any scene (kicker,
pill, big, x, warn, ok). **A picture the library lacks = one new `SCENES.name` function**: in the video's `src/shots.js`
first, moved into `scripted.js` when a second video needs it. Never leave a scene blank while it waits for a late word.
**Open a Short on `punch`** (`{ "type": "punch", "lines": ["IT", "FORGETS", "YOU"], "bg": "red", "hi": 1 }`): a full-colour frame of huge words, complete on frame one, on a short first line (about 1.5 s). A pale or half-empty first second gets swiped (first analytics read, 2026-11-18). Use `punch` again for the two or three biggest beats mid-video (a new fact, the twist) and keep its words to what is said on that line; avoid `"bg": "yellow"` when the line's captions carry yellow keywords. The first punch-opened Short held 84.6% average viewed against 33% before.
Reference: the workspace's `videos/nova-part-2/` (8 minutes, 74 scenes, no shot code).
**Bold look** (`"look": "bold"` in script.json; used for the money explainers from 2026-11-19, modelled on the full-colour
business-economics channels): each chapter gets its own colour (`BOLD_BG` in `scripted.js`, or a scene's `"bg"`) with slowly
moving diagonal stripes; card, bars, flow and quote text sits on white shadowed panels; `big` numbers are white and count
up from zero (`"$297B"`, `"92%"` keep their format); bar values count up as the bars grow; list rows slide in from the left;
and each new shot pushes the old one off to the left (0.35 s) instead of the punch-in and flash. Without `"look"` a video
renders exactly as before. **Illustrated money scenes** (`src/core/money.js`; a video imports it in `src/shots.js` after
scripted.js): pump · split · swipe · shrink · store · loop · gate · hotdog · chart · grid100 · card3d · gap · many · cash · math ·
tip · scale · receipt. Each shows the mechanism happening (money leaving a pump, a fee skimmed on a card tap, coins taken
by each cost); their options are listed at the top of the file. **`engage.py` gates** (2026-11-19): a `"strategy"` block, a
new scene at least every 9 s (long) / 5 s (Short), at least 40% illustrated scenes, at most 2 text-only scenes in a row
(see the workspace AGENTS.md). `clean.py` frees disk after publishing: it does a dry run unless given `--apply`, and `--archive DIR` moves the renders out of the project. `voice.py` now rejects an unknown `"emotion"` name before the first take (valid: calm, neutral,
warm, excited, dramatic, intense, or a number).

## Long widescreen videos (16:9)
`"format": "wide"` in script.json makes a 1920x1080 video from the same portrait shots: the scene plays in a card on the
left, with a chapter list (`"chapters": [{ "title", "line" }]`, each 10 s or more; `deliver.py` turns them into YouTube
chapter timestamps), a host who lip-syncs to the narration and reacts per shot (`mood`: shock · happy · worry · think ·
point; `hostInScene` when the shot shows him itself), one-line captions under the card and a progress bar. `engage.py`
switches to its long-video thresholds. `capture.mjs thumb` uses the page's `OP.thumbFrame(t)` when it has one. Wide thumbnails have two layouts, set in
script.json `"thumb"`: the picture layout (`"scene"`: any scene spec drawn finished in a card, plus `"big"`, `"sub"`, `"bg"`; pass an empty title to `thumb`)
and the older host layout (`"big"`, `"sub"` next to a shocked host). Prefer the picture layout with a different colour and picture per
video: six host thumbnails in a row looked alike and got a 0.5% click rate (2026-11-18). It is part of the Inside Out engine (`src/main.js`, `src/core/tech.js`); `videos/nova-en/` is a hand-coded example, `videos/nova-part-2/` a scripted one.

## Speed
`capture.mjs video` draws with 4 browsers at once (`JOBS=n` to change) when its order probe shows the project's frames
don't depend on drawing order, and otherwise with one; the file is byte-identical either way. A shot must therefore be a
pure function of time: never rely on state left by an earlier frame (set every pose value, line style and font you use).
Measurements and details: the workspace's `docs/build-speed.md`.

## Picture quality
Default renders are 1080x1920 with 4x MSAA. For a sharper master (slower): `QS='&res=1.5&shadow=4096' node SKILL/tools/capture.mjs
video ...` (3D styles render at 1.5x and downsample). Characters in Deep Dive / Night File act with faces:
`h.pose({ ...FACE.surprised })` (presets neutral, happy, laugh, sad, surprised, scared, angry, worried, sleepy, thinking;
`mixFace(a, b, k)` blends two), or set `brow`, `browTilt`, `smile`, `mouth`, `lid` directly.

## 3D styles (Deep Dive, Night File, Tall Tale)
They render real 3D with three.js in headless Chrome. With a graphics card it's fast and full quality. Without one
(a laptop without GPU acceleration, a cloud sandbox) render with `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024'
FPS=24` in front of `node SKILL/tools/capture.mjs ...` (≈2 s per frame; tell the user the render time up front, run it in the
background, and QA with `sheet review/all.jpg 1 10` first). Their STYLE.md files list the 3D API.

## Never
Present stock-footage people as the subject of a claim (they're illustrations); generate images or video with AI; spend the user's money or credits; upload to YouTube or any host without the user asking and confirming; copy another creator's script, shots or frames;
overwrite a user's project without asking; ship a frame you haven't looked at.
