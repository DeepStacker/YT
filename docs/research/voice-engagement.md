# Why our narration felt disconnected (2026-12-06)

The owner: "you are able to create good content, but the way you explain and the sound we get feels disconnected, and
not engaging." Measured on the gas pump Short (`videos/short-inside-pump-shutoff`, uploaded for 8 Dec).

## Causes found
1. **One flat pass per sentence.** voice.py spoke each sentence alone. All 11 sentences sat at 111-125 Hz median pitch
   and -18.4 to -19.2 dB, with the same 0.2 s gap after each: eleven equal announcements, not one person telling a story.
2. **A script of stand-alone statements.** "Inside, there's a tiny hole near the tip. A thin tube runs from it..." No
   "you" in the scene, no spoken turns between the steps, although SKILL.md already asked for flowing talk.
3. **Toy sound.** Every effect is synthesised in `tools/mix.py` (boing, ding, plop, sparkle, glassring), and beds are
   generic (a 32 s cicada bed under a gas station, a 23 s water bed). The real libraries approved on 2026-11-29 (Sonniss
   GameAudioGDC, YouTube Audio Library) were never downloaded: they wait on the owner's yes (about 7.5 GB).

## Listening test (same story, rewritten as talk)
| Sample | Engine | Length | Pitch spread (p10-p90) | Loudness spread |
|---|---|---|---|---|
| A, as uploaded | Kokoro am_michael, per sentence, old script | 32.2 s | 8.6 st | 11.3 dB |
| B | Kokoro am_michael, whole thoughts | 40.0 s | 9.6 st | 11.1 dB |
| C | Kokoro af_heart (Kokoro's top-graded voice) | 37.2 s | 8.0 st | 13.6 dB |
| D | Qwen3-TTS CustomVoice "ryan", acting note per thought | 46.8 s | 14.2 st | 16.6 dB |
| E | Qwen3-TTS CustomVoice "aiden", acting note per thought | 44.2 s | 14.2 st | 15.4 dB |

Kokoro stays flat whatever the text; the directed Qwen voices move about 65 % more. Qwen slips a word now and then
("diaphragm", "yanks"), which `qa_voice.py` catches (a "take": 2 re-speaks the thought), and it speaks slower, so
`"speed": 1.1`. End-to-end run with `"engine": "qwen", "voice": "aiden", "flow": true`: 38.1 s, 16 s to make, VOICE OK.

## What changed
- `voice.py`: `"flow": true` (a thought = one pass, closed by a line's own "gap") and `"engine": "qwen"` (Apache-2.0,
  local MLX, English, voices aiden and ryan, per-thought `"tone"`).
- SKILL.md §2: "Spoken, not read" rule.
- Owner's pick (2026-12-06): B and E. Both run on the quick-Shorts trial (pump and plane window on E, seat belt on B) and
  the 13 Dec review keeps one (`docs/decisions.md` 2026-12-06). Real sound library: approved, downloading.
- Real sound (7 Dec): the Sonniss GDC 2024 parts 2 and 6 (70 libraries, 226 recordings) are in `~/.faceless-shorts/sfx/sonniss/`;
  `tools/sound_library.json` makes 28 effect types real recordings by default (takes cut at measured onsets). The three quick
  Shorts were re-mixed (pump 21 of 29 cues real, seat belt 20 of 32, plane window 14 of 22); Whisper hears the voice the same
  through the new mix (word match unchanged: 1.000 / 0.982 / 0.991).
