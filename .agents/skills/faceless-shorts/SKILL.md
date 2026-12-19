---
name: faceless-shorts
description: Make narrated faceless YouTube Shorts / TikToks / Reels fully in code on the user's computer, with a free local AI voice and word-synced captions, $0. Six styles - Deep Dive 3D (Zack D. Films-like 3D "what happens if" body/science explainers), Night File 3D (unsolved mysteries, true crime), Inside Out (flat 2D x-ray explainers), Stick Story (stick-figure "what would you do if" survival steps), Paper Atlas (history in cut paper with maps), Tall Tale 3D (funny true stories with flat 2D cartoon people in a sunny 3D world, one-word captions). Use whenever someone wants a faceless short, a what-if or what-happens-if explainer, a Zack D. Films style video, a mystery or true-crime short, a stick-figure story, a history short, a funny true story or storytime cartoon short, or a video in one of these styles, even from just a topic. Can also upload the finished short to the user's YouTube channel through Zapier when they ask.
---

# Faceless Shorts

You make a finished vertical short from a topic: script, voice, word-synced captions, animated shots, sound and
music, rendered to MP4. **Everything is code**: canvas drawing, headless Chrome capture, ffmpeg, a local Kokoro voice,
local Whisper word timing, numpy sound. AI video and stills only as the workspace's AGENTS.md allows (generic, labelled, a minority of scenes; section "AI illustrations"); no paid APIs; cloud GPUs only inside the owner's approved budget.
`SKILL` = the folder this file is in. Projects live in `~/faceless-shorts/<short-name>/` (in the Peel the Stack workspace: `videos/<name>/`).

| style | what it makes | length · aspect |
|---|---|---|
| **Deep Dive 3D** `deep-dive` | the flagship, Zack D. Films-like: sculpted 3D people in sunlit sets, glowing x-ray bodies, camera journeys through blood vessels, shallow focus. "What happens if…?" body and science | 30-60 s · 9:16 |
| **Night File 3D** `night-file` | unsolved mysteries / true crime: dark 3D places with one light, faceless people (the subject glows red), typewriter dates, case-file inserts | 30-60 s · 9:16 |
| **Inside Out** `inside-out` | flat 2D "What happens if…?" explainer: a simple hero, x-ray cutaways, bold 1-3 word captions, punchy cuts | 30-60 s · 9:16 |
| **Stick Story** `stick-story` | "What would you do if…?" survival steps: stick people with acting eyes, flat rooms day/night, gold step cards | 30-60 s · 9:16 |
| **Paper Atlas** `paper-atlas` | history in cut paper: parchment maps, crimson routes, gold date ribbons, period figures | 30-60 s · 9:16 |
| **Real Footage** `real-footage` | real pictures, the main Shorts format since 2026-11-29: stock clips (Pixabay/Pexels), Commons photos, screen captures of public pages and animated numbers and charts, a new picture every 1-2 s cut on the spoken word (`"shots"` per line; STYLE.md). Needs a free Pixabay or Pexels key | 45-70 s fast format · 9:16 |
| **Tall Tale 3D** `tall-tale` | funny true stories: flat 2D cartoon people (big round heads, ink outlines) acting in a sunny 3D small-town world, camera always moving, one-word captions | 30-60 s · 9:16 |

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
uses the bundled Noto Sans Devanagari through the `Inter` font family, so kit code needs no change. **Hinglish (owner,
2026-12-03: "writing UPI in Hindi feels odd"):** Hindi videos write English tech nouns and brand names in Latin, as Indian
tech channels do (UPI, PIN, NPCI, QR, FASTag, app, server, switch), and keep absorbed everyday words in Devanagari (बैंक,
फ़ोन, सेकंड, टिकट). The narrator still needs Devanagari to say them right ("यूपीआई", spaced "एन पी सी आई"), so the
spoken `"text"` keeps that spelling, `"caps"` and on-screen labels use the Latin one, and script.json `"written"`
(`{"यूपीआई": "UPI"}`, whole words) gives deliver.py's closed captions and transcript and engage.py's caption gate the
written form; `"qa_alias"` maps Whisper's Latin back for VOICE OK. Titles, descriptions, pinned questions and thumbnails
are Roman-script Hinglish built on what people type ("UPI kaise kaam karta hai"), with one variant mixing Devanagari or
English. **Spoken Hindi (owner, 2026-12-15):** narration is the Hindi people say to a friend, never textbook Hindi;
engage.py fails Hindi scripts made from 2026-12-18 that use a bookish word (उपयोग, यदि, केवल, आवश्यक...) and names the
everyday one (`BOOKISH_HI`); the owner's ear still judges a sample. **Flowing, suspenseful Hindi (2026-12-19):** write the Hindi narration in Hindi (never translated), on the thriller spine in `docs/craft/film-grammar.md` §4 "Hindi Shorts"; engage.py fails scripts under 7 words per comma-or-stop phrase; Hindi Shorts voice with `"emotion": "talk"` (the owner talking, not reading; chosen by ear 2026-12-19), `"speed": 1.1`, `"gap": 0.05`, `"max_pause": 0.15`. A **translated
version of an existing video** keeps its shots: copy the project (without `data/ renders/ review/`), replace `script.json`,
give each line `"keys"` mapping the shot's English cue words to the spoken ones (`{"melatonin": "मेलाटोनिन"}`, used by
`Wd()`), and `"labels"` translating on-screen text (shots wrap it in `tr('BLUE LIGHT')`). Longer narration re-times
every shot automatically.

**Emotion.** `"engine": "emotion"` narrates with Chatterbox (local, MIT; install once with `bash SKILL/scripts/setup.sh
--emotion`, ~3 GB): `"emotion"` per sentence (calm · neutral · warm · excited · dramatic · intense, or 0.25-2), optional
`"voice_ref"` (a 5-15 s clean recording to speak in that voice, only with the speaker's permission, or a folder of mood clips calm/serious/warm/surprise/urgent.wav that each sentence's `"emotion"` picks from, as the Hindi narrator `~/.faceless-shorts/voices/hi-narrator`; or `"kokoro:am_michael"`),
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
Caption size and height per video: script.json `"caption": { "size": 84, "y": 1180 }` (defaults 150 / 1400; Shorts from
2026-12-07 use small captions near the action, `docs/craft/film-grammar.md` §0).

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
**Spoken, not read (owner, 2026-12-06: "the way you explain and the sound feels disconnected, not engaging").** Our gas
pump Short broke the rule above: eleven stand-alone statements, each spoken alone with the same pitch, loudness and 0.2 s
pause. So: put the viewer in the scene ("You're filling up, and... click."); link every step to the last with a spoken
turn ("Here's the trick.", "Now watch what happens when...", "and then..."); vary the pauses (a "gap" of 0.1 inside a run,
0.5 before a reveal); set `"flow": true` so voice.py speaks each thought as one pass, and give the thought's first line
an `"emotion"` (or a free-text `"tone"` with the qwen voice) that changes as the story turns. Samples and measurements:
`docs/research/voice-engagement.md` in the workspace.
Original writing only: take a format you like, never another creator's script or shots. Every fact is checked against a
reliable source (list them in `script.json` "sources"). Health topics: accurate, no gore, no scary misinformation.

## 2b. Engagement rules (always; from `docs/engagement-research.md` in the workspace)
Every plan and script follows these, and `SKILL/scripts/py SKILL/scripts/engage.py <proj>` must print **ENGAGE OK**
(after voice.py + words.py, before building shots). Flag the lines in script.json so the gate can check them.
1. **Hook in the first 2-4 s:** open on the most surprising concrete moment (the failure, the result, the twist), then
   rewind to explain. Line 0 gets `"hook": true`. Never open on a title, a logo or a slow build-up.
2. **Shorts: 30-60 s, aim 40-55 s** (2026-12-12, `docs/decisions.md`: on our channels viewers watch 16-23 s of any Short, so a 90-150 s Short shows them about a fifth and stalls in YouTube's first test of ~1.3K views; up to 90 s with `"engage": { "long_ok": "<why>" }`; a Hindi length test up to 180 s with `"engage": { "long_test": "<why>" }`, decisions 2026-12-18). A longer story becomes a numbered series (`"engage": { "series": { "part": 1, "of": 3 } }`, a small
   `PART 1/3` tag on screen), each part ending on an open question the next part answers. **Long videos (`"format": "wide"`):
   12-15 min, never under 8** (mid-roll ads start at 8:00), told as a story: `"open_loop"` in the first 20 %, its `"payoff"` in the last 30 %,
   a `"rehook"` at least every 90 s; calm pace (`"speed": 0.93`, `"gap": 0.45` with the emotion engine).
   **Product links are shown, not only listed** (2026-11-23): every video sets `"upload.products"` or
   `"upload.no_products": "<reason>"`; a line that tells the viewer the link is in the description carries `"link": true`
   (or a string for custom words) and shows a yellow badge while it is spoken and 2.5 s after (`"link_hold": <seconds>` on the line shortens that when the next scene must start clean, 2026-12-05); a long video with products needs one.
3. **Two calls to action:** a light one mid-video where interest peaks (`"cta": "mid"`) and a specific one at the end
   (`"cta": "end"`: follow for the next part, or one real question). A comment ask is always a real question viewers can
   answer from their own life, never "comment WORD to get X" (engagement bait: demoted on Instagram/Facebook).
   The end ask says **Subscribe** and gives a specific reason ("Subscribe to see how the AI you use really works"),
   or names the next numbered part ("This was Dark File one. ... File two is coming."); a bare "follow so you don't miss
   the next one" gives no reason (2026-11-18). Keep the end line short so it still starts in the last 20 %.
   **Hook gate (2026-11-30, `docs/research/hooks-and-viewers.md` §6; vertical scripts with `"made"` 2026-11-30 or later, or that carry a `hook` block).**
   script.json `"hook": {"pattern": "build-break|danger-now|impossible|belief-flip|cold-open", "subject": "<the known thing, as named in line 0>",
   "frame0": "<what frame 0 shows: the subject mid-action, full screen, at most 3 caption words>", "demand": {"url": "<outlier>", "views": <int>, "subs": <int, optional>,
   "checked": "YYYY-MM-DD"}, "asks": "<the viewer question it answers>"}`. `engage.py` prints `HOOK OK` when all pass: HOOK-1 line 0 names the
   subject in its first 12 words; HOOK-2 the pattern matches line 0 (and "you" in line 0-1 unless impossible/cold-open); HOOK-3 line 0 does not start
   with a number; HOOK-4 first sentence 6-25 words, line 0 ends by 5 s; HOOK-5 no acronym or other proper noun in lines 0-1; HOOK-6 line 1 has no
   year, hedge, answer ("because") or restatement of line 0; HOOK-7 `hook.frame0` names the subject and line 0's scene is not a text card (the frame
   itself is checked by eye on `review/all.jpg`); HOOK-8 the outlier has 1,000,000+ views (or 10x `subs`) and was checked within 90 days. The
   checklist's point 9 (an arguable, sourced claim by line 2) is not automated: check it by hand against `"sources"`.
4. **Human feel:** speak to the viewer ("you" / "आप" / "तुम") in at least 3 lines; a recurring host character reacts and
   looks or points at the camera on the hook, the mid CTA and the ending; use the workspace's channel voice (Peel the Stack English: Kokoro `am_michael` + `"voice_fx": "broadcast"`; the
   owner's clone, `"engine": "clone"`, and the emotion engine stay available where they fit).
5. **An emotional beat at least every 15 s in a Short, 25 s in a long video** (`"beat": "surprise" | "tension" | "relief" | "humour" | "awe"`), each with
   a visible reaction or reveal on screen. High-arousal emotions are what get shared.
6. **Don't cut faster for its own sake:** a cut every 1.5-3.5 s is enough; hold a reveal long enough to read it.
7. **Measure:** after upload, add the video's numbers to `docs/video-metrics.csv` (viewed vs swiped away, average
   percentage viewed, subscribers gained) and compare against our own earlier videos, not outside "benchmarks".

## 3. Build
Shortcut: `SKILL/scripts/py SKILL/scripts/build.py <proj>` runs steps 3-6 and the delivery files in order (Real Footage adds a `footage` step after `ai`: `footage.py fetch` + `build`, with the fast-cut gate; page captures come from `node SKILL/tools/webshot.mjs`, see `styles/real-footage/STYLE.md`), stopping at the first
failure (`--from` / `--to` a step). Publishing: `SKILL/scripts/py SKILL/scripts/youtube.py upload <proj> [--at <UTC>] [--playlist <name>]` (official API, full quality, scheduling;
one-time setup in the file's header and `setup.sh --youtube`); `deliver.py` writes the description it uploads.
SEO (build step `seo`, right after `deliver`; alone: `SKILL/scripts/py SKILL/scripts/seo.py <proj> [--offline]`): researches YouTube search
autocomplete (cached in `data/seo-cache.json`), then writes `upload.seo` (primary keyword, secondary phrases, questions, FAQ, "In this video"
paragraph, Reels hashtags), `upload.hashtags` (3-5: broad, topic, series; `#shorts` on Shorts) and `upload.tags` (10-15, at most 500 characters),
re-runs `deliver.py`, and warns about a title over 60 characters, a primary keyword missing from the title or the intro's first 150 characters,
and missing `upload.localizations` (`{"hi": {"title", "description"}, "es": {...}}`, written by the builder, sent by `youtube.py`). Hand-written SEO:
set `upload.seo.locked: true`.
Render check (build step `qa_render`, right after `video`; alone: `SKILL/scripts/py SKILL/scripts/qa_render.py <proj> [--lines]`): ffmpeg/ffprobe only, on
`renders/<name>.mp4`. Prints one line per check and `RENDER OK`: size and fps (1080x1920 Short / 1920x1080 wide, 24 or 30 fps), audio and video
lengths agree (0.25 s) and match `data/lines.json`, no black stretch over 0.5 s (a fade in the last 1.5 s is fine), no still picture over 2.5 s
in a Short (6 s in a long video), integrated loudness -14 LUFS +/- 1 and true peak at most -0.2 dBTP (`tools/mix.py` normalises to -14 / -1 and the AAC
encode adds a little), captions (every line timed, the narration spans the film, one `.srt` cue per line once `deliver.py` has run), and a
per-line **motion score** (mean frame-to-frame change, 0-255 scale): lines under 0.4 are listed as static (the quietest line of a good 3D Short
measures 0.6-1.0) and a Short fails when more than 25 % of its narration is static (long videos only report it); `--lines` prints every line's score.
Fix the cause and re-render (`build.py --from video`); the thresholds are constants at the top of the file.
Tests: `SKILL/scripts/py -m unittest discover -s SKILL/tests` (regression tests, seconds; run after changing any checker).
`SKILL/scripts/study.py <url | our mp4> --label x --lang hi|en` measures how a Short is presented (words/s, pauses, voice share, pitch, the sound bed under the voice, loudness swing, cuts) and saves contact sheets to `~/.faceless-shorts/study/`; another creator's copy is deleted after measuring (`docs/decisions.md` 2026-12-14). Targets for our Shorts: `docs/research/presentation-study.md`.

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
   catches a wrong word mid-sentence that the take checker, which checks only first and last words, lets through; outside
   English it checks whole sentences, since cut points inside a Hindi sentence come from Whisper word times and a word near
   a cut fell into the neighbouring line's window, 2026-11-27)
   (own recording: `words.py <proj> --audio their.m4a`; captions-only: `estimate.py <proj>`).
4. Rewrite `src/shots.js`: one shot per line (or two for long lines), each placed with `cut(i)` and its key moments on
   words with `Wd('word', line)`. Reuse the kit (`src/core/kit.js`); add new components there, in the style's look.
4b. `SKILL/scripts/py SKILL/scripts/engage.py .` must print ENGAGE OK (section 2b). A video with AI illustrations then runs
   `SKILL/scripts/py SKILL/scripts/aiclip.py .` (AI OK; section "AI illustrations"). Besides the rules above it gates the plan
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
  Long videos get designed thumbnails instead: see "Long widescreen videos" below.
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
5. **Report.** The result contains `id`; the link is `https://www.youtube.com/watch?v=<id>`. A vertical video of 3 minutes or less becomes a Short automatically (no extra field).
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
channels · page · person · quote · versus · big · punch · logo · locked · shield · panel · cta · site · racks · drops · bars · aiclip (section "AI illustrations"), plus overlays on any scene (kicker,
pill, big, x, warn, ok). **A picture the library lacks = one new `SCENES.name` function**: in the video's `src/shots.js`
first, moved into `scripted.js` when a second video needs it. Never leave a scene blank while it waits for a late word.
**Open a Short on `punch`** (`{ "type": "punch", "lines": ["IT", "FORGETS", "YOU"], "bg": "red", "hi": 1 }`): a full-colour frame of huge words, complete on frame one, on a short first line (about 1.5 s). A pale or half-empty first second gets swiped (first analytics read, 2026-11-18). Use `punch` again for the two or three biggest beats mid-video (a new fact, the twist) and keep its words to what is said on that line; avoid `"bg": "yellow"` when the line's captions carry yellow keywords. The first punch-opened Short held 84.6% average viewed against 33% before.
Reference: `references/nova-part-2/` (8 minutes, 74 scenes, no shot code).
**Bold look** (`"look": "bold"` in script.json; used for the money explainers from 2026-11-19, modelled on the full-colour
business-economics channels): each chapter gets its own colour (`BOLD_BG` in `scripted.js`, or a scene's `"bg"`) with slowly
moving diagonal stripes; card, bars, flow and quote text sits on white shadowed panels; `big` numbers are white and count
up from zero (`"$297B"`, `"92%"` keep their format); bar values count up as the bars grow; list rows slide in from the left;
and each new shot pushes the old one off to the left (0.35 s) instead of the punch-in and flash. Without `"look"` a video
renders exactly as before. **Illustrated money scenes** (`src/core/money.js`; a video imports it in `src/shots.js` after
scripted.js): pump · split · swipe · shrink · store · loop · gate · hotdog · chart · grid100 · card3d · gap · many · cash · math ·
tip · scale · receipt · timeline · photo. Each shows the mechanism happening (money leaving a pump, a fee skimmed on a card tap, coins taken
by each cost); their options are listed at the top of the file. **Objects library** (`src/core/objects.js`, 2026-11-22,
owner: videos "all look similar"; import it after money.js): phone · laptop · part · chip · router · battery · cooling · notify ·
stock · statement · renewals · checkout · auction · supply · ship · route · browser · appstore · search · thread · outage ·
gauge · robot · countdown · breach · queue · world · skyline · factory: devices, money flows, goods, internet, systems and
places, each showing its mechanism on its words; options at the top of the file, every scene on one sheet in
`styles/inside-out/objects-gallery.jpg`. Reach for the object the line names before a card or bars. **Real photos** (2026-11-20, for a natural, real feel between
animated scenes): a `{"type": "photo", "query": "warehouse store aisle", "pan": "in"}` scene, then
`scripts/py scripts/photos.py <project>` fetches one free stock photo per scene into `data/photos/` (Pexels key, else the
Pixabay key in `~/.faceless-shorts/pixabay.key`, else Openverse with no key), sets `"file"`, and records credits in
`data/photos.json`, which `deliver.py` adds to the description. Stock people and places only illustrate; never make
them the subject of a claim, and never show a brand logo as if it were official. **Real people and companies** (2026-11-21,
owner: "whenever we mention someone, their image should be there"): `{"type": "who", "commons": "Jensen Huang", "name":
"JENSEN HUANG", "role": "NVIDIA CO-FOUNDER", "on": "Jensen"}` shows their real photo in a framed card with name and role;
a `"photo"` scene with `"commons"` instead of `"query"` shows a real place full-bleed. `photos.py` takes these from
Wikimedia Commons, free licences only (CC0, public domain, CC BY, CC BY-SA), puts the photographer and licence on screen
(`"note"`) and in the description. For `who`, the file title must contain the name (Commons search is full-text); when a
person has no free photo, keep a drawn scene rather than a lookalike. Always look at each photo before building.
**Backdrops** (same day): `"backdrop": { "commons": "TSMC Fab 18" }` on a chapter (or one scene; `false` turns it off)
puts that real photo, blurred and tinted in the chapter colour, behind the drawn scene, so a real picture is on screen
all the time; give every chapter of a long video one. **The host** (2026-11-24, owner: the cartoon "looks like a child and cartoon, with very few movements") is a realistic
presenter: one fixed man, the channel's face in every video, Microsoft Rocketbox `Male_Adult_07` (MIT; late thirties, grey
jacket over an open-collar shirt; never one of the crowd's avatars) with the HeadBox facial blendshapes from the same
repository (visemes, blinks, brows, smile). `scripts/py SKILL/scripts/rocketbox.py host` installs him once (`char-host`, 6 MB,
head texture 2048 px) and his clips (`anim-host`: Rocketbox motion capture of a man talking, shrugging, thinking).
`shared/src/core/presenter3d.js` draws him with three.js in his own small WebGL canvas (transparent, soft key, fill and two
rim lights) and composites him into the 2D frame: waist up in the wide layout's corner and the decoder Shorts, cut at the
knees with a soft fade in the `cta` scene. His performance is a pure function of film time, planned in
`shared/src/core/presenter.js` from the word timings: talking clips while he speaks (a new clip and stretch every 6.5 s,
cross-faded), a breathing idle in pauses; each phrase gets an accent chosen from its words (a number: he counts it on his
fingers; I/we: hand to chest; this/here/look: points at the picture; never/every/billion: a chop on the beat; a question: a
shrug; but/actually: open palms), as IK on top of the clip with posed fingers and wrists; a guard keeps hands out of his
torso. Moods: shock (both hands up, or a hand to the chest, for 1.6 s; eyes wide), point (points at the picture for 2.6 s),
think (hand to chin in pauses), worry (brows up, frown), happy (smile). Face: visemes from each word's spelling timed across
it, the jaw with the vowels, blinks at irregular seeded moments (held shut one frame), eyes on the camera with small
saccades, head turned toward the camera over the clip's own motion, brows and a nod on stressed words. Cost (measured with 2 browsers): a
47 s wide video rendered in 21 s against 18 s with the cartoon (+17 %); a decoder Short 34 s against 33 s. **`"host": "toon"`** in script.json keeps the cartoon
(`shared/src/core/host.js` `man()`, animated by `presenter.js` `perform()`); the cartoon also stays for the in-scene characters
(`person`, `chat` scenes and video shot code), the x-ray body props (gum, stomach) and the retired host thumbnail layouts.
**Watermark:** every frame carries the
channel mark and name (`shared/src/core/brand.js`, the same mark as the channel icon), and `youtube.py watermark` sets
YouTube's clickable channel watermark on all videos.
**`engage.py` gates** (2026-11-19): a `"strategy"` block, a
new scene at least every 9 s (long) / 5 s (Short), at least 40% illustrated scenes, at most 2 text-only scenes in a row
(see the workspace AGENTS.md); since 2026-11-20 also an illustrated or photo first scene (no text card on line 0) and,
in a workspace with `channel/series.json`, a valid `"series"` (its playlist is where `youtube.py upload` puts the video;
`"channel": "<key>"` names a channel other than the language's default, e.g. `"mirror"` for Mechanism since 2026-12-03,
and the series must be active there; upload it with `youtube.py --channel <key> upload`);
since 2026-11-21 real photos (`who`/`photo`: one in a Short, 10% of scenes in a long video, or `engage.photos_ok` with
the reason) and, in Shorts too, an `"open_loop"` line in the first 25% answered by a `"payoff"` line in the second half. `clean.py` frees disk after publishing: it does a dry run unless given `--apply`, and `--archive DIR` moves the renders out of the project. `voice.py` now rejects an unknown `"emotion"` name before the first take (valid: calm, neutral,
warm, excited, dramatic, intense, or a number).

## Studio 3D (in review, 2026-11-21)
`styles/studio-3d/` is the new 3D standard the owner asked for after rejecting the dark Night File look: product-render
quality, 16:9, physically based materials (metals, clear-coat, glass), studio reflections at reduced strength
(`scene.environmentIntensity`), soft-shadowed spotlights, gentle bloom (threshold ~0.9), a light lens blur, filmic
tone curve and grain. Models in `src/core/models.js` (graphics card, phone with a live chart, coins with a physical
drop, server racks with blinking LEDs, the 3D brand mark, a walnut desk, a wristwatch with moving hands and sapphire
crystal, a laptop with a live dashboard, a glass of water with ice, a ceramic mug, a metal bank card, stamped gold bars,
banknote bundles in a generic design); sound comes from `OP.cues()` (whoosh at cuts, clinks on each coin bounce, watch
ticks, a glass ring, gold impacts, a riser into the logo) mixed by `tools/mix.py` with `"music": "cinematic"`; the film renderer is shared with the other 3D styles
(`shared/src/core/film3d.js`). Render speed (the 10 s showcase, archived 2026-11-22 in ~/PeelTheStack-archive): about 13 s on the GPU at
`QS='&res=1.5&shadow=4096'`). **Masters in 4K:** `MASTER=1 QS='&out=2&res=1&shadow=4096' node SKILL/tools/capture.mjs video ...`
(3840x2160, near-lossless frames, x264 slow CRF 14; 10 s in about 44 s): YouTube streams 4K uploads at a much higher
bitrate, so they stay sharp even on 1080p screens. The grade adds a light unsharp mask (`sharpen`, default 0.45) and
little grain (grain smears after YouTube's compression). Lessons from the first pass: full-strength environment light and high bloom washed
everything into haze, and a strong lens blur hid the detail.

**Scripted 3D videos** (same day): a video folder's `src/shots.js` is one line, `export { buildShots } from
'./core/scripted3d.js';`, and each script.json line can carry `"scene3d": { "type": ... }`: hero (one model, with
moves orbit/push/rise/macro/top, lights warm/cool/gold/clean and a `set`), chart3d, vault, desk, aisle, fab (amber = the yellow
lithography bay), map, who (a real Commons photo in a gallery frame), title, cta; options in `src/core/scenes3d.js`.
Captions, chapters, progress bar, watermark and sound cues work as in 2D; the gates (`engage.py`) count `scene3d` like
`scene`. Scenes are built when first drawn and only the last four are kept in GPU memory (building ~100 at boot timed the
page out). `capture.mjs` never serves the engine's `src/shots.js` to a video, so every 3D video needs its own one-line
file. Reference: `videos/tsmc/`. **Every line shows what it says** (owner, 2026-11-21: a first cut reusing a few generic
models, a graphics card for revenue, a bank card for a chip deal, looked irrelevant and dull): use the story scenes
(euv, campus, island, xray, package, calendar, pools, power, ship; memory: hbm, wafers, phones, whose screens are plain unless
the line gives `"screen"` figures), price tags on objects,
and phone or laptop screens with the line's own numbers (unset screens stay plain, never a made-up chart); add a model
when a line needs one rather than reusing an unrelated one. Before voicing, render one frame per line on estimated
timing (`estimate.py` in a scratch copy, then `capture.mjs frames` at about 85% of each line) and check each against
its line: the full contact sheet of a 10-minute video is too small to judge.

**Action and camera plan (Studio 3D Shorts, 2026-11-25; `engage.py` gate).** Every line of a vertical `studio-3d` script carries `"act"` (what moves on
screen: a verb and the thing, e.g. `"the candy bar sags and drips"`) and `"cam"` (the camera move, one or more of this vocabulary, joined with `+`):
`push` (dolly in), `pull` (dolly out), `orbit` (circle the subject), `track` (travel alongside or through the action), `crane` (rise or drop),
`tilt` (pivot up or down), `pan` (pivot sideways), `handheld` (small drift, for tension), `static` (locked off; use it for a reveal or a number, not twice
running). Gate: every line has both, never `static` on two lines in a row, never the same main (first) move on three lines in a row. It applies to scripts
whose `"made"` date (stamped by `new_video.sh`) is 2026-11-25 or later, or that already use `act`/`cam`; older folders and long videos are exempt. Write the plan
before building shots: each shot's camera rig then follows its line's `cam`, and the line's `act` is the animation that must be visible when the word is spoken.
`qa_render.py` later measures whether the picture really moved (motion score, see Build).

**Film grammar (2026-12-01):** shot sizes, motivated camera moves, screen direction, lens, 3D explanation, lighting, music arc and the frame-by-frame review checklist and storyboard template are in `docs/craft/film-grammar.md` (workspace root); fill its storyboard before writing `"act"`/`"cam"`.

**Short ending rules (owner, 2026-11-25: "competitors frame Shorts so people watch to the end"; `engage.py`, same date gate, any vertical style):** the main `"payoff"` line
starts in the last 20 % of the Short (viewers leave once the question is answered); a `"rehook"` (a "but / so" turn or a new question; an `"open_loop"` also counts) at
least every 22 s; the last line carries `"loop": true`, has no outro or goodbye after the payoff (the payoff is the last line or the one before it), any end question is
woven into that line, and its wording flows back into line 0 so a replay reads naturally. Long videos and older folders are exempt. The engines match this
(2026-11-28): a Short opens on its full first picture, never a fade from black (inside-out, studio-3d), and a studio-3d Short with a `"loop"` line ends without a
fade to black, so the replay cuts straight into line 0.
**End card (owner, 2026-12-03: our Shorts "just end unexpectedly", never pointing to the long video or asking to subscribe,
comment or share; replaces the loop ending for Shorts made from that date, and for any script that uses `"end_card"`):**
after the payoff come 1-2 `"cta": "end"` lines, at most 8 s, that ask a real question for the comments and ask viewers to
subscribe ("Would you have gone down there? Tell me below, and subscribe for the next machine we open."); when
`"upload.related"` names a long video, one of them points to it and carries `"link": "FULL VIDEO: LINK BELOW"` (the
badge). One end line has `"end_card": true`: `brand.js` `endCard()` draws a red SUBSCRIBE button with a ringing bell and
a COMMENT pill from that line to the last frame (inside-out, studio-3d, real-footage; vertical only), and `"outro"` is at
least 1.5 s so the card stays up after the last word. No `"loop"`. `engage.py` enforces it.

**Invention kit (`styles/studio-3d/example/src/core/invent.js`, moved from the microwave Short 2026-11-25):** objects for "How It Was Invented" Shorts, built from geometry and
canvas textures, every moving part a pure function of the time it is given: `microwave()`, `retroOven()`, `radarange()`, `candyBar()` (melt 0..1), `chocolateBar()`,
`magnetron()`, `hornRig()`, `waves()`, `popcorn(n)`, `egg()`, `kettle()`, `radio()`, `liner()`, `deedBox()`, `radarTower()`, `plane()`, `house()`, `fridge60s()`,
`scale()`, `patentSheet()` and the helpers `hash`, `clamp`, `smooth`, `box`, `steel`, `copper`; the file header lists the rest. Import it as `'./core/invent.js'` from the video's `src/shots.js`
(served from the engine; a same-path file in the video folder still overrides it). Reuse an object only when the line names that same object; build new ones in this file.

**Elevator kit (`styles/studio-3d/example/src/core/lift.js`, moved from the elevator Short 2026-11-25):** for "Inside the Machine" Shorts: wire ropes that bend, snap and whip with glowing frayed ends (`strand()`, `fray()`), `sparks()`, T-section guide rails, the car frame with roller guides and safety wedges, a plate counterweight, a grooved traction sheave with motor and brake, the overspeed governor (flyweights, rope jaw), spring and oil buffers, `landingDoors()` and `cabInterior()`. Import it as `'./core/lift.js'`. Lesson from that video: a pale, evenly lit opening reads as nothing at phone size; light the first shot low-key around the one event.

**Water-rescue kit (`styles/studio-3d/example/src/core/sink.js`, moved from the sinking-car Short 2026-11-25):** for "Survive It" Shorts: a teal water surface with ripples, splash, ripple rings, bubbles and a foam waterline; a vehicle loader with a folding guardrail; a hand-built car cabin (dashboard, belt that follows the driver and retracts, sliding window, child seat with harness, `phone911`); `pressureArrows`, `punch` and `keyRing`, `testPane` (tempered bursts, laminated webs) and `glassLabel`; `armTo` / `beltPoints` pose a Rocketbox driver with arm IK. Import it as `'./core/sink.js'`. Lesson from that video: a fully matte water surface reads as grey fog; keep roughness about 0.25-0.4 with a dimmed sky reflection instead.

**One-world Shorts (2026-11-29, the bar in the workspace's `docs/research/viral-shorts-teardown.md` §3; worked example `videos/short-survive-igloo`).** One scene for the whole Short, its state a pure function of film time (a `state(t)` the shots call), the camera on rails, the inside shown in cutaway:
- **`core/world.js`** `cutaway(renderer, { box: { x, y, z: [zCut, zFar] } })`: `cut.add(mesh | group, { cap, grain, bands, bandColor })` slices geometry by the box and caps it (each mesh gets a back-face twin drawn flat in the cap colour, so a closed solid reads as cut through: snow blocks, the snowpack with its strata); `cut.set(k)` slides the cut open (0..1). Call `set` after the frame's visibility is decided (a cap copies its piece's `visible`; called first, the order probe failed). Pieces must be watertight with outward faces; skinned people are never cut; keep `ao` 0 and `aperture` 0 while a cut is open (post passes ignore clipping). `rail(keys, { shake })`: a camera on a Catmull-Rom path through `[t, { p, l, fov, ease }]` keys (absolute film time; `ease: 'cut'` is a hard cut inside the rail, so a hook gets a new framing every 1-1.5 s); `cam.go(t)`, and `cam.blur(t)` gives the image motion over the shutter for the motion blur. `toScreen(cam, p)` projects for 2D labels.
- **Holes, rims and stacked solids** (2026-11-30, the tunnel Short `videos/short-built-wrong-tunnel`): `cutaway(renderer, { box, holes: n })` reserves n cylinders, `cut.hole(i, a, b, r)` carves one (flat ends; `null` clears it) out of every piece added with `{ holes: true }`, its surface and its cap (a bore through the strata, a shaft from the bank, a sinkhole), `cut.inHole(p)` tests a point; a hole only removes the solid, so put its inner wall in as a mesh. Caps now draw their grain where the eye crosses the cut (not on the solid's far side), darken near a hole's edge so an opening reads as one, and win over a touching neighbour's coplanar face (polygon offset; stacked strata showed z-fighting streaks without it).
- **Peel back, our rewind** (`world.js` `peel(ctx, k, t, { label })`, drawn in a shot's overlay): the frame slides back in horizontal layers under a cyan duotone with a turning rewind mark, while the world runs backwards (evaluate `state()` at a reversed clock; pure functions of time make that free). Sound: the `rewind` cue. Use it for "built wrong first": the failure, the peel back, then the right build.
- **Labels and cards** (`core/ui2d.js`): `partLabel(ctx, toScreen(cam, p), 'SHIELD', color, k)` (one part name at a time, pinned to its 3D part) and `photoCard(ctx, im, k, pan, caption, credit)` (a real photo or engraving), shared by one-world Shorts (the igloo Short predates them and keeps its own copies).
- **Motion blur** (`shared/src/core/film3d.js`): `look.blur = { dx, dy, zoom }` smears the frame along the camera's motion (16 taps; off below 0.0015), so whips and fast pushes streak like a real camera.
- **Shot flags** (`main.js`): `dip: false` skips the exposure dip at a cut (shots that continue one camera), `whoosh: false` skips the automatic cut whoosh (the video's own sound design).
- **`core/outfit.js`**: `outfit(p, { torso, legs, hands, feet })` recolours a person's own clothes by body region (strongest bone per vertex; the photographed folds stay), `hood(p, { color, fur })` puts a parka hood with a fur ruff on the head bone, `helmet(p, { color })` a construction hard hat: one protagonist, one signature colour.
- **River-tunnel kit `core/tunnel.js`** (2026-11-30): a river valley sliced along a tunnel, in metres: `strata()` (topsoil, gravel, clay, chalk as closed slabs, each capped in its own colour; carve them with `{ holes: true }`), `river()` (a volume tinted by the eye's path through the water, a rippling surface with a sinkhole dip), `grass()`, `pebbles()` set in the section face, `boreHoles()` / `boreWall()` / `faceDisc()` for a bore along the V-shaped axis (`axisY`, `slopeAt`, `onAxis`), `crack()`, `chunks()`, `jets()`, `waterFill()` (a flood cut flat at a level), and the parts of a tunnel boring machine and a finished road tunnel: `shaft()`, `rings()` (concrete segments erected one by one, rubber gaskets), `shield()` with thrust jacks, `cutterhead()`, `bulkhead()`, `screw()`, `belt()`, `deck()` (road, kerb, ceiling, lights), `ventTower()`, `pump()`, `pipe()`, `shovel()`. Every part is a pure function of the state it is given.
- **Car kit `core/car.js`** (2026-11-30, the trunk Short `videos/short-survive-trunk-release`): a mid-size sedan built for `cutaway()` (x along the car, tail at +x; the camera's side +z): every piece round the trunk is a closed solid, so a box cut at z > `CAR.CUTZ` shows the trunk in section (floor, lid, tail panel, bumper, the far wheelhouse) while the cabin stays whole. `sedan()` returns the pieces to `cut.add`, the `lid` (gooseneck hinges; `lid.set(0..1)`), `taillights.set(k)`, `nearRear` (hide it while cut). `latch()` is the rotary latch drawn from GM's patent US 6,369,395 with its cover off: the fork bolt ("claw") grips the `striker()` loop on the sill, a spring detent ("catch") holds it, the pull cable lifts the catch (`set({ pull, open })`). `releaseHandle({ kind: 'oem' | 'kit' })` is the glow-in-the-dark interior release (the T-handle with the down arrow and the running-person pictogram, or an add-on ring pull) with its own green `PointLight`; `cord().span(a, b)` hangs it. Lessons: keep the glow's emissive low (about 0.6) and bloom at 0.18 or the whole frame turns green fog; give surfaces seen from inside a satin finish (a clear coat put every lamp's highlight on the lid's underside); never leave two solids' faces coplanar (the seatback against the cabin's rear face z-fought in blocks); a dark set measures low on the motion gate, so move the camera on arcs (strong parallax) rather than slow pushes.
- **Water and machine sound** (`tools/mix.py`, 2026-11-30): river, water, gush, splash, swim, gasp, shovel, rewind, grind, clank, hydraulic, wrench, spray, squeak, squelch, knock, conveyor, scrape, car, cough; music `"workshop"` (a light build-montage bed) for "built wrong first" stories.
- **Metal and harbor sound** (`tools/mix.py`, 2026-11-30, the Statue of Liberty Short `videos/short-inside-liberty-skin`): metalcreak (a big sheet-metal structure groaning), rivet, tear (a sheet ripping off its rivets), flap (a loose sheet flapping away), harbor (laps, breeze, a far horn), ping (a rivet popping out), zap (current crackling between metals), crumble, storm (wind, rain, far thunder). That Short's own kit (`src/core/liberty.js`) measures a downloaded statue's skin from inside (`sections()`: the inner radius at any height and angle) to fit a pylon, a secondary frame and an armature of straps to it, cuts a sheet out as its own mesh with the statue's texture (`sheetPanel()`), and keeps the camera's line of sight clear of girders (`sightline()`, a `grow()` filter); move them into the engine when a second video needs them. Cars (2026-11-30): idle (an engine heard from inside the car, dur), breath, latch (a latch letting go), thump (a hand on sheet metal), cable, lidup (a lid swinging up on its springs), cicada (a summer insect bed, dur).
- **House fire** (2026-11-30, the close-the-door Short `videos/short-survive-close-door`): its own kit, to move into the engine when a second video needs it. `src/core/fire.js`: `smoke(box)` a ray-marched smoke volume filling a room (a ceiling layer whose rolling underside comes down to `bottom`, billows lit from above and by the fire below, `burn` for flames rolling through the layer at flashover, a `plume` column, `leak` wisps creeping in under a shut door; it draws its back faces with no depth test when the camera is inside it); `fire({ base, half, h, from, patchy })` ray-marched additive flames over a couch, a bed or a whole floor, spreading from a point; `embers()`; `heatView(ctx, k)` the finished frame as a low-resolution heat camera (dim the night lights at the same time so only fire-heated parts read hot). `src/core/house.js`: a one-storey house of closed solids (walls with door and window openings, floor, foundation, ceiling, attic insulation, roof, a soil slab) for `cutaway()` to slice along its front, with downloaded furniture, doors on hinge pivots and sliding window sashes. Lessons: seen from above, a smoke-filled room is a grey box; the eye-level section (ground, rooms, attic) is what makes a smoke layer and flames read; a door open past about 60 degrees is edge-on from the front and reads as no door; a GLSL uniform may not be called `half` (reserved word: the shader fails silently and nothing draws). Sound (`tools/mix.py`): smokealarm (the temporal-three pattern, rounded and kept low), roar (a room on fire).
- **Kitchen sound** (`tools/mix.py`, 2026-12-06, the pressure-cooker Short `videos/short-inside-cooker-hi`): steam (dur, a steady jet hissing from a vent), whistle (dur, a pressure-cooker whistle: a breathy shriek near 2.4-3 kHz, kept under the 5 kHz rule), rattle (dur, a whistle weight jiggling on its pipe). That Short's own `src/shots.js` holds a GPU steam emitter (point sprites whose positions are a pure function of film time: jets, rising plumes, bursts) and a cooker built from closed lathe solids for `cutaway()`; move them into the engine when a second video needs them.
- **Emitters and pack cars** (2026-12-06, the snow-car Short `videos/short-survive-snowcar-hi`): `core/emit.js` `emitter(n, focal, { size, color, edge, alpha, u })` is the cooker Short's GPU point-sprite emitter moved into the engine (steam, exhaust, snow dust; every particle a pure function of time; `set(t, k, uniforms)`). `sink.js` `packVehicle(..., { square: true })` turns a pack car to its tightest footprint and takes the wheels inside its own outline: cars-generic's hatchback lies turned 35 degrees in its pack and `withWheels` picked a neighbour's wheels (the body came out 3.6 m wide); off by default so earlier videos render unchanged. That Short's x-ray is a cyan rim `ShaderMaterial` swapped onto the car's meshes per shot, and seated people are fitted to the seat by moving the root so the posed pelvis lands on the cushion.
- **Zipper** (2026-11-30, the zipper Short `videos/short-invented-zipper`): its own kit `src/core/zipper.js`, in centimetres at macro scale (move it into the engine when a second video needs it): `tooth()` is a slice of Sundback's Y-wire (two jaws on the tape's bead, a head with a real bump on one face and a hollow on the other), `chain()` two instanced rows (row 1 is row 0 turned over the chain axis, so each bump nests in the next tooth's hollow) placed from a row-offset function, `zipOff({ xs })` the offsets for a slider whose throat is at xs (closed below, converging in the Y, a V above; `loose`/`burst` for a worn slider splitting behind itself), `chain.section(k)` a clip plane through the teeth with flat lit cut faces in two brass tones (the bump-in-hollow jigsaw), `slider()` (plates, flanges, dividing wedge, bail, pull tab; the lid lifts off), `hooks()` hooks and eyes that pop and swing, `guide()` Judson's 1893 guide, `coat()` bevelled wool slabs whose front edges bend with the rows, `tapes()`, `ruler()`, `tearDecal()`, `bits()`. Lessons: the Poly Haven fabric scans carry their own colour maps and sheen colours (stretch poplin's sheen is green): keep only their normal and roughness maps and set colour and sheen yourself (`relief()`); a whole flat coat seen from far reads as cut paper, so keep wide shots oblique and short; instanced teeth get per-instance colour (`setColorAt`) so no two look alike; a Poly Haven model pack can hold extra variants spread around its origin (the rubber boots' dirty pair): remove them and recentre before placing. Sound (`tools/mix.py`): zipper (dur, `"rate"` clicks per second), snick (one tooth locking), rip (cloth tearing).
- **Icebreaker** (2026-12-01, the Short `videos/short-inside-icebreaker`): its own kit `src/core/icebreaker.js` (move it into the engine when a second ship video needs it), in metres with the Polar Star's proportions: `hull({ k })` one lofted surface whose bow morphs from a knife (k 0) to the raked spoon (k 1), `set({ k, dent })` (dent pushes the plates in amidships), the keel lifting aft over the propellers; `halfB(x, y, k)` the hull lines (also ported to GLSL in the shots, so the sea surface and the section's water glass discard inside the dry hull); `sectionBand()` the red cut steel edge of a transverse section with the ice belt thickening at the waterline; `interior()`, `tanks()` (heeling tanks, `set(fillL, fillR)`), `propellers()`, `superstructure()` (the downloaded `ship-research` model from its second deck up, plus our own deckhouse); `iceCells()` the ice in the path as irregular plates, each placed per frame from the ship's planned path (bend under the bow, snap, tip, slide down the hull, float up smaller in the channel), `iceSheet()`, `rubble()`. Lessons: the **aquarium view**: give the hull its own copy of the cut planes and leave it whole while the sea and ice are cut, so the red side and the bow shape read against the water section (cutting the hull too showed only a white interior); cut the hull only for the transverse sections (the world turned 90 degrees so world z is the ship's length). **NaN black blocks**: a vertex normal of zero (where both sides of a lofted hull meet at the keel or stem) or a zero-area triangle under a normal-mapped material (a fan over collinear edge points) turns into NaN in the shader and blacks out a screen-aligned rectangle of the frame: fix zero normals after `computeVertexNormals()` and triangulate polygons with `THREE.ShapeUtils.triangulateShape`, never a fan. Poly Haven's snow_02 colour map carries dark grit streaks: keep its normal and roughness maps and set the colour.
- **Iron pillar** (2026-12-13, the Hindi Short `videos/short-invented-ironpillar-hi`): two more NaN/lighting traps. A sky shader's `pow()` of a negative value returns NaN, which bloom spreads into black rectangles: clamp the base with `max(x, 0.0)` first. A hand-built lathe or loft must wind its triangles counter-clockwise seen from outside; wound the other way the object is lit from inside and any shell built on the same geometry (a rust or paint layer) vanishes.
- - **Bunker kit `core/bunker-*.js`** (2026-12-01, moved from `videos/cheyenne-mountain` when its Shorts needed the same world): a video's `src/shots.js` is one line, `export { buildShots } from './core/bunker-shots.js';`, and each line's `"scene3d"` picks a type: `peak` (Cheyenne Mountain in metres: a forested massif with the Front Range behind and the town on the plain, cut open four ways: `front` slice before chamber A, `step` notch over the grid, `slice0` through chamber B, `granite`; stage `rock|dug|built`), `plan` (the complex in x-ray, a blast front racing through the main tunnel), `hall` (a chamber with a building on springs), `coil` (one spring), `jolt` (bolted against sprung building on a shaking slab), `door` (25-ton plug doors with rams, by hand, in section), `dig`, `plant` (water, pools, power, air), `sky` (a Blue Marble globe: tracks, radar, missiles, orbits, the pulse, Santa's sleigh; the 1950s HQ; a town map), `ops` (the 1955 room with its glass board and red phone, the 1966/1980 rooms, the 46-cent chip), `photo` and `film`; `hq`, `townmap` and `adnumber` name the 1950s HQ, the town map and the ad's printed number as sets of their own, so a script's shot kinds say which set is on screen. Cavities are inside-out closed solids so `cutaway()` caps the rock and shows them as holes; where two cavities meet, each one's walls inside the other are discarded in the shader (`patchCav`). Any scene3d takes `"keys"` (its own camera path) and a peak `"mode"`: 9:16 Shorts frame every shot that way; overlays keep clear of the captions in both frames (`SAFE`). The video supplies `data/map/earth.jpg` (Blue Marble, 4096 px) and its photos and film clips.
**Snow kit `core/snow.js`**: an igloo from real dimensions (curved blocks laid in one rising spiral with seams, key block, glaze skin, tunnel arch, sleeping platform, vent, ice window), the snowpack as one closed slab (pit, trench, sastrugi) with `lids()` before digging, a gradient sky with sun glow, stars and aurora, a ground blizzard (`flakes()`, `spindrift()`), `puffs()` (snow bursts at given times), `flow()` air arrows, `haze()` coloured air volumes, `qulliq()` (seal-oil lamp with flames, glow and light), `knife()`, `hide()`. Every part is a pure function of the time it is given.
- **Measure before calling it done** (teardown §0): 27x48 frames every 0.25 s; picture-change median at least 10 and near-still steps (change under 2 on the 0-255 scale) at most 3 %. The igloo Short measured 10.3 and 0 % after its slow rails were sped up (first render 9.1 and 3 %).
- **Sound** (`tools/mix.py`, header): foley and ambience stand-ins (wind, gust, crunch, crawl, snowthud, puff, stab, saw, crack, collapse, creak, dig, teeth, cloth, rumble, strike, ignite, flame, drip, subdrop, icecrack), a `"silence"` cue (music and effects drop out, the voice stays; an effect with `"keep": true` plays inside it), `"lp"` on any cue (heard through a wall), `"file"` cues for library recordings from `~/.faceless-shorts/sfx/` (Sonniss; refused outside that folder; a missing file plays its `"fallback"` synth), and music `"sfx:youtube/<track>.mp3"` or `{ "file", "fallback" }` (a missing track mixes the fallback bed and prints MUSIC PLACEHOLDER). **Real sound by default (owner, 2026-12-06):** `tools/sound_library.json` maps 28 cue types (latch tick snick thud impact clank slam creak metalcreak drip whoosh gust slide rip scrape wrench steam riser icecrack sizzle grind wind river water harbor bubbles hum car) to cut takes of Sonniss recordings, rotating takes so repeats differ; plan cues with these types and avoid the toy synths (pop ding sparkle boing plop gulp) unless the scene is playful. `"synth": true` on a cue or `"sound": "synth"` in script.json keeps the synth; the mix line reports how many cues were real. Tests: `tests/test_mix.py`.

**The approved look: map-to-street with real models** (owner, 2026-11-21: "very good, keep improving that and work in
the same way for other videos"). Reference: `references/short-maps-traffic/` (YouTube K21lZDtyJxo). One continuous camera
move tells the story: a flat app or map view (the thing the viewer knows) dives into a 3D world built from **real
downloaded models**, and 2D interface overlays (banners, chips, charts, an ETA sheet) appear on the exact word that names
them (`Wd(word, line)`). Blend 2D and 3D freely; the 2D bold look (Dark File 06/07) stays good for evidence and photos.
- **Model library:** `scripts/py SKILL/scripts/models3d.py search "city bus"` lists CC0 / CC BY Sketchfab models (token
  in `~/.faceless-shorts/sketchfab.key`, never printed); `models3d.py get <uid> <name>` downloads one into
  `~/.faceless-shorts/models/<name>/` with its credit in `model.json`; capture.mjs serves the library at `/models/`.
  A video names a model as `'<name>'` in its code, and `deliver.py` credits every model so named in the description
  (CC BY requires it). Prefer unbranded models; branded ones are background only.
- **City kit:** `src/core/city.js` (map texture, street texture, block buildings that rise, vehicle packs, building
  models). three.js r170's `applyMatrix4` returns nothing: clone, transform, then add.
- **Portrait 3D:** `"format": "short"` renders 1080x1920 (`stage.js` `setFrame`), captions at y 1430.
- Write each video's `src/shots.js` as one timeline (camera keys + events from `Wd`), or a few long shots sharing one
  world (`references/short-memory-price/`: store → kit → data centre → memory stack → photo → store → factory → store).
  `core/library.js` `fit(name, size)` places any library model at a real size; `core/ui2d.js` has the 2D cards, chips
  and Subscribe button; engine `phone({ draw })` takes a video's own screen painter. Real photos such a video shows are
  listed in script.json `"photos": [{ "commons": "SK hynix" }]` (photos.py fetches them; engage.py requires one).
- Portrait frames are narrow: a wide object (a memory stick, a 12-high stack) needs the camera about twice as far away as
  in 16:9, or stand the object on end. Preview two frames per line before rendering; fix cropping and dark sets first.
- **Real light (2026-11-22, tested side by side on the Maps Short):** outdoor scenes use a photographed sky as both light
  and background: `const sky = await E.environment('hdri-sky-day'); scene.environment = scene.background = sky`
  (HDRIs come from Poly Haven, CC0, no account: `models3d.py haven-search hdri skies`, `models3d.py haven <slug> hdri-<name>`;
  the library has hdri-sky-day, hdri-sky-dusk, hdri-studio, hdri-loft, hdri-city-day, hdri-city-night). Pick "pure sky"
  HDRIs for streets: a city HDRI puts giant photographed buildings behind the model city. The look object takes
  `tone: 'neutral'` (Khronos PBR Neutral: true colours, deeper shade; won the test over ACES and AgX, which looked grey) and
  `ao` (ambient occlusion, 0..1) with `aoRadius` in scene units (about 2.5 for a street); fade `ao` out for aerial cameras (above
  ~60 m it drew black shards on the Maps Short). Try looks on any video without
  editing it: `QS='&look=tone:neutral,ao:1&env=hdri-sky-day&bg=1' node SKILL/tools/capture.mjs frames <dir> <times>`.
- **Scene library in the approved look (2026-11-22, memory-shortage rebuild):** scripted 3D videos (`"scene3d"` per line)
  now render on a bright product-shot set: `stage.js` `studio()` is a pale seamless backdrop and matte floor lit by the
  `hdri-studio` HDRI the builder loads (`{ dark: true }` keeps the old night set for night scenes); neutral rim lights
  (the cyan and violet rims read as 1980s neon); every shot gets `tone: 'neutral'`, ambient occlusion and exposure 0.9 by
  default (`scripted3d.js` `LOOK`; a scene's own values win). `chart3d` draws a chart card (title, bars growing on their
  words, values counting up, "Source: ..." from the kicker's parentheses) over the studio with the line's subject
  (`"model"`) soft behind it. Real places come from `core/worlds.js` (`dataHall`: the real-rack data hall of the memory
  Short); scenes that need library models list them in `scripted3d.js` `LIBRARY` (preloaded, then `fitNow`). Never use
  the channel logo (`title`, `hero` model `mark`) or a wafer as a stand-in for an unrelated line: it failed the
  relevance check four times in this video.
- **Sets, products and the industrial rebuild (2026-11-22, owner: objects "still look like the 90s"; videos "all look
  similar"):** gallery of everything below: `styles/studio-3d/models-gallery.jpg`.
  - **Sets** (`core/sets.js`): `hero` and `chart3d` take `"set"`: `studio` (default), `office` (oak desk by a big window,
    monitor, plant, city outside), `store` (checkout counter, stocked aisles, trolley), `street` (`"time": "day" | "dusk"`:
    pavement, kerb, lanes, parked and passing cars, buildings, real sky), `warehouse` (pallet racking with cartons, robot arm,
    forklift), `cleanroom` (steel bench in the fab bay), `night` (the old dark set). A set is built in metres and scaled to the
    subject's real size (`CATALOG.real` / `REAL` in scenes3d.js), so an 8 cm SSD sits on a desk or carton stack and a truck
    stands on the road; subjects under 0.7 m stand on the set's support, larger ones on the floor. A set never adds a second
    copy of the subject. Vary the set from line to line: the same studio floor on every line is what read as repetitive.
  - **Library products** for `hero` `"model"` (`CATALOG` in scenes3d.js, each checked from two angles): cpu, ssd, router,
    terminal, cart, truck, console, gamepad, vr, drone, racking, cobot, robot, forklift, phone2, chair, monitor, server. Branded
    art is painted over in the engine (`repaint`: the CPU's maker logo becomes a generic etched lid; the handheld's logo and its
    screen, a game's key art, become a plain launcher). glTF textures are stored flipped vertically: draw over them with
    `upsideDown` (a 180-degree turn mirrored the text), and replace the emissive map too when a screen glows.
  - **Industrial scenes** (`core/industry.js`, procedural because no free model was usable: Sketchfab "cleanroom" models are
    bare frames): `euv` (a 14 m scanner of skinned modules with panel seams, louvres, source vessel and tunnel, viewport onto the
    light path, beside the real `bus-town` model), `fab` (process tools with load ports, FOUPs, screens and signal towers,
    perforated raised floor, fan-filter ceiling, overhead hoist carriers; `"people": true` adds suited workers), `campus` (finned
    fab buildings with rooftop stacks and air handlers, glass office, utility plant, tank farm, car park, trucks, under the
    clear-sky HDRI), `ship` (the real `ship-container` model on a normal-mapped sea). Detail comes from normal maps drawn as
    height maps (`normalTex`) and panel UVs in metres (`metricUV`, `skin`). `campus` and `fab` have four camera moves each
    (`"view": 0-3`; without it one is picked from the kicker, so lines sharing a scene type get different shots).
  - **Loading and credits:** `scenes3d.js` `needs(spec)` lists what a scene loads; `scripted3d.js` preloads only what the
    script's scenes need. Every CC BY model must be named in `scripted3d.js` `LIBRARY` (deliver.py credits each name quoted in
    that file, so every scripted video credits the whole list); CC0 Poly Haven skies and textures go in `scenes3d.js` `CC0`.
    Photographed surfaces: `library.js` `surface('tex-wood', [rx, ry])` (tex-concrete is a painted brown: use only its normal
    map for pale paving). Photographed skies read grey next to a sunlit ground at intensity 1: `sky()` sets
    `backgroundIntensity` 1.7.
  - **Downloading more:** the Sketchfab search API now returns each model's licence and thumbnails, so judge candidates from
    thumbnails before downloading; `models3d.py get` is rate-limited (HTTP 429 after a burst): space downloads 15 s apart.
- **Traffic:** `core/traffic.js` simulates each lane with the Intelligent Driver Model (safe time gaps, gentle starts,
  harder braking), once per build, so slowdowns make real queues and nobody drives through anybody; `city.js` `drive(car,
  state)` spins the wheels by the distance driven and lights the brake lamps. Never move cars on independent speed curves.
  Speed chips show the simulated speed. Keep the lane's loop point off camera (hide cars near it).
- **Vehicle models:** `city.js` straightens every model onto its lane (principal axis of its vertices, up to 44 degrees;
  pack models sat up to 30 degrees askew) and turns the ones built facing backwards (`BACKWARDS`: Pickup, Offroad, SUV,
  Hatchback). Before using a new vehicle pack, line every kind up on lane lines with a travel arrow and look from above and
  from the front-right (a correct car shows its grille towards the arrow); add any backwards one to `BACKWARDS`.

**Animated people and the "decoder" Short (2026-11-24, after Tapri Economist, `docs/research/competitor-channels.md`):**
- **Realistic people (the default since 2026-11-24 evening; the owner found the low-poly ones "cartoon, like a child"):**
  15 Microsoft Rocketbox avatars (github.com/microsoft/Microsoft-Rocketbox, MIT licence, "Copyright (c) 2020 Microsoft";
  photographed skin and clothes, 7.4 k polygons, an 80-bone 3ds Max Biped rig): business men and women, office, casual and
  construction workers, ages 25-60, several skin tones, no children. Library `char-rb-<avatar>` (about 1 MB each: WebP
  textures at 1024 px, specular maps 512 px) and `anim-rb` (15 MB: Rocketbox's own motion capture, a men's and a women's
  take of idle, breathing idle, walk, fast walk, run, jog, wave, taking a document, sitting on a chair, thinking seated,
  sitting at a table, talking, phone call, dancing, nodding, shaking the head, clapping, cheering). Installed by
  `scripts/py SKILL/scripts/rocketbox.py fetch` (downloads from a pinned commit, converts FBX with Blender in the
  background, merges the clips keeping rotations and the root's travel, writes `model.json` + `LICENSE.md`; needs Blender:
  `brew install --cask blender`; the 1.4 GB of downloads are deleted afterwards). Credited (MIT asks for the notice) through
  `scripted3d.js` LIBRARY; deliver.py prints one line for all of them. `rocketbox.py host` installs the channel presenter (`char-host` + `anim-host`, see
  **The host**); a page that shows him adds both to `data/models-used.json`, so deliver.py credits him too.
- **Toon people (`"style": "toon"` on a people scene):** the first, CC0 Quaternius characters `char-suit-m`, `char-suit-f`,
  `char-casual-m`, `char-casual-f`, `char-hoodie-m`, `char-formal-f`, `char-worker-m`, `char-worker-f` ("Ultimate Modular
  Men / Women" packs) with the "Universal Animation Library" 1 and 2 (`anim-ual1`, `anim-ual2`, quaternius.itch.io). Added
  with `models3d.py import <file> <name> --title --author --url [--drop NODE] [--anims-only]` (a hand-downloaded CC0 / CC
  BY glTF repacked as a compact `scene.glb`; the suit man's pistol is dropped: `--drop Pistol`). Listed in `scenes3d.js` `CC0`.
- **`core/people.js`:** `people(scene, { style })` → `add(kind, { at: [x, z], face, seed })` (a kind: suit-m, suit-f,
  casual-m, casual-f, hoodie-m, formal-f, worker-m, worker-f; realistic kinds draw from `AVATARS` pools, a group using the
  least-used avatar first, or name one avatar, e.g. `'business-female-02'`); `cast(mix, n, seed, style)` gives n people
  with every avatar of the mix shown once before anyone repeats (photographed twins show). Per person `act(name, t, { at
  })`, `walk(path, { start, speed | end, act, then, turn })` (the clip runs at the speed that keeps the feet planted),
  `look([x, y, z], { start, end })`, `hold('box' | 'phone' | 'money' | 'folder', 'right' | 'left' | 'both')` (in the palm:
  `RIG.real.grip`); `update(lt)` once per frame. Acts (`ACTS`): idle, still, walk, run, wave, reach, sit, sittalk, sitdesk,
  talk, phone, carry, fold, dance, yes, no, formal, jog, pickup, push, type, raise, clap, cheer, point. Each act names
  the toon clip and its realistic version (`real`: a Rocketbox clip, or base + IK); `spec(act, rig)` resolves it.
  Realistic: clap and cheer are motion capture; type (at a table, hands on the keyboard point), raise, point and carry are
  two-bone IK on a clip; fold, pickup and push have no Rocketbox clip and use the Universal Animation Library retargeted
  onto the Biped rig (`retarget(clip, src, dst, RIG.real)`: rest poses lined up bone by bone, the root Bip01 carries the
  pelvis). Rocketbox clips play bone for bone (same rig) after `prepareClip()`: the root scaled to the avatar's legs, a walk
  made in place (its travel becomes its speed), a loop's last moments cross-faded into its first (no pop at the wrap). The
  jaw moves while someone talks or phones. Toon: seeded skin, hair and clothes colours per material role (never a random hue).
  **Determinism:** clips are sampled and blended in `update()` from the rest pose, never by an AnimationMixer (it skips
  bones whose value did not change since its last update, so a previous frame's IK survived and the order probe failed),
  and each person owns its materials (three.js sorts by material id; shared materials made in scene-build order changed
  which coplanar part won). Realistic hair and eyelashes are alpha-cut (`alphaTest`), not blended. Eyelid bones exist
  but are barely skinned in these exports, so nobody blinks (a limit). **GPU memory:** each render browser holds every
  avatar's textures (about 30 MB of GPU memory per avatar); on 2026-11-24, with the machine loaded by other GPU work,
  render browsers lost their WebGL context one by one and half the demo rendered with an empty window, silently. Since
  then `film3d.js` throws on a lost context (`check` and `frames` fail loudly), `capture.mjs video` redraws that block
  in a fresh browser (twice at most, then fails and deletes the half-written film), and `tests/test_tools.py`
  BlankPicture guards it. Render with `JOBS=2` while the machine is busy.
- **Acting: people who move like people (2026-11-25, `docs/research/open-source-pipelines.md` item 1).** Rocketbox's capture
  covers standing, walking, sitting and talking; the rest comes from **Mesh2Motion** (github.com/Mesh2Motion/mesh2motion-app;
  its art, rigs and animations are CC0, code MIT): 63 clips installed once by `scripts/py SKILL/scripts/motions.py fetch`
  as `anim-m2m` (2.6 MB; pinned commit; the files are meshopt-compressed and `scripts/gltf_plain.mjs` decodes them with the
  vendored decoder; `model.json` + `LICENSE.md` carry the source, and deliver.py lists it under 3D MODELS like the other
  libraries; `motions.py list` shows what is installed). Mixamo is not used (its terms forbid redistributing the clips).
  The clips are retargeted onto each avatar when a scene loads it (`retarget()`: each bone's rotation change copied in
  world space after the two rest poses are lined up, so the T-posed source fits the arms-down Biped; the pelvis travel
  scaled by leg length, so feet meet the floor and lying bodies lie on it; checked bone by bone against the source and frame
  by frame on a man and a woman). New acts, usable in `p.act()` plans and in `motion.js` (`ACTS` in people.js):
  falls and hits, held at their last pose: `fall` (buckles, lands on the back), `collapse` (to the knees, then face down),
  `thrown` (flung sideways), `blownback` (off the feet backwards), `knockback`, `hit`, `hithead`, `flinch` (the startled,
  surprised step back), `getup` (from lying), `kneel`, `grab`, `opendoor`, `climbup`, `jumpstart`, `jumpland`, `throw`;
  moving: `swim`, `breast`, `crawl`, `crouchwalk`, `cautious`, `limp`, `texting`, `sprint`; loops: `tread` (treading
  water), `freefall`, `tumble`, `dizzy`, `lie`, `crouch`, `cover`, `confused`, `shiver`, `hurt`, `exhausted`, `kneeltired`,
  `sitcry`, `sitground`, `help` (both arms waving), `helpone`, `nod`, `refuse`, `angry`, `victory`, `greet`, `pray`,
  `listen`, `shove`, `knock`, `climb` (a ladder), `climbwall`, `hang`, `jumpair`, `liftlid`, `dig`, `hammer`, `drink`,
  `write`, `drive`, `pullrope`; IK: `reachup` (both hands up to `at`, a shelf, a hatch, a car roof), `reachone`. Any
  installed clip also plays by `'<library>/<clip>'` (`'anim-m2m/walk_back'`). **From shot code** (`core/motion.js`, a pure
  function of t; call it instead of `crowd.update(t)` for that person, then IK):
  ```js
  act(p, [[0, 'walk', { v: 1.1 }], [t.hit, 'flinch'], [t.hit + 0.6, 'fall'], [t.up, 'getup']], tt, { blend: 0.35 });
  act(p, 'tread', tt, { place: { x, z, face, y: water - 0.95 } });   // one clip; y puts the pelvis at the waterline
  reachTo(p, 'R', roofPoint, { w: smooth(t0, t1, tt) });              // a hand to a world point on top of the clip
  ```
  Options: `from` (a one-shot starts there and holds its end), `speed`, `offset`, `v` (m/s for a walking clip, feet
  planted), `once`, `at` (IK target), `place` ({ x, z, face, y }, default the person's plan), `w` (over idle); a mix
  `[['tread', 0.7], ['help', 0.3]]` blends clips at once. A timeline moves the next clip by where a one-shot left the
  pelvis (a fall ends half a metre back, so the person gets up there, not at the start). Swim and tread keep the pelvis at
  standing height: set `place.y`. Remember the libraries in `window.__modelsUsed` (`libsFor([...acts])`) so the credit lands.
  Before a video leans on an act it has not used yet, look at it on a man and a woman in a scratch video (`capture.mjs
  frames`): some clips are stagey (the source is game animation); `capture.mjs probe` must still pass.
- **Scene types** (`core/people-scenes.js`, in metres; `on` cue words as everywhere; `"style": "toon"` on any of them):
  `office` { workers (8, max 16), manager: { on, act: talk|point|phone|fold, kind, holds }, look, view: 0|1 }: workers
  typing at laptops, the manager walks in from the left as his word is spoken, stops before the first row turned
  three-quarters to the camera, and the room turns to him; eye-level camera, focus pulls to him; `screen` { title, cols,
  rows, hi: { row, on, color }, kind }: over the shoulder of someone typing, a spreadsheet (`models.js` `sheet()`, on an
  anti-glare laptop screen) fills in row by row and lights the row on its word; `street` { walkers (8), shop: { label, on,
  keeper, customer }, time }: passers-by both ways (some carrying boxes, some on the phone) between the camera and a shop
  counter before a row of shopfronts, where a customer pays on cue; `crowd` { n (24, max 36), set: hall|plaza, acts: [{
  do: raise|cheer|clap|wave|leave|fold|yes|no|dance, on, share }] }: a share of the crowd reacts a beat apart, seen at eye
  level from 5-6 m with the back rows out of focus. Sounds: keyboards (`keys`) and applause (`applause`) in `tools/mix.py`.
- **Decoder layout (9:16):** script.json `"format": "short"`, `"layout": "decoder"`, `"episode": n`, `"decoder": { "headline":
  "WHY YOUR *PAY* FALLS *BEHIND*", "series": "HOW IT ACTUALLY MAKES MONEY", "colors": [red, yellow], "window": "4:3" }`
  (`core/decoder.js`): the fixed hook headline on top (marked words red, then yellow), the scene in a 4:3 window
  1080x810 (rendered 1440x1080; `"window": "16:9"` gives the first, 608 px tall window rendered 1920x1080; cameras keep 90 %
  of their 16:9 width in 4:3, so every `scene3d` type works in both), word captions under it, the channel host
  bottom-left (`"host"` per line: peek | point | hands | shock | think | worry | none; a line with a `beat` puts his hands
  up for 1.5 s), the series bar at the bottom. Watermark: the window's bottom-right corner; AI ILLUSTRATION tag: its
  bottom-left; link badge: above the window. Proof: a scratch copy of the people demo (crowd, office, screen, street,
  crowd) passed `capture.mjs check`, the order probe and a 4-browser render with realistic people
  (before/after: `review/before-after.jpg` in that scratch folder, 2026-11-24).

## Countries in conversation (Hindi channel, 2026-11-30)
The format of Villal Tales' "India Is 40 Years Late to Rare Earths" (2.5 M views; workspace `docs/research/viral-shorts-teardown.md` §6),
in our own look: countries as cartoon faces on a real satellite map argue a current story from India's side, with one fact card at a time
and flat 2D inserts for the "how". Worked example: `videos/short-rivals-tbm-hi` (its `src/core/rivals.js`: map camera, country tints,
faces whose eyes, brows and mouth act each line from script.json `"faces": { "china": "smug", "india": "shock" }` and the speaker's own
word timings, the speaker's badge on inserts, cards that stay above the caption zone, stamps, pins, a TBM cutterhead).
- **Two voices:** script.json `"speakers": { "india": {}, "china": { "voice": "hf_alpha" } }` and `"speaker"` per line (voice.py, header
  "Speakers"): a speaker with a Kokoro `"voice"` speaks its sentences in that voice; the others use the script's engine (the Hindi narrator).
- **The map:** `SKILL/scripts/py SKILL/scripts/mapdata.py fetch` once, then `mapdata.py build <proj> --box LON0 LON1 LAT0 LAT1 --countries IND CHN ...`
  writes `data/map/sat.jpg` (NASA Blue Marble, public domain) and `data/map/countries.json` from Natural Earth's **India point-of-view**
  borders (the official Government of India outline at this scale: all of Jammu and Kashmir, Ladakh, Aksai Chin and Arunachal Pradesh in
  India), and their credits to `data/credits.json`, which `deliver.py` prints. Never draw India from a de facto border file on this channel.
- **Honesty:** countries speak as countries, never a named person; the dialogue is labelled on every frame ("नाटकीय संवाद · तथ्य असली")
  and in the description (`"upload.disclaimer"`, printed under the opening); every number on a card names its source.

## Mechanism: the system world (Hindi/Hinglish channel `mirror`, 2026-12-03)
Mechanism (@MechanismIndia) explains how one of India's systems works (UPI, Tatkal, FASTag, the grid) in 40-60 s
Shorts on the Inside Out engine, in one isometric world built from `styles/inside-out/example/src/core/mechanism.js`
(look, pieces and the flow strip: `styles/inside-out/STYLE.md` §10; worked example `videos/mech-upi`). script.json
`"channel": "mirror"` gives the Mechanism watermark. Hindi narration (the IISc narrator): write English loanwords in
Devanagari (यूपीआई, पिन, एनपीसीआई, ऐप, सर्वर): Latin "UPI" was read as one word ("उपी"), while the Devanagari forms were
spoken right and passed VOICE OK; captions still show UPI / PIN / NPCI (mark those lines `"caps_ok": true`). The hook gate
reads Hindi hooks too (Devanagari words, Hindi negations for belief-flip, Hindi hedges and answers for beat two).

## AI illustrations (local LTX-Video, 2026-11-24)
Generic pictures no camera or model of ours has (a night port, a data-centre campus from the air, a city through a window),
from the free open-weights LTX-Video 2B model running on this Mac. **Rules** (workspace AGENTS.md, Core Principle 1): never a
named real person, company, product or place (those stay real Commons photos); a minority of scenes, each tied to its line;
labelled on screen; YouTube's altered-or-synthetic box ticked; never on a thumbnail.
- **Ask for them in script.json.** A full-frame clip on a line: `"scene"` (2D) or `"scene3d"` (Studio 3D) `{ "type": "aiclip",
  "prompt": "...", "seed": 7 }` (its asset is `line<i>`), or `{ "type": "aiclip", "ai": "<id>" }` naming an entry of
  `"ai_assets": [{ "id", "kind": "clip" | "plate" | "still", "prompt", "seed", "frames": 97, "aspect": "16:9" | "9:16" | "3:2" | "1:1" ... }]`.
  aiclip options: `push` (3D slow push-in, default 0.08), `speed` (default: slowed to fill the shot, never below half
  speed, then the last frame holds), `loop`, plus kicker / big. **Plates** (moving, looped with a crossfade) and **stills**: in
  Studio 3D, any scene3d takes `"plates": { "window" | "screen" | "background": "<id>" }` (`core/plates.js`: the office set's
  window view, a phone or laptop screen, the whole backdrop; any mesh a video names takes one the same way); in 2D, a scene's
  `"backdrop": { "ai": "<id>" }` (blurred and tinted like photo backdrops) and the `phone` scene's `"ai": "<id>"` (its screen).
- **Prompts:** lower case (a capital mid-sentence reads as a proper name and fails the gate), generic, concrete about
  light, camera move and detail; ask for no frames or text in plates that sit behind our own window frame. The model is
  weak at specific details (an empty chair, a count) and camera-move wording; judge every clip by eye.
- **Make them:** `SKILL/scripts/py SKILL/scripts/aiclip.py <proj>` (build step `ai`, after `engage`; `--list` shows what is
  cached or missing; `--prune` drops unused assets). The model loads once (about 70 s), then about 75 s per 4 s clip at
  1024x576 or 576x1024 and 40 s per still; it uses all 24 GB, so the script refuses to start while capture.mjs renders,
  voice.py speaks or another aiclip job runs, or below 40 % free memory (`--wait` waits). Output in `data/ai/<hash>/` (not in
  git; the hash covers prompt, seed and settings): frame JPGs at the video's fps upscaled with lanczos to the frame size
  (clips), 1280 px (plates) or 1920 px (stills), `raw.mp4` to review; `data/ai/manifest.json` (in git) records model,
  licence, prompt, seed and timings. Boot fails when an asset is missing or was made from an older prompt.
- **Engine:** `shared/src/core/aiclip.js`. Frames are JPG sequences, never a `<video>` element (not frame-exact in headless
  capture): drawing is synchronous, and `OP.frame` runs the draw through `withAI`, which loads every frame the draw asked
  for and draws again, so renders stay a pure function of time and run on 4 browsers. Every shot showing an AI picture
  gets the "AI ILLUSTRATION" tag under the watermark (Studio 3D and wide videos: top right, where the Dark Files put their
  picture-type tags; 2D Shorts: under the top-left watermark).
- **Real footage through the same loader** (2026-11-30, `videos/hoover-dam`): `aiclip.js` `addFootage(id, { dir, frames, fps })`
  registers a frame sequence a video cut itself (public-domain archive film, NASA footage: `data/broll/<id>/f00001.jpg`,
  not in git) so `aiDraw()` and `withAI()` draw and wait for it frame-exactly, like an AI clip; it is never labelled AI
  (only `sceneIds()` ids are) and skips the manifest's prompt check. Call it in the video's `buildShots` after the scripted builder.
- **Gates:** `engage.py` allows AI pictures on at most 20 % of a long video's scenes (25 % of a Short's), requires every id
  used to be defined and rejects prompts naming the video's own who/photo/product names or a brand list; `deliver.py` adds
  "AI illustrations: LTX-Video (Lightricks), generated locally" to the description; `youtube.py upload` sets
  `containsSyntheticMedia`. Licence notes: `docs/research/open-source-upgrades.md`.
- A pale studio floor ends in a visible line against a dark AI backdrop: the fog takes the backdrop's average colour, but
  pair dark backdrops with dark sets (`"set": "night"`). `cut_short.py` does not copy `data/ai/`: a Short cut from a long
  video regenerates its inline clips unless they are `ai_assets` ids and the folder is copied.

## Long widescreen videos (16:9)
`"format": "wide"` in script.json makes a 1920x1080 video from the same portrait shots, **full screen** (since 2026-11-21;
before, the scene sat in a card beside a chapter list and used under half the frame): backgrounds and photos widen to the
edges (`lib.js` `VIEW`/`SCREEN`), big text grows to fill the width, a small label shows the current chapter
(`"chapters": [{ "title", "line" }]`, each 10 s or more; `deliver.py` turns them into YouTube chapter timestamps), a host
in the corner lip-syncs and reacts per shot (`mood`: shock · happy · worry · think · point; `hostInScene` when the shot
shows him itself), one-line captions at the bottom and a progress bar with chapter ticks. Keep scene content inside
portrait y 170..1250 so it clears the captions. `engage.py`
switches to its long-video thresholds. `capture.mjs thumb` uses the page's `OP.thumbFrame(t, spec)` when it has one. **Thumbnails (2026-11-23):** script.json
`"thumb"` plus 2 `"thumb_variants"`, each in a different layout, rendered by `capture.mjs thumbs` (build.py's thumb step).
Eleven shared layouts in `shared/src/core/thumbs.js` (photo, dossier, rocket, hotspot, headline, split, closeup, cutaway, noir,
number, question; `cutaway`, 2026-12-01, is the "inside the famous object" look: a clean 3D cutaway render and the object's name small; Inside Out and Studio 3D both draw them) use real Commons photos, 3D frames or scene drawings, condensed,
serif, typewriter or outline type, a named `"palette"`, and no host; `styles/inside-out/STYLE.md` §9 lists each one's
options. `scripts/thumbs.py check` (in build.py) fails a long video with fewer than 3 layouts, more than 5 feed words, an
uncredited photo, or a `"thumb"` whose layout or palette repeats one of the channel's last 3 long videos
(`channel/thumb-history.json`, written by `youtube.py upload`). Inside Out keeps its older layouts (`poster`, `vs`,
`money`, `xcheck`, the picture card and the host layout); six host thumbnails in a row looked alike and got a 0.5% click
rate (2026-11-18), and the owner found all four alike on 2026-11-23. It is part of the Inside Out engine (`src/main.js`, `src/core/tech.js`); `references/nova-en/` is a hand-coded example, `references/nova-part-2/` a scripted one.

## Speed
`capture.mjs video` draws with 4 browsers at once (`JOBS=n` to change) when its order probe shows the project's frames
don't depend on drawing order, and otherwise with one; the file is byte-identical either way. A shot must therefore be a
pure function of time: never rely on state left by an earlier frame (set every pose value, line style and font you use).
`node SKILL/tools/capture.mjs probe` runs that order test alone and names the shot of each frame that differs. **Hide an object with
`obj.visible = false`, never with `material.opacity = 0`:** the depth, ambient-occlusion and depth-of-field passes still see a transparent
object, so an invisible puff parked where an earlier shot left it changed the next shot's picture (the microwave Short's "question" shot, 2026-11-25). Culling is handled by the engine:
three.js keeps the bounding sphere it first computed for a mesh, so `film3d.js` recomputes it for geometry a shot rewrites
and never culls skinned people (the elevator's 1854 shot dropped an edge object depending on order, 2026-11-26).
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
Present stock-footage people as the subject of a claim (they're illustrations); generate AI images or video beyond the workspace rule (generic, labelled, a minority, never a named real person, company, product or place); spend money beyond the owner's approved cloud budget; upload to YouTube or any host without the user asking and confirming; copy another creator's script, shots or frames;
overwrite a user's project without asking; ship a frame you haven't looked at.
