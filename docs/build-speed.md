# Build speed: what was changed and what was measured (2026-11-16)

Goal: cut the time to build a video without changing its quality. Every change below was measured before and after
on this machine (14 cores), and the output was compared by checksum. The machine was shared with another heavy job
during the measurements (load 7-36), so absolute times vary; each before/after pair was run back to back.

## Results

| Step | Before | After | Output |
|---|---|---|---|
| Voice-over, 3-minute script, first run | 70 s | 62 s | narration.wav and lines.json byte-identical |
| Voice-over, re-run with no change | 62 s | 0.4 s | byte-identical |
| Voice-over, re-run after editing 3 lines | 53 s | 6.7 s | byte-identical |
| Script check (engagement gate) | only after the voice-over | 0.02 s, before any voice | estimate within 2 % of real length on 3 videos |
| Render, 8-minute 2D video (14,443 frames) | 234 s (1 browser) | 69 s (4 browsers) | MP4 byte-identical |
| Render, 30 s of a 3D video | 28 s | 30 s (probe falls back to 1 browser) | byte-identical to a 1-browser render |

Tried and dropped: speaking sentences in parallel processes (20 s with 1 worker, 19-31 s with 2-4; the model
already uses every core).

## What changed

- `scripts/voice.py`: `data/voice-cache/` keeps each sentence's audio and each line's measured length, keyed by
  voice, speed, language and text. Only changed sentences are spoken again. The cache is safe to delete.
- `scripts/engage.py --estimate`: checks the script on estimated timing (`estimate.py`, 3.1 words per second for
  Kokoro am_michael x1.0) before any voice is made. Run it again without the flag after `voice.py`.
- `tools/capture.mjs video`: `JOBS` browsers (default 4; 6 was no faster) draw frames in blocks of 30 while one
  encoder receives them in order, so the file equals a single-browser render.
- `tools/capture.mjs` `orderProbe`: before going parallel it draws the middle of every shot in two different orders
  and compares the images; any mismatch means frames depend on drawing order, and it renders with one browser.

## Repeatability fixes found on the way (they also fix the old tool)

- The GPU-accelerated 2D canvas drew large animated text slightly differently from run to run (two identical
  single-browser renders differed, PSNR min 56 dB). Chrome now runs with `--disable-accelerated-2d-canvas`: renders are
  byte-identical run to run, at the same speed, with no visible difference (checked side by side).
- `Math.random` is seeded before a page's code runs, so "random" textures and particles are the same in every browser.
- Every style's `main.js` resets the canvas state at the start of each frame and loads every declared font before
  the first frame, so a frame cannot inherit settings or a fallback font from whatever was drawn before it.

## Known limit

The 3D kits are not order-independent (for example `Human.pose()` keeps the last eye direction unless a shot sets
`look`), so 3D videos render with one browser. Making those kits pure would unlock parallel 3D rendering; it changes
how existing 3D shots look where they relied on carried-over state, so it needs its own review.

## First whole video with the new tools (`videos/ai-bubble`, 8 min 17 s, 2026-11-16)

Measured on the wall clock, load about 5-7: pre-voice script check 0.02 s per run (three rounds of fixes before any
voice was made) · voice-over 83 s · word timing 56 s · check + cues + sound mix 10 s · render 84 s (14,920 frames,
4 browsers) · subtitles, upload text, thumbnail and contact sheet 5 s. From starting the script to the finished
MP4: 464 s (under 8 minutes), not counting the fact research done before it.
