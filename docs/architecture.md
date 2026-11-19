# Peel the Stack: how the system works

The single overview of the video system. Details live in the files it points to; update this page when a component changes.

## Pipeline (one video)
```
idea / topic routine ──► script.json ──► engage.py --estimate ──► voice.py ──► words.py ──► qa_voice.py ──► engage.py
 (content-plan.md,        lines, caps,     plan gates: strategy,     emotion      Whisper      every word      gates on real
  topics.py, owner)       scenes, sources   visuals, story, length,   engine +     word times   heard right     timing
                          strategy, flags   uniqueness                take check
   ──► capture.mjs check ──► cues ──► mix.py ──► capture.mjs sheet/frames ──► capture.mjs video ──► thumb ──► deliver.py
       page boots, every     sound      music +    LOOK at review/all.jpg      4 Chrome workers      picture     .srt .vtt
       cue word is spoken    effects    voice      before publishing           render frames         layout      description
   ──► youtube.py upload (full master, scheduled) │ or Studio upload of the .small.mp4 copy
   ──► docs/video-metrics.csv ◄── metrics_import.py ◄── youtube.py stats / Studio table (weekly)
```
`scripts/build.py <video>` runs the whole chain and stops at the first failed gate; `--from <step>` resumes.
`scripts/cut_short.py` makes a 9:16 Short from tagged lines of a long video. `scripts/clean.py` frees disk after publishing.

## Components
| Part | Where | Owns |
|---|---|---|
| Rules | `AGENTS.md` (workspace), `SKILL.md` (skill), `styles/<style>/STYLE.md` | what every video must do; how each style looks |
| Engines | `SKILL/styles/<style>/example/` + `SKILL/shared/` | the page that draws a video as a pure function of time; shared fonts, three.js, lib/timing |
| Scene library | `inside-out/.../src/core/scripted.js`, `money.js` | the pictures a script names (`"scene": {"type": ...}`) |
| Gates | `scripts/engage.py`, `qa_voice.py`, `capture.mjs check` | refuse a video that breaks the rules before time is spent on it |
| Voice | `scripts/voice.py` (+ `take_check.py`, cache in `data/voice-cache/`) | narration; only changed sentences are re-spoken; speed applied after the cache |
| Publishing | `scripts/youtube.py`, Chrome/Studio | upload, schedule, thumbnail, subtitles, playlist, stats |
| Channel | `channel/` (README, share posts, art, topics, metrics import), `docs/` (plan, metrics, research) | what to make next and how it did |
| Tests | `SKILL/tests/` | one regression test per bug that reached a video |

## Data that matters
- A video folder holds only its own files: `script.json`, `src/shots.js`, `data/` (timing JSON in git; audio not), `renders/` (not in git).
- Published masters move to `~/PeelTheStack-masters/` (the only copy: back it up). Credentials live in `~/.faceless-shorts/`, never in the repo.

## Limits to know
- Voice: about 20 s per sentence when takes are clean (an 8-minute video is about 35 minutes); retakes and a sleeping Mac were the big costs.
- Render: about 45 s per 2.5 minutes of video (4 browsers). Machine rule: keep load under ~70 % of 14 cores.
- YouTube API quota: about 4 full uploads a day by default (10,000 units); request more before scaling.
- Monetisation: YouTube refuses mass-produced or repetitive content; the uniqueness gate and AGENTS.md rules guard it.
