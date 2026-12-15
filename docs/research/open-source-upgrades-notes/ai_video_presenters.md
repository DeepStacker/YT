# Open-source AI video generation and talking-head / presenter tools (state as of 2026-11-22) for a faceless YouTube explainer pipeline

Method note: web search + page fetches (summarised by a small model; quotes are as returned). Primary sources (HF cards, LICENSE files) were read where reachable; several fetches failed (LTX HF LICENSE 404, ltx.io/model/license header error). Anything not sourced is in Gaps. Licence text summaries are not legal advice.

## 1. AI video models (quality, length, control, audio, licence, Apple Silicon, cost)

### Takeaway
For a US/UK-audience monetised channel produced from India, the only clearly usable recent open-weights video models are LTX-2.5 (LTX-2.x Community License: free under $10M revenue, worldwide grant) and Wan 2.2 (Apache-2.0, but CUDA-first and very slow on Mac). MiniMax H3 (top open-weights Elo) and HunyuanVideo 1.5 have territory exclusions that make them unsafe for videos shown to US/UK (H3) or UK (Hunyuan) viewers. On a 24 GB M4 Pro, LTX-2.5 via a quantized MLX build (Phosphene) is the realistic local path; expect several minutes per 5 s clip, with heavy caveats below.

### Cited Findings

**Leaderboard (Artificial Analysis open-weights text-to-video arena, fetched 2026-11-22; summariser output, snapshot may lag live page)**
- Rank 1 MiniMax H3 (768p) Elo 1162; 2 "Hyperflow H3" 1155; 3 "Pika H3 Flex" 1124 (these two appear to be H3-derived/hosted variants; unverified); 4 LTX-2.5 Fast 936; 5 LTX-2.5 Pro 934; 6 LTX-2.3 Pro 887; 7 LTX-2.3 Fast 833. Ranks 1-2 and 4-5 are statistical ties. No Wan, Hunyuan, Mochi, CogVideoX appear on this open-weights board — [AA T2V open-weights](https://artificialanalysis.ai/video/leaderboard/text-to-video/open-weights)
- Image-to-video open-weights (with audio, search-summary of AA): MiniMax H3 1185, MAGI-2 Preview 1099, LTX-2.5 Fast 1040. Aggregator numbers conflict with each other and may be outdated; check live pages — [AA I2V open weights](https://artificialanalysis.ai/video/leaderboard/image-to-video/open-weights)
- Older aggregator snapshot had Wan 2.6 as top open-weights at 1189 Elo; unverified and likely outdated (see Wan below).
- A secondary report says an open-weights model entered the overall top three in Nov 2026, model unnamed — could not confirm.

**LTX (Lightricks)**
- LTX-2.5 released 2026-08-11, 22B-parameter open-weights audio+video model under the LTX-2.x Community License — [VentureBeat via search](https://venturebeat.com/technology/ltx-2-5-can-generate-a-10-second-ai-video-from-an-image-in-just-6-8-seconds-on-nvidia-superchips-and-its-open-weights); [HF card](https://huggingface.co/Lightricks/LTX-2.5)
- LTX-2.5 adds native multi-shot video and a diffusion decoder — [NYU Shanghai RITS](https://rits.shanghai.nyu.edu/ai/ltx-2-5-adds-native-multi-shot-video-and-a-diffusion-decoder/)
- Features per HF card: text/image/video conditioned, synchronized audio generation (audio VAE + vocoder), I2V via `--image PATH FRAME_IDX STRENGTH` (frame 0 = first-frame conditioning; multiple images allowed); last-frame conditioning not explicitly described; examples up to 1920x1088 x121 frames, 4K via spatial upscaling; frames%8==1, dims divisible by 32; official requirement CUDA >= 12.7, Python >= 3.12; low-VRAM flags fp8-cast and CPU offload; Apple/MPS not mentioned on the main card — [HF card](https://huggingface.co/Lightricks/LTX-2.5)
- A third-party guide lists LTX-2.3 clips up to 20 s, 4K/50fps, 16 GB (distilled NVFP4) / 32 GB (FP8) / 80 GB (BF16) — [Thunder Compute](https://www.thundercompute.com/blog/best-open-source-ai-video-generation-models)
- LICENCE (mirror of LTX-2 CLA text, ScanCode DB, dated 2026-01-05; official text not read, so verify the LTX-2.5 version): entities with annual revenue >= $10,000,000 (aggregated over affiliates/common control) must buy a paid Commercial Use Agreement; below that, free commercial use; grant is "worldwide, non-transferable, royalty-free"; Lightricks "claims no rights in the Output"; use restrictions include deepfakes/impersonation without consent, medical advice, weapons, competing products and training competing models; Attachment A item 5 requires machine-generated content to be disclosed as such when published; export-control/sanctions clause only (no country exclusion) — [ScanCode LTX-2 CLA](https://scancode-licensedb.aboutcode.org/ltx-2-cla-2026.html); vendor FAQ says under $10M can self-host, fine-tune and use commercially free, measured on whole-organisation revenue — via [search summary of Lightricks FAQ](https://ltx.io/model/license). HF card adds "transfer of fine-tunes may require a paid license."
- Apple Silicon: no official MLX; community MLX ports exist (mlx-community/ltx-2.5-mlx, MrMofer q8, ddalcu 4-bit, others) and are unofficial. The mlx-community card measures at 448x320x9 frames bf16 on a 128 GB machine: peak 62.4 GB (40.7 GB with DiT eviction); DiT resident floor ~38 GB bf16; bf16 text encoder ~24.4 GB; int8 text encoder brings it to ~14.2 GB; int4 text encoder "rejected for quality"; no wall-clock numbers; the only 24 GB result is an M5 Pro decoder test — [mlx-community/ltx-2.5-mlx](https://huggingface.co/mlx-community/ltx-2.5-mlx). One search summary says a Lara runtime lists 128 GB unified memory, while MrMofer's guide recommends a low-RAM mode for q8 on a 24 GB Mac — [search results](https://huggingface.co/MrMofer/ltx-2.5-mlx-q8) (not independently verified).
- Phosphene (github.com/mrbizarro/phosphene; MIT panel, Pinokio one-click): v4.0 says LTX-2.5 is the engine, runs it plus Hailuo H3 / H3 Flex locally; fresh install ~37 GB disk; on M4 **Max**: Balanced 5-second clip ~2:20, High ~4:00; text- or image-to-video, storyboard, trained characters (face+voice) ~140 s; packs ship under the LTX-2.x Community License; earlier listing: 720p, up to 120 s (4.0 post says 150 s) — [Pinokio Phosphene 4.0 post](https://pinokio.co/posts/01kzy27vjhm98qnmq0mcrkss5s); [Pinokio earlier listing](https://pinokio.co/posts/01kqg1pwa346gn8p44tp7698nc). RAM requirement not given in the sources.
- Lightricks' own LTX Desktop on Mac needs ~15 GB free RAM but requires an LTX API key for Mac generation (not offline) — [search summary of LTX Desktop help](https://help.ltx.io/hc/en-us/articles/37088959955986)
- NVIDIA-side speed claim: LTX-2.5 10 s clip from an image in 6-8 s on NVIDIA "superchips" — [VentureBeat](https://venturebeat.com/ai/ltx-2-5-can-generate-a-10-second-ai-video-from-an-image-in-just-6-8-seconds-on-nvidia-superchips-and-its-open-weights/)

**MiniMax H3 (Hailuo H3)**
- Open weights published ~2026-07-28 to 08-03 (sources differ), 33B parameters, only the H3-Base middle stage at up to 768p is released; 2K output is hosted-only — [programminginsider](https://programminginsider.com/minimax-h3-open-weight-release-gives-developers-a-33-billion-parameter-video-model-with-full-api-access/); [TechTimes](https://www.techtimes.com/articles/322904/20260804/minimax-h3-open-weights-exclude-us-eu-uk-korea-local-deployment.htm)
- LICENSE text (read from HF LICENSE page): Applicable Territory = "worldwide, excluding the Excluded Territories"; Excluded Territories = EU, UK, Republic of Korea, **United States**; Section V.4 bars using Works or Outputs outside the Applicable Territory ("Any such use outside the Applicable Territory is not authorized"); commercial products >$20M yearly revenue need written authorisation; Section IV.2 requires commercial products/services to "prominently display 'MiniMax H3'" on the user interface; no training/distilling other models on outputs; AUP item 12 requires conspicuous machine-generated disclosure; AUP item 20 bars unlicensed professional activity incl. financial advice. The text does not explicitly say whether viewers in the US/UK count — [MiniMax-H3 LICENSE](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/LICENSE). MiniMax Q&A says the limit is "temporary" and organisations in those regions can apply for a formal licence — [QA about License](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/docs/QA-about-License.md). Hosted API is not subject to the territory limit — [search summary](https://rits.shanghai.nyu.edu/ai/minimax-ships-h3-weights-with-the-us-and-eu-excluded/).
- Earlier "<$20M" pre-release reporting conflicts in framing with the final text above (the final text sets $20M as the authorisation threshold for commercial products).

**Wan (Alibaba)**
- Wan 2.2 (July 2025) is Apache-2.0: TI2V-5B (8 GB with GGUF per one guide; 24 GB minimum per another source; sources conflict) and A14B MoE (27B total/14B active); 720p; on an RTX 4090 ~4-6 min for a 5 s 480p clip (5B); A14B ~$0.02-0.03 per 480p clip on cloud (single third-party estimate) — [Thunder Compute](https://www.thundercompute.com/blog/best-open-source-ai-video-generation-models)
- Wan 2.6 (Dec 2025) and Wan 2.7 (Apr 2026): all official coverage is hosted API/Model Studio; no official open-weights or Apache confirmation found. One commentary says Wan 2.2 (July 2025) was the last open flagship weights and disputes pages claiming Apache "Wan 3.0" weights shipped April 2026. Treat "Wan 3 open weights" as unconfirmed — [Alibaba Wan2.7](https://www.alibabacloud.com/blog/alibaba-unveils-wan2-7-video_603009); [OpenRouter Wan 2.7](https://openrouter.ai/alibaba/wan-2.7); [Towards AI](https://pub.towardsai.net/three-open-video-models-dropped-i-could-only-download-one-3e0660277964)
- Mac: Wan 2.2 is officially CUDA-only; M1 Max 64 GB GGUF test took 82 min for a 2 s clip; FP8 fails on MPS (ComfyUI issue on M2) — [lilting.ch benchmark](https://lilting.ch/en/articles/ltx2-wan22-mac-local-video-gen). No M4 benchmark found.

**HunyuanVideo 1.5 (Tencent)**
- 8.3B params, 480p/720p with SR to 1080p, ~121 frames (~5 s at 24 fps), I2V supported, step-distilled 480p I2V (8-12 steps; ~75% faster; <75 s on RTX 4090); min 14 GB GPU with offload; CUDA/Linux; no audio, no Mac mention — [HunyuanVideo-1.5 GitHub](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5)
- LICENCE (read): Tencent Hunyuan Community License; **does not apply in the EU, UK and South Korea** (use of Works/Outputs outside Territory unlicensed, s5(c)); >100M MAU needs a Tencent licence; no training other models on outputs; machine-generated content must be labelled (AUP item 12); Tencent claims no rights in outputs — [LICENSE](https://raw.githubusercontent.com/Tencent-Hunyuan/HunyuanVideo-1.5/main/LICENSE). The US is not excluded, but UK viewers are a grey area.

**Older / others**
- Mochi 1: Apache-2.0, 10B, 480p, ~20 GB FP8 / 60 GB BF16. CogVideoX: 2B Apache-2.0, 5B under CogVideoX License, 720p. — [Thunder Compute](https://www.thundercompute.com/blog/best-open-source-ai-video-generation-models). A guide exists for running Mochi 1 on macOS via ComfyUI — [Codersera](https://codersera.com/blog/run-mochi-1-on-macos-step-by-step-guide/amp/) (not read).
- MAGI-2 Preview appears on the AA open-weights I2V board (Elo 1099); licence not checked.
- SkyReels, Open-Sora 2, Step-Video, Kandinsky 5 video, LongCat-Video: searched; no 2026 information found (see Gaps).

**Upscaling / interpolation**
- SeedVR2 (ByteDance): weights listed Apache-2.0 on HF mirrors; ComfyUI wrapper (numz) is MIT, reports working MPS support and Mac fixes; MLX ports exist (mlx-community/SeedVR2-3B-mlx, benc0 7B int8) — [numz ComfyUI SeedVR2](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler); [mlx-community SeedVR2-3B](https://huggingface.co/mlx-community/SeedVR2-3B-mlx)
- `venhance`: MIT Apple Silicon CLI with native MPS Real-ESRGAN super-resolution and RIFE interpolation; RIFE code from MIT Practical-RIFE, Real-ESRGAN architecture from BasicSR (Apache-2.0/BSD-3 per sources) — [libraries.io venhance](https://libraries.io/npm/venhance). Real-ESRGAN weights licence (BSD-3) and FILM not verified.
- YouTube treats upscaling as a minor edit needing no disclosure (see section 4).

**Cloud cost**
- Thunder Compute lists LTX at "from $1.09/hr" (A100 80 GB recommended) and HunyuanVideo from $0.35/hr (A6000 48 GB) — [Thunder Compute](https://www.thundercompute.com/blog/best-open-source-ai-video-generation-models). No sourced seconds-per-clip for H100, so no reliable $/minute-of-output figure.

### Inferences
- Territory: MiniMax H3 is effectively unusable for a channel whose output is published to US viewers; the licence bars use of Outputs in the US (even if the producer sits in India) and the exclusion is about use/distribution, so publishing to a US-facing channel plausibly counts. Do not use H3 weights; Phosphene's H3 mode carries the same licence. Hosted H3 API (not territory-limited per MiniMax) is a different, paid path.
- HunyuanVideo 1.5: UK/EU/Korea exclusion puts a UK audience in a grey zone and the model is CUDA-only anyway; skip.
- LTX-2.5 is the only model that is simultaneously strong, audio-capable, worldwide-licensed, free below $10M revenue, and has Mac builds. Revenue cap is irrelevant at current channel scale but should be re-checked if the channel's parent entity grows. Fine-tune transfer needs care.
- 24 GB feasibility: the mlx-community full-precision numbers (38 GB DiT) say bf16 will not fit in 24 GB; only the quantized Phosphene packs (q8/4-bit) plausibly do. M4 Max benchmark is 2:20 for 5 s at Balanced; M4 Pro has roughly half the GPU cores and memory bandwidth, so budget ~4-8 min per 5 s clip (my estimate, not sourced) and swapping risk with a 24 GB machine also running Chrome renders.
- For generic B-roll scenes (a few 3-5 s clips per video) this is tolerable overnight; for volume (3 Shorts + 1 long a day) it is a bottleneck. Cloud: a rented A100/H100 pod running LTX is the practical bulk path; expect cents per short clip, but needs a measured benchmark.
- Wan 2.2 Apache-2.0 is the cleanest licence but unusable locally on Mac at practical speed; only a cloud option.

### Gaps
- Official LTX-2.5 LICENSE text (HF path 404, ltx.io blocked); the ScanCode mirror is the LTX-2 (Jan 2026) version; confirm it is unchanged for 2.5.
- Whether LTX-2.5 truly runs in 24 GB (no benchmark on M4 Pro 24 GB found; Phosphene RAM minimum not found).
- Realistic seconds per clip on M4 Pro (only M4 Max numbers); cloud seconds/clip and $/min of output (no sourced H100/A100 benchmark).
- Wan 3 open weights status (conflicting/unconfirmed); Wan 2.5/2.6 open status.
- SkyReels, Open-Sora 2, Step-Video, Kandinsky 5 video, LongCat, MAGI-2 details and licences: nothing found.
- Last-frame (first/last-frame) control for LTX-2.5: not confirmed on the card.
- Draw Things video support on Mac: one guide mentions Draw Things + LTX-2 with audio; unverified.
- AA video arena live pages should be re-read directly (aggregator numbers conflict).

## 2. Talking-head, lip-sync and avatar presenter tools

### Takeaway
No audio-driven model is both commercially clean and runs on Apple Silicon at useful speed. Photoreal diffusion talking-head models (InfiniteTalk, EchoMimic V3, MuseTalk, LatentSync) are CUDA-only. The best fit for an original, non-real-person host with gestures from TTS is to keep (and upgrade) the code-driven rig: Inochi2D/VRM (three-vrm, MIT) or the current canvas presenter, with viseme drive from the existing Whisper word alignment. Audio2Face is open, but NVIDIA-licensed and likely NVIDIA-oriented.

### Cited Findings
- **InfiniteTalk** (MeiGen-AI): Apache-2.0 models; built on MultiTalk/Wan; unlimited-length audio-driven video; syncs head movement, body posture and expressions, not only lips; 480p/720p; default 1000 frames (~40 s), image-to-video good to ~1 min before colour shift; multi-person; fp8 quantised single-GPU; CUDA-oriented install, no Mac/MPS/GGUF mention; 40 steps default, 4-8 with LoRAs; third-party Wan2GP and ComfyUI wrappers — [InfiniteTalk GitHub](https://github.com/MeiGen-AI/InfiniteTalk). Because it builds on Wan, check the base Wan 2.1 licence (Apache-2.0 for 2.1 weights, not re-verified here).
- **EchoMimic V3 (Flash)** (Ant Group): Apache-2.0; 12 GB VRAM (Flash) / 16 GB ComfyUI; up to 768x768; talking-body mode with 15-25 steps (heads 5 steps); no gesture control described; Linux/CUDA, no Mac — [echomimic_v3 GitHub](https://github.com/antgroup/echomimic_v3)
- **MuseTalk**: code MIT, weights usable commercially per README, bundled third-party models keep own licences; lip-sync only (mouth region), NVIDIA GPU server; ~5 min for 8 s clip on a 4 GB laptop GPU — [talking-avatar.dev](https://talking-avatar.dev/alternatives/10-best-open-source-lip-sync-alternatives-2026); [creativeainews](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- **LatentSync**: code Apache-2.0, weights OpenRAIL++ (use restrictions); 8 GB (v1.5) / 18 GB (v1.6) NVIDIA VRAM; lip-sync on existing video, not a generator of a full presenter — [talking-avatar.dev](https://talking-avatar.dev/alternatives/10-best-open-source-lip-sync-alternatives-2026)
- **Wav2Lip**: non-commercial only; commercial route via Sync Labs. **Exclude** — [talking-avatar.dev](https://talking-avatar.dev/alternatives/10-best-open-source-lip-sync-alternatives-2026)
- **SadTalker**: code Apache-2.0 but older HF bundle includes Wav2Lip's non-commercial checkpoint; NVIDIA GPU — same source
- **LivePortrait**: code and weights MIT, but the InsightFace detection models it uses are non-commercial research only; commercial use requires replacing InsightFace (ComfyUI wrapper suggests MediaPipe) — [KwaiVGI LivePortrait HF](https://huggingface.co/KwaiVGI/LivePortrait/raw/main/README.md); [ComfyUI-LivePortraitKJ](https://github.com/kijai/ComfyUI-LivePortraitKJ). It is video-driven (needs a driving video), not audio-driven, so it cannot animate from TTS alone.
- **Sonic, FantasyTalking, Hallo 2/3**: capability descriptions only; licences **not verified**. FantasyTalking depends on Wan2.1-14B-I2V — [sync.so / creativeainews listing](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- A note of caution that code licence, weights licence and training-data terms can differ, and GitHub's detector reports "Other" for two of five models in one comparison — [creativeainews](https://www.creativeainews.com/articles/open-source-lip-sync-licenses-commercial-use-2026/)
- **NVIDIA Audio2Face**: NVIDIA open-sourced Audio2Face SDK, regression v2.2 and diffusion v3.0 lip-sync models, Audio2Emotion models, training framework (v1.0), Maya plugin v2.0 and UE5 plugin v2.5 — [NVIDIA blog](https://developer.nvidia.com/blog/nvidia-open-sources-audio2face-animation-model). Model licence is the NVIDIA Open Model License; Audio2Emotion has its own licence; NIM container under NVIDIA Software License — [HF Audio2Face-3D card](https://huggingface.co/nvidia/Audio2Face-3D-v2.3-Mark/blob/main/README.md); [Omniverse A2F legal](https://docs-prod.omniverse.nvidia.com/audio2face/latest/common/legal.html). Hardware (CUDA/TensorRT) and Apple Silicon support not stated in the sources.
- **three-vrm** (pixiv): MIT; "Use VRM on Three.js"; v3 adds WebGPURenderer compatibility — [three-vrm GitHub](https://github.com/pixiv/three-vrm). Expression/viseme/spring-bone features not confirmed from the page fetched.
- **Ready Player Me**: acquired by Netflix Dec 2025; public service and APIs closed ~Jan 31 2026; only already-exported GLBs work. Alternatives: VRoid Studio (free, pixiv, VRM export), Avatar SDK MetaPerson (paid), Genies (vendor pages) — [Avatar SDK blog](https://avatarsdk.com/blog/2026/08/31/avatar-platforms-2026-whos-alive-whos-gone/); [Genies](https://genies.com/blog/ready-player-me-shutdown)
- **Inochi2D / Inochi Session / Inochi Creator**: BSD-2-Clause; free SDK usable in commercial multimedia with no licence restrictions; Creator is a paid build ($40 itch.io) though source is open; stable releases Creator 0.8.6 and Session 0.8.7 (Sept 2024), 0.9 series still in development; Live2D models not compatible; branding assets of official builds not redistributable — [issoh.co.jp guide (Oct 2026)](https://www.issoh.co.jp/tech/details/10294/); [Inochi Session](https://kitsunebi-games.itch.io/inochi-session). Live2D commercial terms not found.
- **Kandinsky S2V 1.0** audio-driven avatar video generation exists (arXiv 2610.19290); licence/Mac not checked — [arXiv](https://arxiv.org/pdf/2610.19290)

### Inferences
- Photoreal diffusion presenters (InfiniteTalk, EchoMimic V3) need an NVIDIA GPU: realistically a rented cloud GPU, giving a few seconds of video per minute of compute; they also generate a realistic human, which YouTube's AI-persona rule and disclosure rules treat much more strictly than a cartoon host (section 4). Their output would also add a "realistic synthetic person" label burden for each video.
- For lip sync on a 2D/3D character, the cheapest robust approach is rule-based visemes from existing word timings (current approach). A drop-in upgrade is a VRM/Inochi2D rig driven by those visemes plus scripted gesture clips; nothing audio-driven and open does reliable gesture on-Mac.
- LivePortrait could re-animate an original stylised character from a recorded driving clip, but only after replacing InsightFace; low value for this pipeline.
- Wav2Lip must not be used (non-commercial).

### Gaps
- Licences and Mac status for Sonic, FantasyTalking, Hallo 2/3, OmniHuman-style open models, MultiTalk (repo licence), Wan-S2V: not found.
- Audio2Face Mac/non-NVIDIA support and output format (ARKit blendshapes) unconfirmed.
- three-vrm feature specifics (expression presets aa/ih/ou/ee/oh visemes, spring bones) not confirmed from fetched page.
- Live2D commercial licence terms not found.
- No Apple Silicon benchmark for any talking-head diffusion model.

## 3. Apple Silicon / M4 Pro 24 GB reality check

### Takeaway
Only LTX-2.5 (quantized MLX builds) and SeedVR2/RIFE/Real-ESRGAN (MPS/MLX) have credible Mac support; everything else (Wan, Hunyuan, EchoMimic, InfiniteTalk) is CUDA-first with unreliable MPS.

### Cited Findings
- Wan 2.2 on M1 Max 64 GB: GGUF 82 min for a 2 s clip; LTX-2 "overwhelmingly easier" on Mac — [lilting.ch](https://lilting.ch/en/articles/ltx2-wan22-mac-local-video-gen)
- LTX-2.5 MLX memory figures above (DiT floor ~38 GB bf16) mean 24 GB requires quantized packs — [mlx-community card](https://huggingface.co/mlx-community/ltx-2.5-mlx)
- Phosphene 4.0 M4 Max timings (2:20 / 4:00 for 5 s) — [Pinokio](https://pinokio.co/posts/01kzy27vjhm98qnmq0mcrkss5s)
- PyTorch MPS performance is reported as poor versus CUDA (forum opinion, no clip timings) — [MacRumors thread](https://forums.macrumors.com/threads/m4m-and-m3u-for-image-generation-speed-sd-flux-etc.2454524/)

### Inferences
- With a 24 GB machine also used for 4-browser Chrome rendering, run AI video jobs serially and off-peak; 37 GB disk for Phosphene is more than half the ~70 GB free.

### Gaps
- No M4 Pro 24 GB measurement; recommend a one-off benchmark (one 5 s 720p clip, Balanced pack) before planning around it.

## 4. YouTube policy on AI-generated content (2026)

### Takeaway
Disclosure ("AI use" in Studio) is required for realistic synthetic scenes; it does not affect monetisation. Monetisation risk comes from the YPP "inauthentic content" rules (clarified July 2026): generic/repetitive, unsatisfying/off-putting (e.g. stitched unrelated AI clips), and AI personas on sensitive topics (finance named).

### Cited Findings
- Must disclose realistic AI-generated or meaningfully AI-altered content, including "generating a realistic scene that didn't occur", altering real footage, or making real people say things. Exempt: non-realistic/fantastical or animated content; minor edits incl. captions, upscaling, audio repair, AI for scripts/titles/thumbnails/ideas; own-voice cloning for voiceovers; gameplay. Set via Studio Attributes > "AI use" — [YouTube Help](https://support.google.com/youtube/answer/14328491)
- Label placement: on the player for photorealistic AI content and AI music; in the expanded description for non-photorealistic/animated and non-music AI audio. YouTube may auto-label (its own GenAI tools, C2PA metadata, detection); auto-labels from C2PA or YouTube tools cannot be removed — same source
- Consistent non-disclosure can mean manual labels, content removal or YPP suspension; disclosure "won't limit a video's audience or impact its eligibility to earn money" — same source
- July 2026 wording update to "inauthentic content": three categories not monetisable: (1) generic or repetitive content (template-made, slideshows, templated storylines, same situation repeatedly); (2) unsatisfying or off-putting (emotionally manipulative formulas, shock, "stitching together unrelated AI clips", realistic fake footage of disasters/celebrity deaths); (3) AI personas on sensitive topics, i.e. an AI presenting as a human expert giving health, legal, financial or political advice (example: an AI "podcast host" giving financial tips). Tubefilter stresses it is a clarification, not a new policy. Guidance: add original insight, vary videos, keep a clear narrative arc, avoid realistic fabricated events — [Tubefilter 2026-07-13](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/)
- Licence-side disclosure duty: both LTX (Attachment A item 5) and MiniMax/Hunyuan (AUP item 12) require machine-generated content to be disclosed when published — [ScanCode LTX](https://scancode-licensedb.aboutcode.org/ltx-2-cla-2026.html); [Hunyuan LICENSE](https://raw.githubusercontent.com/Tencent-Hunyuan/HunyuanVideo-1.5/main/LICENSE)

### Inferences
- Generic AI B-roll that depicts non-real, non-identifiable scenes: label "AI use" = Yes when photorealistic (player label); stylised/animated clips appear in description only. Safest to tick disclosure for any photoreal AI clip and add an on-screen "AI-generated illustration" note per the channel's existing labelling rule (also satisfies the licence disclosure clauses).
- Biggest monetisation risk is not AI video use but (a) templated look across many videos and (b) the finance niche plus an AI host: keep the host clearly a cartoon character, not a photoreal "expert", with sourced research on screen; a photoreal talking-head from InfiniteTalk/EchoMimic would move toward the AI-persona category and is not recommended.
- A pipeline that stitches unrelated AI clips is the named off-putting pattern; keep AI clips as a minority of scenes, each tied to the narration (matches existing "every picture relevant" rule).

### Gaps
- Exact text of YPP "inauthentic content" help page not read (secondary coverage only); date discrepancy (13 vs 16 July 2026).
- No data on channels that use AI video and remain monetised beyond the policy wording.

## Recommendations (summary)
1. AI video: pilot LTX-2.5 through Phosphene (quantized pack) on the M4 Pro for 3-5 s generic B-roll only; first benchmark one clip and measure RAM/swap/time; consider a rented A100/H100 for batches. Keep the 70 GB disk budget in mind (~37 GB install).
2. Do not use MiniMax H3 weights (US excluded) or HunyuanVideo 1.5 (UK/EU excluded); do not rely on Wan 2.6/2.7/"Wan 3" being open.
3. Upscale/interpolate with SeedVR2 (Apache-2.0, MPS/MLX) and RIFE/Real-ESRGAN via MIT/BSD tooling if needed; no disclosure needed.
4. Presenter: keep the code-driven host; consider a VRM (three-vrm, MIT; VRoid Studio models) or Inochi2D rig for richer gestures, driven by existing word timings. Avoid Wav2Lip (non-commercial), LivePortrait without replacing InsightFace, and photoreal audio-driven humans for finance content.
5. YouTube: tick "AI use" for photoreal AI clips, label on screen, vary scene structure and narration, keep a human-authored narrative and sources.
