# Hindi narration voice bake-off (2026-11-27)

Test only; no engine, `script.json` or shared record was changed. Owner's complaint: the Hindi Shorts voice (Kokoro `hm_omega`) "has no emotion, cannot speak the words properly". Samples for listening: `~/.faceless-shorts/voice-tests/hindi-voice-bakeoff-2026-11-27/` (`<line#>_<model>_<voice>.wav`, one `ALL_<model>_<voice>.wav` per voice with 0.4 s gaps, and `-broadcast` versions of the best).

## Test set (8 lines, same text for every model)

From `videos/short-inside-borewell-hi` (lines 0, 1, 17, 15, 19, 21, 23) and the hook of `short-survive-sinking-car-hi` (line 0): hook fragment; plain line; numbers ("बयालीस स्टेज ... दो सौ तीस मीटर"); loanword "इम्पेलर"; loanword "ट्यूबवेलों"; stakes "डेढ़ गुने"; final question; car urgency hook. Emotion controls used: svara tags `<surprise>` (hook, stakes), `<fear>` (car), `<clear>` (numbers, loanwords); Chatterbox exaggeration 0.7 on hook/stakes/urgency; Parler would use a text description (not run, see below). Veena and Kokoro have no emotion control.

## Candidates and licences (weights, from the model cards)

| Model | Weights licence | Status |
|---|---|---|
| [svara-TTS v1](https://huggingface.co/kenpath/svara-tts-v1) (Kenpath, Orpheus-style 3B, SNAC codec) | Apache-2.0 on the card. Caveat: fine-tuned from `canopylabs/3b-hi-ft-research_release`, an Orpheus/Llama-3.2-3B model, so the Llama 3.2 Community Licence (attribution, 700 M-user cap) probably also applies; training data (SYSPIN, RASA, IndicTTS, SPICOR) licences not individually verified | tested |
| [Veena](https://huggingface.co/maya-research/Veena) (Maya Research, 3B Llama + SNAC, 4 voices) | Apache-2.0 on the card; dataset listed only as "proprietary" | tested |
| [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) stock voice | MIT (archived Aug 2026) | tested as control |
| Kokoro-82M `hm_omega`, `hf_alpha` | Apache-2.0 | baseline |
| [Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) (AI4Bharat) | Apache-2.0 | **not run: gated repo, our HF token is not authorised.** The owner must click "Agree and access" on the model page while logged in; then rerun `run_parler.py` (written, in the scratch folder, untested) |
| [IndicF5](https://huggingface.co/ai4bharat/IndicF5) | card says MIT, but F5-TTS lineage; gated too, "not in the authorized list" | **not run**; licence still to be verified after access |
| [Maya 2 Native](https://huggingface.co/maya-research/maya2-native) (released 2026-10-25, 2.5 B, 20 built-in voices, cloning, Apache-2.0) | Apache-2.0 (weights and code) | **cannot run on this Mac**: the engine needs Linux, an NVIDIA GPU with CUDA 12.8 and Triton kernels (README, `docs/ENGINE.md`). Worth knowing: the card claims #2 for Hindi on VoiceArena (Elo 1047, behind Cartesia Sonic-3.6, ahead of Sarvam Bulbul-V3) |
| Community Hindi fine-tunes ([qwen3-tts-0.6b-hindi](https://huggingface.co/karan7718/qwen3-tts-0.6b-hindi), [orpheus-3b-tts-hindi](https://huggingface.co/CoriolisTechnologies/orpheus-3b-tts-hindi)) | Apache-2.0 | not run: single female voice, tiny download counts, trained on RASA only |

Excluded by the brief: F5-TTS weights, Fish S2 Pro, XTTS-v2, all paid APIs.

## Install steps used (all under `~/.faceless-shorts/`, existing venvs untouched)

- `venv-svara`, `venv-veena`, `venv-parler`: `uv venv --python 3.11`, then `uv pip install torch torchaudio transformers snac soundfile accelerate sentencepiece` (Parler: `git+https://github.com/huggingface/parler-tts.git`, needs `GIT_LFS_SKIP_SMUDGE=1` and git-lfs filters disabled because git-lfs is not installed, and pulls transformers 4.46).
- Weights: `huggingface_hub.snapshot_download` with `HF_HUB_DISABLE_XET=1` (the Xet path stalled with no progress; plain HTTP worked, at about 2-4 MB/s, so svara took about 45 min and Veena about 35 min). Plus `hubertsiuzdak/snac_24khz` and `mobiuslabsgmbh/faster-whisper-large-v3-turbo` (scorer). About 17 GB added to the HF cache (svara ~8 GB, Veena ~7 GB).
- svara and Veena run as plain `transformers` `generate()` on MPS (bf16) with the SNAC decoder on CPU; no vLLM or GGUF needed. Prompt formats: svara `<bos><start_of_human>"Hindi (Male): <text> <tag>"<eot><end_of_human><start_of_ai><start_of_speech>`, temperature 0.75, top-p 0.9, repetition penalty 1.1 (the project's defaults); Veena `<spk_agastya> <text>`, temperature 0.4, top-p 0.9. Scratch scripts: `~/.faceless-shorts/bakeoff/` (outside the repo).

## Scores

Whisper `large-v3-turbo` (language hi, beam 5, CPU int8) transcribed each clip. Strict WER uses `words.py` `norm()`; it is dominated by Whisper's own spelling habits (digits for number words, spelling variants such as जमीन/ज़मीन, उपर/ऊपर), so it overstates every model. "Lenient" maps digits back to number words and folds nukta, chandrabindu and long/short vowel spelling; CER is on space-stripped letters. Only compare models with each other, not with absolute quality.

| Model / voice | Strict WER | Lenient WER | Lenient CER | Speed (gen s per audio s) |
|---|---|---|---|---|
| Kokoro `hm_omega` (baseline) | 0.212 | 0.091 | 0.040 | 0.23 |
| Kokoro `hf_alpha` | 0.242 | 0.121 | 0.040 | 0.15 |
| svara `Hindi (Male)` | 0.242 | 0.141 | 0.042 | 2.5 |
| Veena `agastya` | 0.253 | 0.162 | 0.037 | 2.6 |
| Veena `kavya` | 0.283 | 0.182 | 0.059 | 2.5 |
| svara `Hindi (Female)` | 0.333 | 0.263 | 0.085 | 2.7 |
| Chatterbox stock (control) | 0.384 | 0.293 | 0.113 | about 6 (run under load; earlier runs ~20 s per sentence) |

Per-line CER, lines 1-8 (lenient): Kokoro `hm_omega` 0 / .03 / .02 / **.19** / .06 / .02 / 0 / 0; svara male 0 / .07 / .03 / .05 / .04 / .03 / .09 / 0; Veena `agastya` .06 / .07 / .03 / .07 / .02 / .03 / .03 / 0.

Speed: Kokoro runs at 4-7x real time; svara and Veena at about 0.4x real time (2.5 s per audio second; a 90 s Short is about 4 minutes); Chatterbox slower still. Load was moderate (1-min load 4-8) and svara/Veena memory is about 7-8 GB each.

## What each model got wrong (Whisper's reading)

- **Kokoro `hm_omega`:** "इम्पेलर" heard as English "impaler" (the loanword problem the owner hears), "ट्यूबवेलों" as "ठ्यूबेलों", "डेढ़" as "डेर". Numbers came out right ("42", "230"). Always the same flat contour.
- **svara male:** loanwords better ("इंपेलर", "ट्यूब बेलों"); numbers read correctly ("42", "230"); "डेढ़" as "देड़"; "बोरवेल" as "बोर्विल" on one line. No cut-offs or hallucinated words in 8 takes.
- **svara female:** worse and unstable: "बयालीस" heard as "22", "पंप" as "पॉंक", "गिरे" as "गिरी"; not recommended.
- **Veena `agastya`:** accurate letters but swallowed the end of "बयालीस" ("बयाली"), "रखा" as "लखा" in the hook, and clips are short because it speaks fast (no chosen pace control). Clean ending on the urgent line.
- **Veena `kavya`:** hook line garbled ("ज़मीन पलका क्वेबी बीपंप", CER .53), a hallucination-like failure on the first line.
- **Chatterbox stock:** hook garbled, "डेढ़ गुने" as "एक डेल दूने", "सुरक्षित" as "सरप्षिप", "पहुँचा देता" as "पहुंचा दीता". Consistent with the three QA failures on the owner's clone.
- No model produced a clear English accent on the Hindi lines by the transcript check, but Whisper cannot judge accent: the listener must.

## Emotion: what could and could not be measured

Nothing here measures emotion. Only svara (tags) and Chatterbox (exaggeration) accept controls; Veena and Kokoro have none. A listener should check: (1) does svara's `<surprise>` hook (line 1) and `<fear>` car line (line 8) sound different from its plain lines (2, 7), or merely louder; (2) does the svara male voice sound like a documentary narrator or a call-centre agent; (3) does Veena `agastya` rush; (4) pitch movement across a whole sentence versus Kokoro, which is the owner's complaint. Compare `ALL_kokoro_hm_omega.wav`, `ALL_svara_hi_male.wav`, `ALL_veena_agastya.wav` first, then the `-broadcast` versions (the exact `voice.py` chain plus loudness normalisation to -16 LUFS so volume does not bias the listen).

## Ranking

1. **Kokoro `hm_omega`** on every measurable axis (accuracy overall, speed 10x, memory, determinism, zero setup), except the one the owner hears: a flat voice and mis-said loanwords ("इम्पेलर").
2. **svara-TTS v1 `Hindi (Male)`**: nearly Kokoro's accuracy, better on the loanword lines, reads the number line correctly, and is the only open Hindi model here with real emotion tags. Slower (2.5x per audio second) and licence needs the Llama caveat checked. Whether it sounds more alive is the open ear question.
3. Veena `agastya`: good letter accuracy but unreliable first words and swallowed endings; no emotion control.
4. Veena `kavya`, 5. svara female, 6. Chatterbox stock: worse than the baseline in transcription.

Honest conclusion: nothing beats Kokoro on pronunciation score, speed or reliability. svara male is the only credible challenger and only if the owner's ear prefers its expression. The most promising candidates could not be tested: Indic Parler-TTS (needs the owner to accept the gate) and Maya 2 Native (needs an NVIDIA GPU, which breaks the local-Mac and zero-budget rules).

## Recommendation

1. Owner listens to the three `ALL_*` files above and says whether svara male sounds better than Kokoro.
2. If yes, adopt svara `Hindi (Male)` as an engine, with `voice.py`'s existing take check (`take_checker`, VOICE OK) deciding retakes; keep Kokoro as fallback. Add a small respell table for known loanwords either way (a text pre-pass, e.g. "इम्पेलर" as written Hindi sounds that Kokoro handles), because that is cheap and fixes the baseline's worst complaint.
3. Owner clicks "Agree and access" on Indic Parler-TTS and IndicF5, then rerun the test (about 20 minutes each, scripts exist).

## What `voice.py` needs for a new engine (not implemented)

- A branch beside `kokoro_engine`, `emotion_engine`, `clone` selected by `S['engine']` (for example `"svara"`), returning `say(text, emo=None, written=None)` like the others, so caching (`VoiceCache.key('svara', text, emo, seed, speaker)`), `tempo()` for `"speed"`, `trim()`, `clean_take()` retakes and `take_checker` apply unchanged.
- Re-launch inside its own venv as `emotion_engine` does (`os.execv` into `~/.faceless-shorts/venv-svara/bin/python`), plus a `SVARA_PY` constant and a `setup.sh --svara` section (venv, pip list above, weight download with `HF_HUB_DISABLE_XET=1`).
- Engine body: load `kenpath/svara-tts-v1` bf16 on MPS and `hubertsiuzdak/snac_24khz`; prompt and decode as in `run_orpheus.py` (7-token frames to three SNAC levels); seed per take (`torch.manual_seed(S.get('seed', 7))`); output 24 kHz, resample to `SR`.
- Map the existing `EMOTION` names to svara tags (`surprise`, `fear`, `anger`, `happy`, `sad`, `clear`); put `<clear>` by default on number- or loanword-heavy lines; chunk lines over about 12 s.
- Voice name in `script.json` (`"voice": "Hindi (Male)"`), `"voice_fx": "broadcast"` unchanged; add the engine to the Hindi-channel rule in AGENTS.md only after the owner approves the sound.
- Generation is about 2.5x slower than real time: a 90 s Short takes about 4 minutes of voice work, comparable to or better than the Chatterbox path.

## Outcome (27 Nov, owner's decision)
The owner liked none of the stock voices, then tried their own clone (one Hindi recording on the MacBook mic, studio-enhanced, mood clips cut from clean takes only: 26% strict WER, noise floor -84 dB after the premium finish) and did not like their own voice. Two professional voices from the IISc SYSPIN_S1.0 corpus (studio TTS recordings, CC BY 4.0) were cloned the same way: male 25% strict WER, female 42% (garbled). **The owner picked the SYSPIN male.** It is now the Hindi channel's narrator: `voice_ref` = the folder `~/.faceless-shorts/voices/hi-narrator` (calm/serious/warm/surprise/urgent clips; `source.json` holds the CC BY credit that deliver.py prints), `engine` emotion, `voice_fx` premium. voice.py picks the mood clip per sentence from its `"emotion"`. First production test (3 lines of the borewell script): VOICE OK, about 10x slower than real time on MPS. Test harness: `~/.faceless-shorts/bakeoff/` (run_owner.py, owner2.sh, syspin.sh).

**Cleanup (28 Nov, owner's yes):** the losing candidates' weights and test environments were deleted (svara-tts-v1 12 GB, Veena 7.1 GB, SNAC codec, venv-svara/venv-veena/venv-parler, about 22 GB). The install steps above still work if a re-test is ever needed. Kept: Chatterbox (the narrator's engine), Whisper large-v3-turbo (the Hindi voice check) and the test harness in ~/.faceless-shorts/bakeoff/.
