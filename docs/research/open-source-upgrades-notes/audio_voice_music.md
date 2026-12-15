# Open-source audio upgrades for a faceless YouTube explainer pipeline (state as of 2026-11-22)

Scope: narration TTS/voice cloning, word alignment, music, sound effects, audio post. Target: MacBook Pro M4 Pro 24 GB, local and free, monetised channel (commercial use must be allowed). Current stack: Kokoro-82M, Chatterbox, Whisper, numpy/scipy synth, ffmpeg. Method: ~30 web searches/fetches; most licence facts come from secondary write-ups or aggregators and are marked. Always confirm the LICENSE file on the exact checkpoint before relying on it.

## 1. TTS and voice cloning: which models are commercially usable, natural, Hindi-capable, and fast on Apple Silicon?

### Takeaway
The most natural open-weights TTS models of late 2026 (Fish Audio Drama 3 / S2 Pro, Breeze TTS 2, Voxtral TTS, Higgs V3, Spark-TTS, F5-TTS, VibeVoice) are mostly NOT cleared for a monetised channel (non-commercial, revenue-capped, or research-only licences). The commercially clean set is Kokoro (Apache 2.0), Chatterbox (MIT, but now retired/unmaintained), Qwen3-TTS (Apache 2.0), Orpheus/Dia/Zonos/CSM (Apache 2.0), Magpie Multilingual (NVIDIA Open Model License), and for Hindi Kokoro, Chatterbox Multilingual and svara-TTS. The best upgrade path on a Mac is mlx-audio hosting Qwen3-TTS (instruct/voice design) with Kokoro kept as the fast fallback; Fish Drama 3 is a possible quality ceiling only if the channel stays under its revenue cap and a 35B model can be run (it likely cannot on 24 GB).

### Cited Findings

**Leaderboard (Artificial Analysis Speech Arena, open-weights board; Elo, snapshot fetched 2026-11-22; the page does not show licences)**
- Ranking: 1 Fish Audio Drama 3 (1277), 2 Drama 3 Preview (1237), 3 Breeze TTS 2 (1228), 4 Ming-3.0-tts (1179), 5 Phonon 31M English (1108), 6 Fish Audio S2 Pro (1101), 7 Step Audio EditX Mar 2026 (1100), 8 Voxtral TTS (1094), 9 Magpie-Multilingual 357M (1064), 10 Kokoro 82M v1.0 (1060), 11 Maya1 (1047), 12 OpenAudio S1 Mini (1042), 13 Higgs Audio V3 (1035), 14 Chatterbox (1019), 15 Zonos v0.1 (1000) — [Artificial Analysis open-weights board](https://artificialanalysis.ai/text-to-speech/leaderboard/open-weights). Elo values differ between the "selected voice" and "provider voice" boards and between snapshots (earlier snapshots listed S2 Pro at 1121-1123 and Kokoro at 1055) — [search summary of AA boards](https://artificialanalysis.ai/text-to-speech/leaderboard).
- Breeze TTS 2 reported as top open-weights model at 1,215 Elo by one secondary source — [AlphaSignal](https://alphasignal.ai/news/breezeblue-s-breeze-tts-2-tops-open-weights-voice-ai-with-1-215-elo). Kokoro, an 82M model, sits only ~40 Elo below the 1100-level group, so the gain from the next tier of commercially usable models is modest.

**Licences (commercial use on a monetised channel)**
- Kokoro-82M: Apache 2.0 weights, 8 languages, 54 voices, no voice cloning — [Cartesia licence comparison](https://www.cartesia.ai/learn/open-source-tts). Hindi voices exist (hf_alpha, hf_beta, hm_omega, hm_psi) — [fal.ai Kokoro Hindi](https://fal.ai/models/fal-ai/kokoro/hindi/api), [Featherless docs](https://featherless.ai/docs/audio-speech-model-kokoro). HF card shows v1.0 (2025-01-27) with no v1.1/successor found — [hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M). Community Hindi/Hinglish finetune goonj-1-82M (Apache 2.0, 15 voicepacks; community work, quality unverified) — [BH-Builds/goonj-1-82M](https://huggingface.co/BH-Builds/goonj-1-82M).
- Chatterbox (English, Multilingual V3, Turbo): MIT code and weights; commercial OK; output carries Resemble's Perth neural watermark; 500M (EN, Multilingual) / 350M (Turbo); 23+ languages in Multilingual; marked "no longer maintained as of August 2026" — [Cartesia](https://www.cartesia.ai/learn/open-source-tts). Resemble's own archive page says the models stay open and free under "Voice AI Research" but are no longer offered as commercial paid products; the "retired" README wording is only confirmed by a third-party listing — [everydev listing](https://www.everydev.ai/tools/chatterbox-tts), [Resemble archive](https://www.resemble.ai/chatterbox/?id=ChatterboxTTS). Turbo is English only, 350M, supports paralinguistic tags such as [laugh]; Multilingual 500M, release listed 26 May 2026 on NVIDIA's card — [HF chatterbox-turbo](https://huggingface.co/ResembleAI/chatterbox-turbo), [NVIDIA model card](https://build.nvidia.com/resembleai/chatterbox-multilingual-tts/modelcard). An April 2026 preprint says Multilingual does not even tokenise Telugu/Tamil, so verify Hindi quality by ear — [arXiv 2604.25441](https://arxiv.org/html/2604.25441). Community Hindi LoRA exists — [reenigne314/chatterbox-indic-lora](https://huggingface.co/reenigne314/chatterbox-indic-lora).
- Qwen3-TTS: Apache 2.0 code and weights; 0.6B and 1.7B; 10 languages (Chinese, English, Japanese, Korean, German, French, Russian, Portuguese, Spanish, Italian), NO Hindi; Base clones from ~3 s; VoiceDesign and CustomVoice variants; streaming — [Cartesia](https://www.cartesia.ai/learn/open-source-tts), [Cekura](https://www.cekura.ai/blogs/open-source-tts). CustomVoice takes an `instruct` style field (e.g. "excited and happy"); runs on Apple Silicon via mlx-audio and a community MLX app; I found no real-time-factor numbers — [qwen3-tts-mlx](https://github.com/suckerfish/qwen3-tts-mlx), [dev.to M3 test](https://dev.to/tumf/qwen3-tts-surprised-by-the-quality-of-japanese-on-apple-silicon-m3-creating-rights-free-voices-k1d). Cekura's phone-agent benchmark ranked Qwen3-TTS last of 29 on codes/addresses (49%), i.e. weak at reading numbers/IDs — [Cekura](https://www.cekura.ai/blogs/open-source-tts) (relevant: finance explainers are number-heavy).
- Magpie TTS Multilingual (NVIDIA): NVIDIA Open Model License (commercial use allowed), 357-364M, 9-12 languages (sources disagree), Hindi YES, runs on NeMo (CUDA-oriented; no MLX port found) — [Cartesia](https://www.cartesia.ai/learn/open-source-tts).
- Orpheus 3B: Apache 2.0 tag but built on Llama-3.2-3B so Llama terms may also apply; English main, multilingual (including a Hindi checkpoint) is a research preview with licence unconfirmed — [Cekura](https://www.cekura.ai/blogs/open-source-tts), [svara-TTS blog](https://huggingface.co/blog/kenpath/svara-tts-open-multilingual-speech-for-india). svara-TTS: 19 languages (18 Indic + Indian English), listed Apache 2.0, and has an mlx-audio page — [HF blog](https://huggingface.co/blog/kenpath/svara-tts-open-multilingual-speech-for-india), [mlx-audio svara](https://blaizzy.github.io/mlx-audio/models/tts/svara/).
- Dia / Dia2: Apache 2.0, English only, [S1]/[S2] dialogue tags and nonverbals; card says "research and educational use" intended; GPU/CUDA — [Cekura](https://www.cekura.ai/blogs/open-source-tts). Zonos v0.1: Apache 2.0, EN/JA/ZH/FR/DE, 6 GB+ GPU — [Cartesia](https://www.cartesia.ai/learn/open-source-tts). Sesame CSM-1B: Apache 2.0, English-centric — [TechCrunch](https://techcrunch.com/2025/03/13/sesame-the-startup-behind-the-viral-virtual-assistant-maya-open-sources-its-base-ai-model). CosyVoice 3: Apache 2.0 with an academic-purposes disclaimer on the card; 9 languages + Chinese dialects, no Hindi listed — [Cekura](https://www.cekura.ai/blogs/open-source-tts). Maya1: Apache 2.0, 3B, English, voice-design with emotion tags — [Cartesia](https://www.cartesia.ai/learn/open-source-tts).
- NOT usable commercially: F5-TTS weights CC-BY-NC-4.0; XTTS-v2 Coqui Public Model Licence (Coqui shut down); Breeze TTS 2 research/non-commercial; Fish Audio S2 Pro (Fish Audio Research Licence, paid licence needed); VibeVoice research-only (Microsoft removed the TTS code from its repo in Sept 2025); Higgs TTS 3 (Boson research/non-commercial licence) — [Cartesia](https://www.cartesia.ai/learn/open-source-tts), [Cekura](https://www.cekura.ai/blogs/open-source-tts), [Cekura-style summary of F5/XTTS](https://www.cekura.ai/blogs/open-source-tts).
- Fish Audio Drama 3 (released 13 Oct 2026): 35B MoE, open weights under "Fish Audio Community License v1.0": free for commercial use only with annual revenue under US$500k; larger orgs and anyone offering it as a TTS/cloning service need a separate licence; cloning a real person without consent is forbidden; one source says "Built with Fish Audio" attribution; ~48 GB GPU advised; HF tag conflicts (fish-audio-research-license) — [Oflight guide](https://www.oflight.co.jp/en/columns/fish-audio-drama-3-requirements-license-guide-2026), [MarkTechPost](https://www.marktechpost.com/2026/10/14/fish-audio-drama-3-open-weight-tts-model/).
- Voxtral TTS (Mistral, Mar 2026): Hindi supported (9 languages: en, fr, de, es, nl, pt, it, ar, hi), but weights are CC BY-NC 4.0 (reference voices inherit it); commercial use via Mistral API at $0.016 per 1k characters — [Mistral announcement](https://mistral.ai/news/voxtral-tts/), [HF card](https://huggingface.co/mistralai/Voxtral-4B-TTS-2603). Voxtral is also a documented departure from earlier Apache-2.0 Voxtral models.
- Step-Audio-EditX (StepFun, Nov 2025): code and HF card list Apache 2.0; edits emotion, speaking style and paralinguistics of an existing recording; a Chinese article hints weights/data may carry extra commercial conditions — [GitHub](https://github.com/stepfun-ai/Step-Audio-EditX), [Aliyun article](https://developer.aliyun.com/article/1688304). Ming-3.0-tts: ranked #4 but licence not found.
- IndexTTS2: bilibili Model Use License Agreement (royalty-free but limited; official repo says contact Bilibili for commercial use; forbids using the model to improve other AI models) — conflicting secondary descriptions — [index-tts repo](https://github.com/index-tts/index-tts), [ScanCode licence DB](https://scancode-licensedb.aboutcode.org/bilibili-model-ula-2025-09-09.html). Spark-TTS 0.5B: current HF card CC BY-NC-SA 4.0 (changed from Apache 2.0 because of training-data terms), en/zh only — [HF card](https://huggingface.co/HKUSTAudio/Spark-TTS-0.5B/raw/main/README.md).

**Hindi**
- Clear commercial options: Kokoro Hindi voices, Chatterbox Multilingual (MIT), Magpie (NVIDIA Open Model Licence), svara-TTS (Apache 2.0, listed). Indic Parler-TTS (AI4Bharat) listed Apache-2.0 by a third-party site but gated; IndicF5 licence not confirmed (F5 base is CC-BY-NC) — [HF Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts), [IndicF5](https://huggingface.co/ai4bharat/IndicF5). One hobbyist single-ASR test scored Kokoro Hindi above Indic Parler-TTS and IndicF5 (weak evidence) — [Hinglish TTS write-up](https://harrrshall.github.io/hinglish-tts/).

**Apple Silicon**
- mlx-audio (Blaizzy) supports Kokoro, Qwen3-TTS, OmniVoice, Fish Audio S2 Pro, IndexTTS, Orpheus, MOSS-TTS, Marvis, Pocket TTS, svara and others plus STT/aligner models; needs macOS Apple Silicon, Python 3.10+, ffmpeg — [mlx-audio GitHub](https://github.com/Blaizzy/mlx-audio), [mlx-audio PyPI](https://pypi.org/project/mlx-audio/), [mlx-audio-swift list](https://github.com/Blaizzy/mlx-audio-swift). (The official models page URL returned 404 when fetched.)
- Fish S2 Pro GPU needs ≥24 GB VRAM per Cekura, so it is not practical on the 24 GB unified-memory M4 Pro — [Cekura](https://www.cekura.ai/blogs/open-source-tts).

### Inferences
- The "flat/AI-like" complaint is better attacked by (a) style-controllable models (Qwen3-TTS `instruct`, Chatterbox exaggeration/paralinguistic tags, Orpheus emotion tags) and (b) script-side prosody (shorter sentences, punctuation) than by switching to a larger "more natural" model, because the highest-Elo models are licence-blocked or too large for 24 GB.
- Speed: Kokoro-82M is by far the fastest local option; the ~20 s/sentence cost is probably Chatterbox on MPS/CPU PyTorch. MLX ports (Qwen3-TTS 0.6B/1.7B via mlx-audio) are likely much faster, but no RTF numbers were found; benchmark before committing.
- Recommended trial matrix (English): Kokoro (baseline, fast) vs Qwen3-TTS-1.7B CustomVoice/VoiceDesign via mlx-audio (style instruct) vs Chatterbox Turbo (tags like [laugh]; note it is retired, so pin versions). Hindi: Kokoro hf_/hm_ voices vs Chatterbox Multilingual vs svara-TTS (mlx-audio) vs Magpie only if a CUDA box is available. Do blind A/B listening on 5 real script lines, including numbers/finance terms.
- Risk: Chatterbox is MIT but unmaintained; plan not to depend on future fixes. Qwen3-TTS has no Hindi, so it cannot replace the Hindi path.
- Do not use for the monetised channel: F5-TTS, Fish S2 Pro, Breeze TTS 2, Voxtral TTS weights, Higgs V3, Spark-TTS, XTTS-v2, VibeVoice; Fish Drama 3 only if revenue stays <$500k and attribution/licence terms are confirmed (and GPU is rented). Note the channel's CLAUDE.md principle of "free, local" excludes the Mistral API fee.

### Gaps
- No Apple Silicon RTF/memory benchmarks for Qwen3-TTS, Orpheus, Chatterbox MLX or Kokoro MLX were found.
- Licences of Higgs Audio v2 (not V3), MaskGCT (believed CC-BY-NC from background knowledge, unverified), Kyutai TTS (believed CC-BY 4.0, English/French only, unverified), MegaTTS3 (unverified), OpenAudio S1 Mini (Fish; believed non-commercial, unverified), Ming-3.0-tts, Phonon, Maya1 Hindi, OmniVoice were not confirmed.
- Whether Chatterbox's "retired" status means HF weights remain downloadable long-term; only third-party evidence.
- Hindi naturalness comparisons: only one weak hobbyist test.
- Original Artificial Analysis page does not state licences; Elo values move monthly.

## 2. Word-level alignment: which tool is most accurate per word and fast on Apple Silicon?

### Takeaway
For narration where the script text is known (this pipeline), a forced aligner beats cross-attention Whisper timestamps. Best evidence: Qwen3-ForcedAligner (LLM-ForcedAligner, 42.9 ms AAS vs 129-133 ms for NFA/WhisperX), with MLX builds available, but it does not list Hindi. Montreal Forced Aligner is the accuracy benchmark in classical tests but is slower to set up. Keep Whisper/MLX-Whisper for the re-transcription QA check only.

### Cited Findings
- LLM-ForcedAligner paper: accumulated average shift (ms, lower is better) on MFA-labelled data: NFA 129.8, WhisperX 133.2, LLM-ForcedAligner 42.9; long-form (≤300 s) NFA 246.7, WhisperX 2708.4, LLM-ForcedAligner 52.9; human-labelled NFA 101.2 vs 32.4. Supports 10 languages (zh, en, fr, de, it, ja, ko, pt, ru, es) — NOT Hindi; 0.6B LLM + 316M encoder; max ~300-500 s audio. Licence not stated in the paper (code in QwenLM/Qwen3-ASR) — [arXiv 2601.18220](https://arxiv.org/html/2601.18220v2).
- MLX/CoreML builds: Qwen3-ForcedAligner-0.6B 4-bit (~979 MB) and 8-bit via mlx-audio; CoreML FP16 version; mlx-qwen3-asr has built-in word timestamps — [speech-swift](https://github.com/soniqo/speech-swift), [mlx-qwen3-asr](https://github.com/moona3k/mlx-qwen3-asr/), [HF CoreML](https://huggingface.co/aufklarer/Qwen3-ForcedAligner-0.6B-CoreML-FP16).
- Preprint (arXiv 2610.17782) on TIMIT, FA-Bench: MFA 21.8 ms MAE vs stable-ts 96.8 ms; in its own harness Whisper cross-attention 41.2 ms vs MFA 19.1 ms (English read speech; preprint, provisional) — [arXiv 2610.17782](https://arxiv.org/pdf/2610.17782).
- WhisperX = VAD + wav2vec2 forced phoneme alignment; degrades in noise (F1 59.0 vs 79.5 for CrisperWhisper on noisy synthetic test); clean TTS audio is its best case — [WhisperX paper](https://arxiv.org/abs/2303.00747), [CrisperWhisper](https://arxiv.org/pdf/2408.16589). stable-ts relies on cross-attention and is less robust — [arXiv 2610.17782](https://arxiv.org/pdf/2610.17782).
- whispermlx fork pairs mlx-whisper with wav2vec2 alignment; mlx-audio lists mlx-community/parakeet-tdt-0.6b-v3 — [whispermlx](https://github.com/kalebjs/whispermlx), [mlx-audio](https://github.com/Blaizzy/mlx-audio). parakeet-mlx word-timestamp quality was not confirmed.

### Inferences
- Because the text is known, switch from "transcribe then read timestamps" to "force-align the known script" (Qwen3-ForcedAligner via mlx-audio for English; MFA or torchaudio MMS CTC for Hindi/other languages that Qwen's aligner does not list). Keep Whisper transcription only for the QA word-diff.
- Expected benefit: tighter caption highlights and lip-sync; speed gain likely from MLX 4/8-bit aligner (no numbers found).
- For Hindi: MMS CTC forced alignment (torchaudio; MMS covers Hindi; background knowledge, not verified here) or MFA Hindi model; test on a few lines.

### Gaps
- No head-to-head accuracy/speed benchmark on Apple Silicon for WhisperX / stable-ts / MFA / NFA / Parakeet / lightning-whisper-mlx.
- Licence of Qwen3-ForcedAligner not confirmed (Qwen3-ASR family is believed Apache 2.0; verify).
- Hindi accuracy of any aligner not found.
- NeMo Forced Aligner, whisper-timestamped, faster-whisper, whisper.cpp specifics not researched beyond the NFA number above.

## 3. Music generation and libraries: what can legally and safely back a monetised channel?

### Takeaway
ACE-Step 1.5 (MIT, runs on Apple Silicon via MLX/MPS, instrumentals up to 10 minutes) and Stable Audio 3.0 Small/Medium (Stability Community Licence, free under US$1M revenue) are the practical local options. MusicGen weights are CC-BY-NC and must not be used. AI-generated music is not immune from Content ID claims, so keep a generation log and consider human-curated CC0/YouTube Audio Library tracks for flagship videos.

### Cited Findings
- ACE-Step 1.5 (ACE Studio + StepFun, released 2026-01-28): MIT licence; model card says generated music may be used commercially (developers' statement, not legal advice); variants 2B DiT base/sft/turbo (turbo 8 steps), XL 4B DiT (2026-04-02), LM 0.6B/1.7B/4B; supports MPS and an MLX backend on macOS, macOS portable package; <4 GB VRAM possible, 2B turbo with INT8 and CPU offload at ≤6 GB, XL needs ≥12 GB with offload; 10 s-10 min output; under 2 s per song on A100 (self-reported; no Mac numbers); cover/repaint/vocal-to-BGM — [ACE-Step-1.5 GitHub](https://github.com/ACE-Step/ACE-Step-1.5), [arXiv 2602.00744](https://arxiv.org/html/2602.00744). Training on "legally licensed and royalty-free music" is a secondary claim only — [NYU Shanghai](https://rits.shanghai.nyu.edu/ai/ace-step-1-5-open-source-music-generation-that-rivals-commercial-ai/); the repo itself states no training-data policy.
- Stable Audio 3.0 (May 2026): open-weights Small (459M, up to 2 min, music) and Small SFX, plus Medium (sources differ on which are open; Large 2.7B reported not open); Stability AI Community Licence: free commercial use under US$1M annual revenue, you own outputs; trained on licensed data; MLX INT8 community port of the DiT exists (maintenance unverified) — [Stability announcement](https://stability.ai/news-updates/meet-stable-audio-3-the-model-family-built-for-artistic-experimentation-with-open-weight-models), [The Decoder](https://the-decoder.com/stability-ai-launches-stable-audio-3-0-with-up-to-six-minute-tracks-and-open-weights/), [Stability licensing explainer](https://stability.ai/explainers/stable-audio-vs-competitors-licensing-export-rights-and-self-hosting-compared), [HF MLX port](https://huggingface.co/aufklarer/Stable-Audio-3-DiT-Medium-MLX-8bit). Original Stable Audio Open was trained only on CC0/CC-BY/CC-Sampling+ audio (Freesound, FMA) — [arXiv 2407.14358](https://arxiv.org/html/2407.14358v2).
- MusicGen/AudioCraft: code MIT, weights CC-BY-NC 4.0, not for commercial use — [MusicGen model card](https://facebookresearch.github.io/audiocraft/model_cards/MUSICGEN_MODEL_CARD.html), [HF discussion](https://huggingface.co/spaces/facebook/MusicGen/discussions/8).
- YuE: original weights non-commercial, relicensed Apache 2.0 in 2025; a newer YuE2 checkpoint is CC BY-NC 4.0 — verify per checkpoint. Magenta RealTime 2 listed CC BY 4.0 by an aggregator only. DiffRhythm 2 Apache 2.0 per secondary source; SongBloom licence not found — [Creative AI News](https://www.creativeainews.com/articles/best-open-source-ai-music-models-2026/), [mer.vin YuE2](https://mer.vin/news/yue2-3b-claims-it-beats-suno-v6-on-open-music-generation/).
- Content ID: a licence does not prevent claims. Tools that label music "royalty-free" can still generate claims, some AI-music providers have registered their output in Content ID, and AI music copyright status is legally unsettled — [Hello Thematic](https://hellothematic.com/ai-music-for-youtube/) (vendor source), [YouTube Help: Content ID claims](https://support.google.com/youtube/answer/6013276). YouTube (May 2026) added a "create" option in its replace-song tool that generates four royalty-free instrumentals to replace claimed audio — [CMU](https://completemusicupdate.com/youtube-to-let-video-creators-swap-out-content-id-tracks-for-royalty-free-ai-substitutes), [Uppbeat](https://uppbeat.io/blog/creator-news/youtubes-new-ai-generated-music-tool-can-save-a-claimed-video).
- Libraries: YouTube Audio Library is usable on YouTube and is the safe baseline; Pixabay Music needs no attribution but allows open uploads, so some tracks are Content ID-registered (shield icon) and you should keep the licence certificate to dispute claims; Envato "Claim Clear" is a paid example — [YouTube Help](https://support.google.com/youtube/answer/6364458), [Foxi Music](https://www.foximusic.com/blog/need-background-music-that-wont-trigger-content-id/), [Envato](https://help.elements.envato.com/hc/en-us/articles/360016435492). Incompetech publishes a Content ID guidance page and is CC BY (attribution) — [Incompetech](https://incompetech.com/music/royalty-free/youtube-contentid.html). Free Music Archive terms were not confirmed.

### Inferences
- Replace numpy-synth beds with ACE-Step 1.5 turbo (instrumental, prompt per mood: calm explainer, tension, upbeat finance) generated offline and cached in a per-project music library; trim/loop with ffmpeg and duck under voice. Test whether MPS/MLX speed is acceptable on the M4 Pro (no Mac numbers found).
- Use Stable Audio 3.0 Small SFX / Small as a second source (also for stingers). Revenue cap ($1M) is irrelevant for now but should be tracked.
- To limit Content ID risk: keep prompts/seeds/outputs and generation date, avoid "in the style of [artist]" prompts and vocal/lyric generation, never reuse one AI track across many videos (spam-like), and be ready to dispute using the MIT licence file. Do not use MusicGen.
- YouTube Audio Library tracks as the lowest-risk fallback for the few flagship long videos.

### Gaps
- ACE-Step's training data provenance (secondary claim only) and any Content ID matches of its output are unknown.
- No Mac speed figures for ACE-Step 1.5 or Stable Audio 3.
- Which Stable Audio 3.0 checkpoints are open (sources disagree) and the exact licence text per checkpoint.
- Free Music Archive and Pixabay primary licence pages not fetched; Kevin MacLeod/Incompetech CC BY details only by snippet.
- SongBloom, DiffRhythm v1, Magenta RT licences unconfirmed from primary sources.

## 4. Sound effects: generation models and free libraries

### Takeaway
Video-to-audio SFX models (MMAudio, HunyuanVideo-Foley) have non-commercial or restricted weights; the practical commercial routes are Stable Audio 3.0 Small SFX (Community Licence) and curated libraries (Sonniss GDC bundles, Freesound CC0). Whooshes/pops from numpy can stay for UI-style sounds.

### Cited Findings
- MMAudio: code MIT, pretrained checkpoints reported CC-BY-NC 4.0 and README says suitability for commercial use is not guaranteed — [MMAudio README](https://raw.githubusercontent.com/hkchengrex/MMAudio/main/README.md), [Sony AI blog](https://ai.sony/blog/Unlocking-the-Future-of-Video-to-Audio-Synthesis-Inside-the-MMAudio-Model).
- HunyuanVideo-Foley: Tencent Hunyuan Community Licence, which excludes the EU, UK and South Korea; Replicate labels it research/non-commercial — [HF NOTICE](https://huggingface.co/tencent/HunyuanVideo-Foley/blob/main/NOTICE), [Replicate](https://replicate.com/tencent/hunyuanvideo-foley). Full licence text not read.
- ThinkSound: licence not found.
- Stable Audio 3.0 Small SFX (459M) under the Community Licence — [HF listing via search summary](https://stability.ai/news-updates/meet-stable-audio-3-the-model-family-built-for-artistic-experimentation-with-open-weight-models).
- Sonniss GameAudioGDC bundles: royalty-free, commercial use, no attribution, but you may not redistribute the sounds unchanged, the licence changed over time (reports of a ban on AI-model training in newer bundles), and each year's licence must be checked — [80.lv](https://80.lv/articles/the-gameaudiogdc-bundle-by-sonniss), [licenseorg](https://licenseorg.com/guide/music-audio/sonniss), [Rekkerd GDC 2026 bundle](https://rekkerd.org/sonniss-releases-gdc-2026-game-audio-bundle/). Freesound clips are individually CC0/CC-BY/CC-BY-NC: only CC0 (and CC-BY with credit) are safe; Freesound licence details and the BBC Sound Effects licence were not retrieved.

### Inferences
- Build a small local SFX kit (whoosh, hit, riser, UI click, paper, cash register, keyboard, ambience) from Sonniss GDC bundles (check licence per year) + Freesound CC0 filtered by licence, indexed in a JSON manifest with source/licence per file. This is more convincing than synthesized SFX and cleaner than generative output.
- Use Stable Audio 3 Small SFX only for one-off needs. Avoid MMAudio/Hunyuan weights.
- BBC Sound Effects (RemArc) is believed non-commercial/personal-use only; not verified in this research, so exclude.

### Gaps
- BBC Sound Effects licence, Freesound licensing rules, AudioLDM 2 / Tango 2 licences (AudioLDM 2 believed CC-BY-NC; not verified), ThinkSound licence.
- Real quality comparison of generated vs library SFX.

## 5. Audio post: loudness, mastering, cleanup

### Takeaway
Keep ffmpeg loudnorm (two-pass) or pyloudnorm for loudness, and treat DeepFilterNet (MIT/Apache) as the cleanup tool if any voice has noise or artifacts; Resemble Enhance (MIT) is available but is heavier and can add artifacts on already-clean TTS. Matchering licence was not confirmed.

### Cited Findings
- DeepFilterNet: code and weights dual-licensed MIT or Apache 2.0; MLX and ONNX/CoreML conversions of DeepFilterNet3 exist on Hugging Face (derivative licences should be checked individually) — [DeepFilterNet fork README](https://github.com/haoshuai-orka/DeepFilterNet), [DeepFilterNet3-MLX](https://huggingface.co/aufklarer/DeepFilterNet3-MLX).
- Resemble Enhance: MIT; denoiser + enhancer modules — [HF resemble-enhance](https://huggingface.co/ResembleAI/resemble-enhance).
- YouTube loudness target (-14 LUFS integrated), ffmpeg loudnorm settings, pyloudnorm and Matchering licence: searches returned nothing usable. Statements below are from background knowledge and unverified here.

### Inferences
- (Background knowledge, unverified) YouTube normalises playback around -14 LUFS integrated and only turns louder content down; typical practice is -14 LUFS integrated with true peak ≤ -1 dBTP using ffmpeg `loudnorm` in two passes (measure, then apply with measured values, `linear=true`), or pyloudnorm for pure Python. Shorts voice-over mixes often target a little hotter (-13 to -14 LUFS), voice ~-16 to -14 before music at -22 to -26 dB under with sidechain ducking (ffmpeg `sidechaincompress`).
- Add a light chain on TTS: high-pass ~80 Hz, gentle de-ess, compressor 2:1-3:1, and a very subtle room/EQ shaping to reduce "AI flatness"; this is cheap with ffmpeg filters and was not benchmarked here.
- Matchering (reference-based mastering, believed GPL-3.0) is optional and licence-sensitive for redistribution; a reference-matched EQ with ffmpeg is simpler.

### Gaps
- No verified source for YouTube's -14 LUFS policy, loudnorm flags, Matchering licence, or pyloudnorm in this research; re-check before codifying.
- No A/B on whether DeepFilterNet/Enhance improves or harms Kokoro/Chatterbox output.

## Overall recommendations (prioritised; all unverified inferences flagged above)
1. Narration (EN): run a blind A/B of Kokoro vs Qwen3-TTS-1.7B (instruct/VoiceDesign via mlx-audio) vs Chatterbox Turbo on real script lines incl. numbers; adopt the winner per scene type. Keep Kokoro as fast fallback. Pin Chatterbox versions (retired).
2. Narration (Hindi): Kokoro Hindi voices, Chatterbox Multilingual, svara-TTS (mlx-audio); native-speaker listening test required. Avoid Voxtral/F5/IndicF5/XTTS (non-commercial or unconfirmed).
3. Alignment: force-align the known script with Qwen3-ForcedAligner (MLX) for English; MFA or torchaudio MMS CTC for Hindi; keep Whisper only for QA re-transcription. Benchmark on three finished narrations.
4. Music: ACE-Step 1.5 (MIT) as a local generator to build a cached, logged library; Stable Audio 3 Small as secondary; YouTube Audio Library for flagship videos; never MusicGen weights or "style of artist" prompts.
5. SFX: curated Sonniss/Freesound-CC0 kit with a licence manifest; keep numpy whooshes for simple effects; skip MMAudio/Hunyuan weights.
6. Post: two-pass loudnorm to -14 LUFS / -1 dBTP, voice chain filters, optional DeepFilterNet; verify settings against ffmpeg docs.
7. Cloud GPU only needed for Fish Drama 3 (35B, ~48 GB) or Magpie (NeMo/CUDA); neither is required.
