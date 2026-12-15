# Qwen3-TTS (mlx-audio) and Qwen3-ForcedAligner: Chatterbox exit test (2026-11-25)

Item 4 of `open-source-pipelines.md`. Contained test; no pipeline script or `script.json` was changed.
Samples for the owner's ear test: `~/Desktop/tts-compare-2026-11-25/` (22 WAVs + the 15 s clone reference).

## Setup

- New venv `~/.faceless-shorts/venv-qwen3` (Python 3.11, uv; 640 MB): `mlx-audio` 0.6.8, `faster-whisper`, `scipy`. `venv` and `venv-emotion` untouched.
- Models are the MLX conversions from `mlx-community` (the repo `mlx-audio` documents; the official `Qwen/Qwen3-TTS-*` repos are PyTorch/CUDA). The aligner ran from the official `Qwen/Qwen3-ForcedAligner-0.6B`.
- Downloads (HF cache, approximate): CustomVoice 1.7B 8-bit 2.9 GB; VoiceDesign 1.7B 8-bit 2.9 GB; Base (clone) 0.6B 8-bit 1.9 GB; ForcedAligner (official, already cached by `words.py`) 1.7 GB; ForcedAligner 8-bit MLX 1.1 GB (partial; not needed). Hugging Face downloads stalled repeatedly without a token; I did not use the stored token.
- Lines (microwave Short, spoken spelling): L1 "It's nineteen forty-five ... Percy Spencer." L2 "...weighed seven hundred and fifty pounds." L3 "he reaches into his pocket, and his candy bar has turned to goo." (surprise beat) L4 "It cost about five thousand dollars, around seventy thousand today." L5 "and in nineteen sixty-seven, it shrank the Radarange ... four hundred and ninety-five dollars."
- Kokoro = `voice.py` on a scratch project copy (`am_michael`, `voice_fx: broadcast`). Qwen takes are raw (no broadcast chain applied). Clone reference = 15 s of Kokoro `am_michael` (other lines of the same Short), its exact text as `ref_text`.
- Accuracy = `qa_voice.compare` (the pipeline's own word check) on `faster-whisper small.en`.

## Numbers (M4 Pro, 5 lines, 24-29 s of audio per voice)

| Voice | Audio s | Generate s | x real time | Peak memory | Load | Words changed/missing (qa_voice) |
|---|---|---|---|---|---|---|
| Kokoro am_michael + broadcast (voice.py) | 27.1 | 5.4 incl. load | 0.20 | 0.72 GB (process RSS) | in the 5.4 s | 0 flagged; L5 0.88 ("Radarange" heard as "radar range") |
| Qwen3 preset Ryan, 1.7B CustomVoice 8-bit | 29.1 | 14.2 | 0.49 | 7.0 GB (MLX peak) | 26 s | 0 flagged; L5 0.88 (same) |
| Qwen3 designed narrator, 1.7B VoiceDesign 8-bit | 24.0 | 8.1 | 0.34 | 6.8 GB | 3 s | 0 flagged; L5 0.88 (same) |
| Qwen3 clone of Kokoro, 0.6B Base 8-bit | 24.7 | 32.5 (first take 12.7 warm-up; rest ~1.1x) | 1.3 | 7.8 GB | long (download) | 0 flagged; L5 0.88 (same) |

Notes: numbers (750, $5,000, $495) came out right in every take. The machine was under memory pressure (23 GB used, 12 GB compressed) while the Qwen runs went, so Qwen times are probably pessimistic, and the MLX peak includes the speech codec. 7 GB per model is large next to Kokoro: one Qwen model at a time, never beside Blender/Chrome renders. 1.7B Base clone and 1.7B bf16 were not tested (download stalled); the 0.6B clone already transcribes perfectly. I could not listen: ear test is the owner's (are the voice, pace and warmth better than Kokoro? does the designed voice sound like a documentary narrator? is the clone close to Kokoro?).

## Hindi

Qwen3-TTS has no Hindi: its language table is Chinese, English, German, Italian, Portuguese, Spanish, Japanese, Korean, French, Russian (plus two Chinese dialects). With `language="auto"` it still produced speech for two Hindi lines (`hindi-test_qwen3-ryan_1/2.wav`), but Whisper `small` (hi) heard garbled Devanagari (letter similarity 0.74 and 0.76; the pipeline's Hindi bar is 0.8) and the sample is an English-accented guess. Whisper small is itself weak in Hindi, so treat the score as "not usable", not as a measurement. Verdict: Hindi stays on Chatterbox for now.

## Forced alignment

`words.py` already uses Qwen3-ForcedAligner (through `mlx_qwen3_asr`) after Whisper. Tested on the five Kokoro lines (65 words), three timings: Whisper only; `words.py` as shipped; the `mlx-audio` aligner (official weights).

- `words.py` and the `mlx-audio` aligner give identical timings (0 ms mean difference): same model. `mlx-audio` took 2.4 s for 27 s of audio, 2.8 GB peak.
- Whisper vs aligner: mean absolute difference 106 ms on word starts, 119 ms on word ends, worst start 619 ms.
- Against the waveform (5 ms RMS, first and last sound of each line): Whisper's last word ended 105 and 230 ms early on L1 and L2 and was off by up to 20 ms at starts; the aligner is within 5-16 ms at starts and within 1-105 ms at ends (its ends run late where a word absorbs the pause after it, e.g. "forty-five," ends at 1.89 s, 0.3 s of it silence).
- Whisper mangles number groups: on L5 it puts "ninety-five" at 25.15-25.84 and "dollars" at zero length; the aligner has "hundred and ninety-five" ending at 25.25 and "dollars" 25.25-25.81, which matches the audio.
- Verdict: the aligner is clearly better and is already in; keep it. Open item: trim trailing silence from word ends (a word should end at its last sound, not at the next word's start) if captions or cues need it.

## Recommendation

- **Kokoro + broadcast stays the English channel voice.** It is 5x faster than Qwen, 10x lighter, deterministic, and already passes VOICE OK. Nothing here beats it on a measurable axis; the ear test decides whether Qwen's preset or designed voice sounds better.
- **Adopt Qwen3-TTS as the Chatterbox successor for English-language emotion and cloning** (the "owner voice" English clone path): clone, preset speaker with `instruct`, and voice design all work offline, are Apache-2.0, and read numbers correctly. Cost: ~7 GB memory, 0.3-1.3x real time.
- **Not for Hindi.** Keep Chatterbox pinned for the Hindi channel (the owner's cloned voice) until a Hindi-capable open model is found.
- **Keep** `words.py` with the aligner. No change.

## Next

1. Owner listens: preset vs designed vs clone vs Kokoro. If Qwen wins, add a `"engine": "qwen3"` option to `voice.py` (separate venv, same cache and line-cut logic as the clone engine) and re-run VOICE OK on a full Short.
2. Test the 1.7B Base 8-bit clone and a clone from the owner's own recording (needs the owner's consent) when the download works.
3. Hindi: look for an open Hindi TTS with cloning (candidates to survey: AI4Bharat Indic Parler-TTS, IndicF5) and test it against the 0.8 Hindi QA bar.
4. Optional: run Qwen with `streaming` off and a fixed seed to check take-to-take stability, which the pipeline's caching depends on.
