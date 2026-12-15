# Open-source pipelines and parts that could beat ours (second survey)

Checked 2026-11-25. This builds on `open-source-upgrades.md` (2026-11-22) and does not repeat it: the MoneyPrinterTurbo/ShortGPT class, Remotion/Revideo/Motion Canvas/Manim, HyperFrames, LTX, ACE-Step and the lip-sync models are already judged there. The new question: what gives us **characters acting out a story in moving 3D, better voice and sound, automatic shot planning, and retention**.

## Short answer

1. No open project produces the breakout-Short look (stylised 3D people, travelling camera) end to end. The nearest ones (OpenMontage, ViMax, Toonflow) are orchestrators that call paid video APIs or stock footage. Our engine already beats them on picture control.
2. Our real gap is **character animation**: Rocketbox people need a large, free, retargetable clip library, and a way to choose clips per line. CC0 libraries (Quaternius, Mesh2Motion) fix most of it today. Text-to-motion models are not usable on a Mac yet.
3. **Chatterbox is retired** (README: "As of August 2026 ... no longer maintained"). Our emotion engine and Hindi voice clone sit on it, so we need a successor plan.
4. OpenMontage's checks (slideshow-risk score, post-render self-review) are worth copying as ideas for `engage.py`.

## Comparison table

| Candidate | Better than ours? | Licence (commercial, India, US/UK) | Mac, no paid API | Effort | Verdict |
|---|---|---|---|---|---|
| Quaternius Universal Animation Library (120+ clips, locomotion, crawl, swim, sit, death, emotes; FBX/GLB/Blend) | Yes: fills the "acting" gap | CC0 (page states commercial use free) | Yes, plain files | Low-medium (bone mapping onto Rocketbox in three.js) | **ADOPT** |
| Mesh2Motion (browser app, MIT code, CC0 rigs and animations, GLB in/out, 3.8k stars) | Yes, as the retarget/rig tool | MIT + CC0 | Yes (Node or hosted page) | Low | **ADOPT** |
| three.js `SkeletonUtils.retargetClip` | Needed glue; forum reports bugs with Mixamo-style skeletons | MIT | Yes | Medium | Use with a bone-name map; test on 3 clips |
| NVIDIA Kimodo (text to motion, 282M params, 4.4k stars, v1.1 April 2026) | Potentially, for any action in text | Code Apache-2.0; SOMA/G1 weights "NVIDIA Open Model" (card says ready for commercial use); SMPL-X weights are "R&D" (avoid) | Not documented. Built for NVIDIA GPUs; about 17 GB VRAM, under 3 GB with the text encoder on CPU | Medium-high (SOMA skeleton to Rocketbox; a community ComfyUI node claims GLB export with Mixamo bone names, unverified) | **TRY** (one-day test) |
| Tencent HY-Motion 1.0 / Lite | Same idea, bigger | Custom "community licence" (reports say commercial OK, excludes very large platforms); I could not open the licence file, so territory terms are unverified | Needs 24-26 GB VRAM; our M4 Pro 24 GB is too small | n/a | **SKIP** (revisit if the licence text is clean and a small model appears) |
| Qwen3-TTS (0.6B / 1.7B; 10 languages; 3 s voice clone; voice design) | Possibly: cloning and voice-design on a permissive licence | Apache-2.0, 14.6k stars | Official repo is CUDA-only; runs through `mlx-audio` | Low (new engine option in `voice.py`) | **TRY** (successor to Chatterbox) |
| mlx-audio (Blaizzy; MIT; 8.3k stars; Kokoro, Qwen3-TTS, Chatterbox, Dia, and others; Whisper, Qwen3-ForcedAligner) | Yes: one Mac-native runtime for voice and alignment | MIT (each model's weights keep their own licence) | Yes (MLX) | Low | **ADOPT** as the runtime for TTS and alignment tests |
| Chatterbox (Resemble) | Was good; now frozen | MIT | Partly (`example_for_mac.py`) | n/a | **KEEP, migrate**: no fixes will come. Pin the version and start the Qwen3-TTS test |
| Stable Audio 3 Small SFX (459M, May 2026) | Yes for one-off effects (library stays first choice) | Stability Community Licence: free under USD 1M yearly revenue, **register**, show "Powered by Stability AI", outputs are ours | Reported to run on a MacBook Pro M4; not confirmed by me | Low | **TRY** (10 prompts; judge by ear) |
| OpenMontage (83k stars, AGPL-3.0) | Pipeline: no. Ideas: yes | AGPL: never copy its code into our repo | Free parts run locally; many stages call paid clouds | Ideas only | **ADOPT ideas** (see below) |
| ViMax (HKUDS, MIT, 13k stars) | No | MIT | Needs chat, image and video API keys (OpenRouter, Google) | n/a | **SKIP** (paid APIs) |
| Toonflow (script, storyboard, assets, video; local deploy) | No for 3D; 2D-oriented | Not verified | Partly | n/a | **SKIP** |
| Blender-MCP (MIT, 35.7k stars) | Only as an asset-prep helper | MIT; some asset sources need keys | Yes | Medium | **TRY** later for cleaning and rigging downloaded models; not for rendering (our three.js render is faster to iterate) |
| Blender-agent research (Kubrick, Story3D-Agent, StoryBlender, LL3M, SceneCraft) | Concepts only: Programmer agent writes scene code, Reviewer agent looks at renders and fixes | Code availability unconfirmed except LL3M | n/a | n/a | **SKIP**; our `check` plus frame review already is that loop |
| Mixamo (free animations) | Biggest library, but licence unclear | Forums say commercial use is allowed, no raw redistribution, no ML training; the current official terms were not found | Browser download | Low | **Avoid as a dependency** until the terms are read on adobe.com; CC0 first |
| Remotion / Revideo / VideoFlow / Openfilm / HyperFrames | No (same model as ours) | Remotion source-available; others MIT/Apache | Yes | n/a | **SKIP** (already covered) |

## What is actually missing in our 3D, and the fix

Breakout Shorts win on: a person who *does* the thing, a camera that travels through it, and a new event every 2-3 s. Our engine has the people (Rocketbox), the camera and the timing; what we lack is a deep **library of body actions** and a **planner that picks one per line**.

1. **Clip library (ADOPTED 2026-11-25):** 63 Mesh2Motion clips (CC0, which include the Quaternius set re-rigged) installed as `anim-m2m` by `scripts/motions.py fetch`, retargeted onto each Rocketbox avatar when a scene loads it (on that avatar's own rest pose, so no per-avatar files; kept in the model library like every downloaded asset, not in `SKILL/shared/`), played from shot code by `core/motion.js` (`act`, `reachTo`); SKILL.md, Studio 3D, "Acting". Original plan: Take the Quaternius clips (CC0) and Mesh2Motion's CC0 animations, map bones to the Rocketbox rig once (a name table), retarget with `SkeletonUtils.retargetClip`, and store the retargeted clips as one glTF per action in `SKILL/shared/`. This also gives crawl, swim, fall, sit, death and emotes, which are the survival and disaster beats.
2. **Action planner (build, no new dependency).** In `script.json` each line already has a visual; add an `"act"` tag drawn from the library's names (`run`, `fall`, `look_up`, `point`, `sit`...), plus a camera preset (`follow`, `push_in`, `orbit`, `through`). An LLM pass (Claude itself) fills the tags, and `engage.py` checks that no action repeats back to back. This is the "shot planning from a script" gain, with our own tools.
3. **Text-to-motion later.** Kimodo covers actions the library lacks (for example "stumbles, grabs a rail, looks back"). A Mac run is undocumented; test the CPU text-encoder route and, if it works, retarget SOMA to the Rocketbox rig. If it needs CUDA, defer: zero budget rules out rented GPUs.

## Voice and sound

- **Kokoro stays** (still ranked 10th among open-weights voices per the 11-22 survey). The change is not a better narrator but a **Chatterbox exit**: it is archived, so bugs in our Hindi clone path will not be fixed upstream. Test Qwen3-TTS (clone and voice design, 10 languages, Apache-2.0) through `mlx-audio`. Hindi is not in its listed languages, so the Hindi channel needs a separate answer; check before assuming.
- `mlx-audio` lists **Qwen3-ForcedAligner** and Whisper in one place; it is an easy way to test our alignment against the 11-22 note.
- **Stable Audio 3 Small SFX** is the first open SFX generator whose licence we can meet (register, credit, stay under USD 1M revenue). It does not replace a curated CC0 library for common sounds; it fills odd ones (an animal, a machine).
- Music: unchanged (ACE-Step 1.5 from the 11-22 plan).

## Retention and reach: borrow from OpenMontage (ideas only, AGPL)

Their own descriptions (not independently benchmarked):
- **Slideshow-risk score** across repetition, weak motion and typography overreliance. Our gates count repeats and scene kinds; add a *motion* score (share of scenes where something moves for most of the line) and fail "animated PowerPoint".
- **Post-render self-review:** ffprobe checks, frame sampling for black frames and broken overlays, audio level check, subtitle presence. We inspect frames by hand; automate the black-frame, loudness and caption-present checks in `build.py`.
- **Resumable checkpoint with a decision log:** we resume by step already.
- A claimed paywalled guide describes a "Paradox, Tension, Pivot, Twist" script formula (AI Fire); I could not read it and make no claim about it.

## What I could not verify

- Licence text for NVIDIA Open Model and the Tencent community licence (only secondary descriptions read).
- Whether Kimodo or HY-Motion run on Apple Silicon at all.
- Stable Audio 3 on Mac speed; its card says "a few seconds" on an M4.
- Mixamo's current terms.
- Reddit or Hacker News 2026 threads on the breakout 3D Shorts: searches returned no relevant threads, only tutorials and service listings, so no claim is made about how those channels make their videos.

## Ranked adoption list

1. **CC0 clip library plus Mesh2Motion retargeting onto Rocketbox** (ADOPTED 2026-11-25, see above): biggest visible gain, free, plugs into `studio-3d` characters and `scripted.js` action tags.
2. **Action and camera planner tags in `script.json`, enforced by `engage.py`** (build): turns a script into acted shots without new dependencies; includes the motion-score gate borrowed from OpenMontage.
3. **Automated post-render self-review** (black frames, loudness, captions) in `build.py` (ADOPT idea).
4. **Chatterbox exit test: Qwen3-TTS via mlx-audio**, with Qwen3-ForcedAligner compared against our current alignment (TRY). Tested 2026-11-25: see `docs/research/tts-qwen3-test.md` (Qwen3-TTS works in English, no Hindi; the aligner is already in `words.py`; samples on the Desktop).
5. **Kimodo text-to-motion one-day test** on the Mac (TRY, expect it may fail on CUDA-only code); Stable Audio 3 Small SFX 10-prompt ear test as the cheap runner-up.

## Sources (all read 2026-11-25)

- Kimodo: https://github.com/nv-tlabs/kimodo ; model card https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1
- HY-Motion: https://github.com/Tencent-Hunyuan/HY-Motion-1.0 ; licence reports https://cgworld.jp/flashnews/01-202601-HY-Motion.html
- Qwen3-TTS: https://github.com/QwenLM/Qwen3-TTS
- mlx-audio: https://github.com/Blaizzy/mlx-audio
- Chatterbox (retired): https://github.com/resemble-ai/chatterbox
- Quaternius animation library: https://quaternius.com/packs/universalanimationlibrary.html
- Mesh2Motion: https://github.com/Mesh2Motion/mesh2motion-app
- three.js retargeting threads: https://discourse.threejs.org/t/fixing-skeletonutils-retarget-and-retargetclip-functions/65149
- Mixamo licence threads: https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775
- Stable Audio 3: https://the-decoder.com/stability-ai-launches-stable-audio-3-0-with-up-to-six-minute-tracks-and-open-weights/ ; card https://huggingface.co/stabilityai/stable-audio-3-small-sfx ; licence https://stability.ai/community-license-agreement
- OpenMontage: https://github.com/calesthio/OpenMontage
- ViMax: https://github.com/HKUDS/ViMax
- Blender-MCP: https://github.com/ahujasid/blender-mcp
- Blender-agent papers: https://arxiv.org/abs/2408.10453 (Kubrick), https://arxiv.org/abs/2408.11801 (Story3D-Agent), https://arxiv.org/abs/2604.03315 (StoryBlender)
- Pipelines survey searches: https://github.com/heygen-com/hyperframes , https://github.com/redotvideo/revideo
