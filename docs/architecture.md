# Peel the Stack: how the system works

The single overview of the video system. Details live in the files it points to; update this page when a component changes.

## Pipeline (one video)
```
idea / topic routine ──► script.json ──► engage.py --estimate ──► voice.py ──► words.py ──► qa_voice.py ──► engage.py
 (content-plan.md,        lines, caps,     plan gates: strategy,     emotion      Whisper      every word      gates on real
  topics.py, owner)       scenes, sources   visuals, story, length,   engine +     word times   heard right     timing
                          strategy, flags   uniqueness                take check
   ──► aiclip.py (only when the script asks for AI clips, plates or stills: local LTX-Video, cached in data/ai/)
   ──► capture.mjs check ──► cues ──► mix.py ──► capture.mjs sheet/frames ──► capture.mjs video ──► qa_render.py ──► thumb ──► deliver.py
       page boots, every     sound      music +    LOOK at review/all.jpg      4 Chrome workers      ffmpeg      picture     .srt .vtt
       cue word is spoken    effects    voice      before publishing           render frames         checks      layout      description
   ──► youtube.py upload (full master, scheduled) │ or Studio upload of the .small.mp4 copy
   ──► docs/video-metrics.csv ◄── metrics_import.py ◄── youtube.py stats / Studio table (weekly)
```
`scripts/build.py <video>` runs the whole chain and stops at the first failed gate; `--from <step>` resumes.
`scripts/cut_short.py` makes a 9:16 Short from tagged lines of a long video. `scripts/clean.py --uploaded ... --remove` deletes a video's folder once it is uploaded (master archived, fingerprint kept in `channel/published.json`).

## Components
| Part | Where | Owns |
|---|---|---|
| Rules | `AGENTS.md` (workspace), `SKILL.md` (skill), `styles/<style>/STYLE.md` | what every video must do; how each style looks |
| Engines | `SKILL/styles/<style>/example/` + `SKILL/shared/` | the page that draws a video as a pure function of time; shared fonts, three.js, lib/timing |
| Agent reference skills | `.claude/skills/` (camera-systems, shader-programming, threejs-scene-setup, threejs-materials-lighting, threejs-gltf-loading) | reference text from gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0, installed 2026-12-12 at the owner's request, read and checked first); written for three.js r187, our vendored copy is r170, so check an API exists in r170 before using it; our renders are pure functions of time, so their animation-loop and Timer advice does not apply |
| Scene library | `inside-out/.../src/core/scripted.js`, `money.js` | the pictures a script names (`"scene": {"type": ...}`) |
| 3D models and light | `scripts/models3d.py` → `~/.faceless-shorts/models/<name>/`; `studio-3d/.../src/core/city.js`, `traffic.js`; `shared/src/core/film3d.js` | real CC0 / CC BY Sketchfab models and CC0 Poly Haven skies (HDRIs), all credited by `deliver.py`; photographed-sky lighting, ambient occlusion and a neutral tone curve; simulated traffic (SKILL.md, Studio 3D) |
| Channel presenter | `shared/src/core/presenter3d.js` (three.js, own WebGL canvas composited into the 2D frame), `presenter.js` (speech plan: phrases, gestures from the words, visemes, blinks, saccades), `rig.js` (clip fitting, arm IK, avatar materials, shared with `people.js`); `scripts/rocketbox.py host` → `char-host`, `anim-host` | the realistic host (Rocketbox Male_Adult_07 with HeadBox facial blendshapes, MIT) in the wide layout's corner, the `cta` scene and the decoder Shorts; pure function of time; `"host": "toon"` keeps the cartoon (`host.js` + `presenter.js perform()`) |
| 3D people | `studio-3d/.../core/people.js`, `people-scenes.js`, `motion.js`; `scripts/rocketbox.py fetch` → `~/.faceless-shorts/models/char-rb-*`, `anim-rb` (default, realistic); `scripts/motions.py fetch` → `anim-m2m` (Mesh2Motion acting clips, decoded by `scripts/gltf_plain.mjs`); `scripts/models3d.py import` → `char-*`, `anim-ual*` (`"style": "toon"`) | Microsoft Rocketbox avatars (MIT) with their own motion capture, Biped rig; CC0 Quaternius characters for the toon look; Universal Animation Library and Mesh2Motion clips (CC0: falls, swimming, crawling, reactions, effort) retargeted onto either rig at load; `motion.js` poses a person from shot code (one clip, a cross-faded timeline that carries a fall's travel, a weighted mix, hand IK); office, screen (spreadsheet), street and crowd scenes; frames stay pure functions of time (SKILL.md, Studio 3D) |
| Decoder Shorts | `studio-3d/.../core/decoder.js`, `shared/src/core/presenter3d.js` (or `host.js` with `"host": "toon"`) | the 9:16 layout around a 4:3 3D window (1080x810; `decoder.window: "16:9"` for the older 608 px one): hook headline, captions, the channel host, the episode bar |
| AI illustrations | `scripts/aiclip.py` (local LTX-Video 2B in `~/.faceless-shorts/venv-ltxv`), `shared/src/core/aiclip.js`, `studio-3d/.../core/plates.js` | generic clips, plates and stills for a minority of scenes, as exact frame sequences in `data/ai/`; labelled "AI ILLUSTRATION", credited, disclosed on upload (SKILL.md, "AI illustrations") |
| Gates | `scripts/engage.py` (incl. the Studio 3D Shorts action-and-camera plan), `qa_voice.py`, `capture.mjs check` (`probe`: frame-order test alone), `thumbs.py check`, `qa_render.py` | refuse a video that breaks the rules before time is spent on it; `qa_render.py` checks the finished master (size, fps, sync, black and frozen stretches, loudness, captions, per-line motion) right after the render |
| Voice | `scripts/voice.py` (+ `take_check.py`, cache in `data/voice-cache/`) | narration; only changed sentences are re-spoken; speed applied after the cache |
| Thumbnails | `shared/src/core/thumbs.js` (10 layouts any engine draws), `capture.mjs thumbs`, `scripts/thumbs.py` | 3 designed thumbnails per long video; the variety gate against the channel's last 3 (`channel/thumb-history.json`) |
| Publishing | `scripts/youtube.py`, Chrome/Studio | upload, schedule, thumbnail, subtitles, playlist, stats, per-line audience retention (`retention`); records each long video's thumbnail in `channel/thumb-history.json`; Google API calls go over IPv4 first (`scripts/ipv4_first.py`: a stalled IPv6 route made every call time out, 2026-11-26) |
| Channel | `channel/` (README, share posts, art, topics, metrics import), `docs/` (plan, metrics, research) | what to make next and how it did |
| Tests | `SKILL/tests/` | one regression test per bug that reached a video |

## Data that matters
- `videos/` holds only work in progress; uploaded videos keep a fingerprint in `channel/published.json`, worked examples are in `SKILL/references/`. A video folder holds only its own files: `script.json`, `src/shots.js`, `data/` (timing JSON in git; audio not), `renders/` (not in git).
- Published masters move to `~/PeelTheStack-masters/` (the only copy: back it up). Credentials live in `~/.faceless-shorts/`, never in the repo.

## Limits to know
- Voice: about 20 s per sentence when takes are clean (an 8-minute video is about 35 minutes); retakes and a sleeping Mac were the big costs.
- AI illustrations: the LTX-Video model loads in about 70 s, then about 75 s per 4 s clip and 40 s per still; it takes all 24 GB, so it never runs beside a render or a voice (aiclip.py refuses or waits).
- Render: about 45 s per 2.5 minutes of 2D video (4 browsers); 3D on the Apple GPU about 1 s per second of video (12x faster than CPU, docs/build-speed.md). Machine rule: keep load under ~70 % of 14 cores.
- YouTube API quota: about 4 full uploads a day by default (10,000 units); request more before scaling.
- Google sign-ins (YouTube en/hi/mirror, Blogger) die about 7 days after each `auth` (en 29 Nov, Blogger ~6 Dec, hi 7 Dec 03:55 UTC: `invalid_grant`). That matches Google's rule for OAuth apps left in "Testing" publishing status (refresh tokens last 7 days). Lasting fix, the owner's step: Google Cloud console → OAuth consent screen → Publish app (In production; an unverified personal app only shows a warning screen at sign-in). Until then each channel needs `youtube.py [--channel X] auth` weekly, and pins, replies and uploads for that channel stop when it lapses.
- Monetisation: YouTube refuses mass-produced or repetitive content; the uniqueness gate and AGENTS.md rules guard it.

## Cloud workers (set up 2026-11-22, owner: "better GPU, run concurrently, pay only when used")
**Account and project:** Google Cloud, the owner's "Biharzaika" Google account (Claude's memory has the address), project `peelthestack-studio` (kept apart from the
account's other projects), billing account "My Billing Account" (INR). Budget alert "Peel the Stack studio": ₹2,000 a
month, emails at 50/90/100% and on a forecast overrun. `gcloud` (Homebrew `gcloud-cli`) is signed in on this Mac with
`billing/quota_project` set to the project.
**Storage:** `gs://peelthestack-studio-masters` (us-central1, private, uniform access): master MP4s and the job hand-off.
**GPUs, by job:** NVIDIA L4 (24 GB) spot workers for rendering, the voice finish and parallel builds (one video per
worker, several at once; about $0.25-0.35/h each); one A100 80 GB spot machine only for AI-video batches (LTX-2.5 / H3,
about $1.5-2/h). Region us-central1 (best GPU supply and prices). Every machine is spot, starts for a job and shuts
itself down when the job ends; nothing runs idle, so idle cost is storage only (cents). **Spending (owner, 2026-11-24: "you choose the best thing and continue... keep the cost minimal"):** Claude may start spot machines for real jobs and trials inside the ₹2,000 monthly budget alert, one job at a time, always through `cloud.py`, which builds in the safety flags. Anything above that budget needs the owner's yes. Before 2026-11-24 the cloud was on hold under the zero-budget rule.
**Quota (2026-11-24):** GPUS_ALL_REGIONS 1. The first request, for 4 on 2026-11-22, was denied automatically; a re-request for 1 was approved within a minute. Preemptible L4 in us-central1: 3. Preemptible A100 80 GB in us-central1: 1. CPUS_ALL_REGIONS: 32. So one GPU machine can run at a time; ask for more once the account has some billing history.
**Quota added 2026-11-24:** spot A100 80 GB x1 in asia-southeast1 (Singapore), approved within a minute. It exists because MiniMax H3's licence excludes the US, so H3 must never run in us-central1.
**`scripts/cloud.py` (built 2026-11-24):** one spot GPU worker per job. It has these commands: `price`, `start NAME --gpu l4|a100 --region R --hours H`, `run NAME [--bg] -- CMD`, `log`, `push`, `fetch`, `stop`, `status`, `cleanup`, and `render <video>` (not yet proven end to end). The safety rules are built in. Every worker is a spot VM, and Google deletes it after `--hours` (3 at most) with `--instance-termination-action=DELETE`. Its boot disk is deleted with it. It gets only the skill's own SSH key (`~/.faceless-shorts/cloud_ssh`; project-wide keys are blocked). It carries the label `role=pts-worker`, and `cleanup` touches only VMs with that label. `--region` takes a comma list, tried in order. `start --data NAME[:GB]` attaches a persistent data disk at `/data` (labelled `role=pts-data`). The disk survives a preemption so model weights and finished clips are kept. It costs about ₹5.7/h for 400 GB until `cloud.py drop-disk NAME`. Prices come from the Cloud Billing catalog in INR, cached for a week. Spend goes to `~/.faceless-shorts/cloud-log.csv`. `status` reconciles that log with the project's operation log, so a preempted worker counts only the minutes it actually ran.
Spot prices measured 2026-11-24 (worker with an 8- or 12-core machine and its disk): L4 g2-standard-8 in us-central1 costs ₹51/h. A100 80 GB a2-ultragpu-1g costs ₹290/h in us-central1 and ₹359/h in Singapore. Spot capacity was the real limit on 2026-11-24. The first Singapore A100 was preempted after 9 minutes. Two Singapore L4s were preempted within 2 minutes. Later that day spot L4s were stocked out in every zone of us-central1, asia-south1 and asia-southeast1, and spot A100s were stocked out in us-central1.
**On-demand and keep mode.** `--ondemand` starts a standard VM, which costs more but is never preempted. On-demand quota exists for the L4 only: one in us-central1. A g2-standard-8 L4 costs ₹84/h on demand against ₹51/h spot. `start --keep` makes a worker that stops instead of being deleted. It is meant for a model we adopt and takes `--disk-type`, pd-standard by default. `stop` stops it, `resume` starts it again, `delete` removes it, and `status` prints its disk cost per month.
**Where to keep model weights (Cloud Billing catalog, 2026-11-24; ₹ per GB per month):**

| Storage | us-central1 | Singapore | Read speed |
|---|---|---|---|
| pd-standard | 3.81 | 4.19 | 0.12 MiB/s per GiB, no baseline |
| pd-balanced | 9.52 | 10.48 | 0.28 MiB/s per GiB + 140 |
| Cloud Storage Standard (regional) | 1.90 | 1.90 | Transfer to a VM in the same region is free |
| Disk image | 4.76 | 5.24 | — |

Worked example: a MiniMax H3-sized model (144 GB of weights, about 190 GB of disk with the OS and Python), 4 jobs a week (17 a month), on a ₹360/h Singapore A100:
- **Delete and re-download from Hugging Face each job (today):** no storage cost. Each job spends about 14 GPU-minutes on boot, install and the 144 GB download (628 s measured), about ₹85. That is about ₹1,450 a month.
- **Keep mode on pd-standard (190 GB):** ₹800 a month, but the disk reads at only about 23 MiB/s. Loading 144 GB would take about 105 GPU-minutes per job, roughly ₹630. This is the worst option, because pd-standard speed grows with size.
- **Keep mode on pd-balanced (190 GB):** ₹2,000 a month plus about 13 minutes to load per job. About ₹3,300 a month.
- **Weights and a packed Python env in a same-region Cloud Storage bucket, copied at job start (160 GB):** ₹305 a month. The copy goes onto the local SSD that comes with the A100 machine. The speed is estimated at 1 GB/s or more and **not yet measured**. At about 5 minutes (₹30) per job, that is about ₹815 a month: **the cheapest, and the recommendation for any big model we adopt.**
- **L4 render worker:** the install is only Chrome, Node and ffmpeg (about 2-3 min, about ₹2.5, also not yet measured). A kept 30 GB pd-standard disk (₹115 a month) or a baked image (about ₹145 a month) pays off only above roughly 45 renders a month. Keep deleting render workers for now.

`render` packs the video's script.json, src and data (not voice-cache), the skill's tools, shared files and the style engine, and the library models the code names. A studio-3d video therefore ships the whole model library, about 600 MB. On a g2-standard-8 L4 it installs Node 22, Chrome and ffmpeg. It probes which Chrome flags (ANGLE over Vulkan or EGL) put WebGL on the NVIDIA GPU and falls back to SwiftShader otherwise. It then runs `capture.mjs video`, fetches `renders/video.mp4` and deletes the worker. A baked worker image would save the install minutes on each job; it has not been made yet.

## Where it runs and how it scales (2026-11-21)
**Today:** everything runs on the owner's MacBook (Apple M4 Pro, 14 cores, 24 GB, macOS): Claude Code sessions (research,
scripts, review, publishing), headless Chrome (frames), local voice and Whisper, ffmpeg. The internet is needed for
research, photos (Commons, Pexels/Pixabay), 3D models (Sketchfab, free account; Poly Haven, no account) and YouTube; nothing else is paid.
**GPU:** 3D styles draw with WebGL on the Apple GPU (Chrome reports "ANGLE Metal Renderer: Apple M4 Pro");
`SOFTWARE_GL=1` forces the CPU (SwiftShader, for machines without a GPU). The 2D canvas is kept on the CPU on purpose
(`--disable-accelerated-2d-canvas`): the GPU path drew animated text slightly differently run to run (docs/build-speed.md).
**Bottlenecks, in order:** (1) YouTube: 10,000 API units a day per Google Cloud project (about 4 full uploads) and a
per-channel daily upload cap until the channel is phone-verified; (2) the Claude plan's weekly limit (research, writing,
frame review); (3) YouTube's rule against mass-produced content, which caps sensible volume per channel; (4) the
machine: voice (emotion engine) and rendering each use every core, so they queue (`build.py a b c`), roughly 6-8 long
videos an hour of machine time with the Kokoro voice.
**Running without the laptop:** an always-on machine is required (the voice models and Chrome need a real computer).
Options: keep this Mac plugged in and awake (free); a dedicated Mac mini as the studio (same chip family, engine
unchanged; one purchase); a cloud server (monthly cost; a GPU server only for 3D and the emotion voice); Claude
scheduled cloud agents for research and scripts, with a home machine building and uploading. Spending needs the owner.
**Several channels:** the engine and styles already serve any channel and language. Still to build: one folder per
channel (series, brand, art), one YouTube sign-in per channel (`youtube.py --channel`), ideally one Google Cloud project
per channel for separate quota, and each channel's own topics and voice so YouTube does not see copies.
**Timing:** every `build.py` step and every upload logs its duration to `docs/build-times.csv`; `scripts/py SKILL/scripts/timelog.py`
prints the median and worst time per step and video kind, for planning.
**Disk:** a long video's working files are a few GB; `clean.py --uploaded --apply --archive ~/PeelTheStack-masters --remove`
once it is uploaded (owner's standing yes for these deletions, 2026-11-22).
