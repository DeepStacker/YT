# Project rules: Faceless Shorts workspace

This workspace (`~/WorkSpace/dupcq/YT` on the Mac, `e:\YT` on Windows) makes narrated faceless videos for three YouTube
channels with the **`faceless-shorts`** skill. This file holds only the rules in force. Each rule's date, the owner's exact
words and what it replaced are in **`docs/decisions.md`**: read it when a rule is unclear, questioned or about to change,
and add new decisions there first.

**Focus (owner, 2026-12-07, `docs/decisions.md`): Hindi first.** About 80 % of production goes to @PeeltheStackHindi (2 Shorts a
day with a stake for the viewer) until a Hindi Short passes 20K views; English flagship paused (2026-12-10). From 2026-12-21: 2 Hindi Shorts + 1 English Short a day, Mechanism 1 a week; every Short's line 2 shows the threat
and its end lines promise the next Short by name and day.

## Read first, by task
- **Any work:** `docs/plan/2026-12.md`, the single source of truth for what to make, in what order, and the month's
  decisions (changed only at the Sunday review, with date and reason).
- **Changing tools:** `docs/architecture.md` (pipeline, components, limits) and `docs/plan/system-roadmap.md`.
- **Any video:** `.agents/skills/faceless-shorts/SKILL.md` (`SKILL` below) and the chosen `styles/<style>/STYLE.md`.
  Every producer reads `docs/craft/film-grammar.md` (§0 "a story you watch, not a lesson you read" for every Short). Research lives in `docs/research/` (hooks and viewers,
  competitors, demand, open-source tools); look there before re-researching.
- **Operations:** `python3 channel/dashboard/server.py` (127.0.0.1) shows stats, the board, to-dos and income; its Upload
  button is the owner's, never an agent's. `videos/<name>/held.txt` marks a video Held.

## Channels and brand (One brand per channel)
Every video keeps its channel's one promise. The subject is whatever viewers are watching now (owner, 2026-12-21: "we
follow whatever the viewer want"; strange, shocking, bodily, impossible), never chosen for being useful; it is told
through how the thing physically works, never the news, money or drama around it.
- **@PeeltheStack (English): "How things really work."** Machines, buildings, inventions, nature's tricks, surviving
  disasters, cut open and built step by step. Active series in `channel/series.json` "active" (inside, invented,
  survive, what-if: the long "what if" videos, 2026-12-08). Audience US/UK first: US/UK stakes in the title and first line, published in US/UK prime time (Shorts
  18:30, 23:00, 01:00 UTC; long videos 20:00 UTC; flagships Tuesday and Friday 20:00 UTC). Format "inside the famous
  object": one famous object per video, plain searchable titles ("How X Works", "What's Inside X?"), a `cutaway`
  thumbnail with 0-3 words, explained fully in 3D. Voice: written as talk and spoken in whole thoughts (`"flow": true`); Kokoro `am_michael` (`"voice_fx": "broadcast"`) or the directed Qwen voice `aiden`, compared until the 13 Dec review (`docs/decisions.md` 2026-12-06).
- **@PeeltheStackHindi:** Hindi editions of the flagships plus India-first how-it-works topics, published 19:00-22:00 IST.
  Narrator: the owner's own voice cloned by AI4Bharat IndicF5 (`"engine": "indic", "lang": "hi"`, voice
  `~/.faceless-shorts/voices/owner/hi`, a fixed `"seed"`; `docs/decisions.md` 2026-12-15), scripts in everyday spoken Hindi.
- **Mechanism (@MechanismIndia, `"channel": "mirror"`):** how India's systems actually work (UPI, trains, the grid,
  elections, Aadhaar, apps), in Hindi/Hinglish; Shorts first, never displacing the flagships; series `systems`, plus the
  engineering-view series (it broke, they built, it broke again). Queue and patterns: plan §7.
- **Hinglish packaging (Mechanism and the Hindi channel):** titles, descriptions, pinned questions and thumbnails in
  Roman-script Hinglish built on the search phrase ("UPI Kaise Kaam Karta Hai?"); tech nouns and brand names in Latin
  wherever viewers read them; Hindi words in Devanagari; narration stays Hindi (`"written"` map, SKILL.md Languages).
- **Right viewer, right language:** a video carries titles only in languages it is spoken in (`upload.localizations`
  only for `upload.audio_langs`); `youtube.py languages --fix` runs in the daily routine.
- **Series:** every video names one series from `channel/series.json` (the source of truth; new series are added there
  first); upload files it in that series' playlist, Shorts in the `shorts_playlist` where one exists.

## Core principles (never violate)
1. **Code or real footage, local, free.** Visuals, timing, voice, alignment, mixing and renders are made locally (canvas
   and three.js in headless Chrome, ffmpeg, Kokoro, Chatterbox, Whisper, numpy). Never spend money or require a paid API;
   the owner has no budget, so only free tiers and services paid out of what they pay us.
   - **Real footage:** free Pexels/Pixabay stock via `scripts/footage.py`; stock people are illustrations, never the
     subject of a claim.
   - **AI video and stills:** local open-weights models only (LTX; MiniMax H3, credited, never in videos for the US/UK
     because of its licence; not Hunyuan, whose licence excludes the UK), for *generic* scenes only, never a named
     real person, company, product or place; always a minority of scenes, each tied to its line, labelled
     "AI illustration" on screen, with YouTube's altered-or-synthetic box ticked. Chosen by side-by-side tests, picture
     and sound judged separately.
   - **Library sound:** Sonniss GameAudioGDC effects and YouTube Audio Library music, mixed by `tools/mix.py`; no other
     library without the owner's yes. Packs live in `~/.faceless-shorts/sfx/` with their licences.
2. **Originality and accuracy.** Never copy another creator's script, shots or frames; their videos are downloaded only by `study.py` to study presentation, deleted after (`docs/decisions.md` 2026-12-14).
   Every fact is checked against reliable sources and recorded in `script.json` `"sources"`. Dramatised, never
   fabricated; reconstructions and illustrations are labelled. No gore or medical misinformation.
3. **Never ship uninspected frames.** Look at `review/all.jpg` (`capture.mjs sheet`) and key full-size frames before
   presenting or uploading any video.
4. **Never clobber or publish without the owner.** Never overwrite a video project without asking. Uploads happen only
   when the owner has asked for that video or batch ("upload them") or presses the dashboard button.
5. **The owner's yes is needed for:** a git push, a permanent deletion (`clean.py --uploaded --apply --remove` of
   uploaded folders is pre-approved), spending money, opening an account or service or accepting terms, and messages in
   the owner's name. Passwords, verification codes, bank, tax and identity details are the owner's alone. Standing
   approvals: replying to viewer comments as the channel, posting pinned questions, reposting YouTube-passed Shorts.

## Every video (the gates enforce these; `build.py` runs them in order)
- **Before anything is generated:** demand checked (`docs/research/hooks-and-viewers.md`, HOOK gate), `"strategy"`
  filled, `engage.py --estimate` prints ENGAGE OK, and the plan is locked (`storyboard.md` with a row per line and a
  `LOCKED: <date> preview <path>` line).
- **Hook:** the most surprising true moment in the first 2-4 s; line 2 raises the stake; no "in this video" list,
  basics or history before the first rehook.
- **Length:** Shorts 2-3 min, aim 130-170 s, at most 180 s (owner, 2026-12-21, `docs/decisions.md`: the fastest-growing new 3D channels post 2:20-2:55 Shorts); 8-second mechanism loops as a test, 2 a day; long videos 12-15 min (never under 8), calm pace
  (`"speed": 0.93`, `"gap": 0.45`), substance not padding.
- **Pictures:** each line's picture shows what that line says; a new shot every 2-4 s (Shorts) / a new scene every 9 s (long); the
  line-1 event moving on screen by 1.5 s; problem-fix chain as the default Short skeleton (`docs/decisions.md` 2026-12-07); at least
  40 % illustrated animation; never the same shot twice in a row or one kind above 25 % (Shorts) / 20 % (long); real
  Commons photos of named people, companies and places, credited; at least two scenes built for this video; no look-alike
  scene mix with recent videos. News topics use real visuals cut every 1-2 s; story Shorts are one directed 3D world.
  Shorts fill the 9:16 frame with no host; long videos use the realistic 3D presenter; every frame has the watermark.
- **Story:** a story spine with an open question early (`"open_loop"`), answered late (`"payoff"`: Shorts in the last
  20 %), a turn at least every 22 s in Shorts and 90 s in long videos (`"rehook"`). Studio 3D Shorts plan every line's
  `"act"` and `"cam"`.
- **Ending (Shorts made from 2026-12-03):** after the payoff, 1-2 end lines (at most 8 s, each under ~5 s spoken) point
  to the full video (`"link"`) when one exists, ask a real question and ask to subscribe; one has `"end_card": true` and
  `"outro"` is at least 1.5 s. Last line a complete sentence.
- **Engagement:** a light mid-video ask and a specific end ask, real questions only; `"upload.pin"` (one question
  answerable in a word) is posted and pinned when the video goes public; every viewer comment gets a short, warm,
  on-topic reply in the commenter's language, logged to `channel/comment-replies.csv`, and reported to the owner.
- **Income on every piece:** Amazon US/India and Cuelinks links for products the video discusses (`"upload.products"`, or
  `"upload.no_products"` with the reason), a `"link"` line when products exist (never "affiliate" in the video; the
  description keeps Amazon's required line), the blog article, Facebook Reels reposts of Shorts, a Hindi edition
  considered.
- **Packaging:** title ≤ ~60 characters built on the search phrase, plus 2 variants; 3 thumbnails in different layouts
  that pass `thumbs.py check`; the most striking *true* fact, never clickbait the video doesn't deliver; the SEO step
  (`seo.py`) writes keywords, hashtags, tags and FAQ; no keyword stuffing.
- **Stay monetisable:** every video has its own topic, sources, story and scenes; no repeated hook, title pattern or
  scene order in a week; Shorts cut from a long video each tell a different part.
- **After upload:** metrics row in `docs/video-metrics.csv`, playlist, subtitles, end screen and Related-video link (by
  hand in Studio), then `clean.py --uploaded --apply --archive ~/PeelTheStack-masters --remove`: the repo keeps only work
  in progress. Measure each upload against our earlier ones.

## How work is done
- **Build:** `scripts/py SKILL/scripts/build.py videos/<name>` runs every step and stops at the first failure (resume with
  `--from <step>`); several videos in one call form a safe sequential queue. Scaffold with
  `new_video.sh <style> <name> --dir videos`. One shared engine: a video folder holds only its own files; improve the
  engine in the skill, never by copying it into a video. Translated editions reuse shots through line `"keys"` and
  `"labels"`. Shorts from a long video: `cut_short.py`.
- **Team:** the main session coordinates: it picks topics, writes briefs, does the final frame check, uploads and edits
  the shared records (`channel/series.json`, `channel/published.json`, `channel/reposts.json`,
  `docs/video-metrics.csv`). Producer agents (top model) build one video each in their own folder and never upload or
  edit shared records or the engine without the coordinator. At most two heavy producers at once; check machine load
  first; one agent drives Chrome at a time; never run the Hindi voice beside other heavy jobs (it can take 20 GB).
- **Quota:** YouTube charges uploads at upload time: about four full uploads a day across channels (10,000 units, reset
  08:00 UTC); finished videos queue and are scheduled into their slots.
- **Claude runs the channel** within these rules (topics, research, builds, reposts, blog, KDP, income lines) and reports
  briefly; the owner's yes is still needed for the items in Core principle 5.
- **Standing duties, done without being asked (owner, 2026-12-04: "I won't say these all things again"):** every brand
  and every outlet (YouTube en/hi/mirror, Facebook, blog, KDP) is covered by the routines in
  `channel/routines.json` (on the Mac also linked at `~/.faceless-shorts/jobs/routines/active-routines.json`): comments answered everywhere twice a day (held-for-review
  included), analytics daily, production daily (Hindi and Mechanism included), and a weekly monetisation check per outlet
  (YouTube Partner Programme, Facebook Stars/Subscriptions/content monetisation, KDP sales and reviews) with
  the next action taken. A routine that cannot run (a sign-in, a human check) is reported once with the owner's step.
- **Instagram:** @peelthestack was permanently disabled by Instagram on 2026-12-05 (Community Standards, no further review;
  `docs/decisions.md`). No Instagram work until the owner decides on a new account. Facebook Reels via `meta.py`.

## Machine notes
- **macOS:** native Node 22+, ffmpeg, Chrome; Python env `~/.faceless-shorts/venv` (emotion engine in `venv-emotion`).
  First-time setup must pass `setup.sh` ("All set") and `selftest.sh` ("SELFTEST PASSED").
- **New computer:** `scripts/windows/install.cmd` (Windows, double-click) or `bash scripts/bootstrap.sh` (Mac/Linux);
  private files by hand with `scripts/private-pack.sh` (`docs/setup-new-machine.md`).
- **Windows (`e:\YT`):** run `.sh` scripts and `scripts/py` with Git Bash, not WSL's bash. Without a GPU, render 3D with
  `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024' FPS=24` and tell the owner the render time first.
