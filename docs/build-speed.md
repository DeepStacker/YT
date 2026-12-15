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

## First whole video with the new tools (`ai-bubble` (published; folder removed after upload), 8 min 17 s, 2026-11-16)

Measured on the wall clock, load about 5-7: pre-voice script check 0.02 s per run (three rounds of fixes before any
voice was made) · voice-over 83 s · word timing 56 s · check + cues + sound mix 10 s · render 84 s (14,920 frames,
4 browsers) · subtitles, upload text, thumbnail and contact sheet 5 s. From starting the script to the finished
MP4: 464 s (under 8 minutes), not counting the fact research done before it.

## GPU test, 3D (2026-11-21, owner asked whether the Mac GPU is used)
Chrome draws WebGL on the Apple GPU by default ("ANGLE Metal Renderer: Apple M4 Pro"); `SOFTWARE_GL=1` forces the
CPU (SwiftShader). 10 s (300 frames) of `dark-file-05` (published; folder removed after upload) (Night File 3D), 4 browsers (the order probe passed),
machine load about 3-5, silent:

| Setting | Wall clock | Render |
|---|---|---|
| GPU, normal quality | 13 s | 6 s |
| GPU, sharp preset (`QS='&res=1.5&shadow=4096'`) | 10 s | 7 s |
| CPU only (`SOFTWARE_GL=1`) | 95 s | 71 s |

The GPU is about 12x faster than the CPU here; the sharp preset costs almost nothing on it, so use it for 3D masters.
Frames from the three versions look the same.

## GPU test, 2D (2026-11-21, owner asked to use the GPU for 2D too)
`GPU2D=1` (new switch in `capture.mjs`) lets Chrome draw the 2D canvas on the GPU. 60 s of `nvidia` (published; folder removed after upload) (wide, 1,800
frames, 4 browsers), run in both orders: **CPU canvas 30 s, GPU canvas 52-53 s**; the images differ slightly
(PSNR 43.9 dB, not visible). Copying every finished frame back from the GPU costs more than drawing flat shapes on
the CPU, so 2D stays on the CPU by default; 3D (WebGL) stays on the GPU, where it is 12x faster.
