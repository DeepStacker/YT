# Real Footage: narrated shorts on real pictures, 9:16

Real people, places, products and documents: free stock clips (Pixabay; Pexels when a key exists), real photos (Wikimedia
Commons, credited), screen captures of public web pages and clean animated numbers and charts, with the same word-synced
captions, sound and music as the code-drawn styles. Since 2026-11-29 it is the channel's main format for Shorts (AGENTS.md,
"Real visuals first, fast cuts"): a new picture every 1-2 s, each showing exactly what is said at that moment. Use a
code-drawn style only where no camera can go (inside a machine, history before film).
Examples: `example/` (the original one-clip-per-line format, renders offline with `footage.py placeholder`); the fast format
in `videos/short-blackfriday-real/` and `videos/short-gta-stock-real/` (2026-11-29; folders are removed once uploaded, see
`channel/published.json`).

## 1. The look (rules)
- **Fast pictures:** several pictures per line, each cut on the word that names it (`"shots"`, below). No picture stays more
  than 2.6 s (`footage.py build` fails the video otherwise and prints the average; aim for 1.3-1.8 s). No slow pans over a
  still: stills punch in fast (0.45 s) and then drift.
- **Frame 0 is the hook:** the most shocking true thing, already complete on the first frame (an overlay's `"pre"` skips its
  entrance), never a fade from black. A Short whose last line has `"loop": true` ends without a fade, so the replay cuts
  straight into line 0.
- **The picture matches the words:** a stock clip shows what the camera would see; a claim from a study, filing or news story
  shows that page with the sentence highlighted (`hl`); a price shows the real price chart; a number becomes an animated count.
- **Real people are real:** stock people only illustrate ("you"), never the subject of a claim; named people, companies and
  places are Commons photos (credit on screen and in the description). No trailer or gameplay footage, no other creator's video.
- **Pages:** capture at phone width (`webshot.mjs --width 420 --scale 3`) so text is readable at zoom 1; crop a long page to the
  part that matters (ffmpeg `crop`) so press contacts, ads and game art stay out of frame. Credit the site (`"credit"`, shown
  as "SOURCE: ..." at the top). Never log in, never solve a bot check (webshot refuses them), never hide a correction.
- **Sharp stock only:** 4K or vertical clips; `footage.py` skips clips Pixabay marks AI-generated or low quality and lists
  every 1080p landscape clip as soft (cropped to 9:16 it is upscaled 1.8x). Use a soft clip only briefly, or dimmed under a graphic.
- Captions: 1-3 words, one yellow word, y 1480 (the frame's lower area gets a soft shade on stills so they read on white pages).
  Keep overlays in y 200-1300. A line's last caption leaves with its picture.

## 2. Format
- 1080x1920, 30 fps, 30-60 s like every Short (AGENTS.md). `am_michael` + `"voice_fx": "broadcast"`.
- Music: `"tension"` for money and evidence stories, `"bed"` for light ones.

## 3. The pipeline
```
build.py: plan → voice → words → qa → engage → ai → footage (fetch + build) → check → cues → mix → sheet → video → qa_render → thumb → deliver → seo → small
```
- Find clips by eye: `scripts/py SKILL/scripts/footage.py . search "shopping mall" --n 16` writes `review/search/<words>.jpg`
  (tiles in the printed order with id, size, length, sharp/SOFT); put the chosen `"id"` in the shot.
- Capture pages: `node SKILL/tools/webshot.mjs data/pages/<name>.png <url> [--width 420 --height 2000 --scale 3] [--hide "css"]
  [--headless]` (opens a window with a throwaway profile; many sites refuse headless Chrome). Sites that block automated
  browsers entirely (camelcamelcamel, Cloudflare-protected news) can be captured by hand in Chrome; keep the PNG in `data/pages/`.
- `footage.py fetch` downloads clips (`footage/`, with `.json` credits) and Commons photos (`data/photos/`, pinned in the
  script as `"file"`), and writes credits to `data/footage.json` and `data/photos.json` (deliver.py puts them in the description).
- `footage.py build` cuts the clips into `data/broll/f#####.jpg` on the narration's clock and writes `data/broll.json`
  (every picture: line, start, end, kind). Run it again after any timing change (build.py does).

## 4. script.json per line
- Original format: `clip` (search words), `pick`, `clip_from`, `focus` (crop centre 0 left … 1 right), `push`, `clip_file`, `show`
  (pills that pop on a word).
- Fast format: `"shots": [ {...}, ... ]`, the first at the line's cut, each later one on its `"on"` word. A shot is ONE of
  - `{"id": 57128}` (a Pixabay clip) or `{"clip": "search words", "pick": n}`, with `focus`, `from` (start s), `push`, `speed`;
  - `{"image": "data/pages/x.png", "credit": "Keepa (keepa.com)", "url": "..."}` (a capture or own photo; `credit` required);
  - `{"commons": "File:Exact name.jpg"}` (a Wikimedia Commons photo, free licences only; credited on screen);
  - `{"color": "#0E1116"}` (a ground for a full-frame graphic).
  Stills take `"to": [cx, cy, zoom]` (the image point at the frame's focus, 0..1; zoom 1 = image as wide as the frame, or
  covering it with `"fit": "cover"`), optional `"from"` (default: 12 % wider), `"y"` (focus height, default 820; 960 for
  cover), `"punch"` (s), `"drift"`, `"dim"`, `"ground"`. Any shot takes `"over": [...]` overlays and `"shade"`.
- Overlays (`src/core/graphics.js`, each with optional `"on"` word and `"pre"` seconds): `count` (number counting up, keeps
  `$`/`%`/decimals; `from`, `label`, `sub`, `bg`), `strike` (old price struck, new one pops, `badge`), `ratio` (n price tags,
  `hi` red, `label`), `tag` (callout pointing at `at: [ix, iy]` on the image; stays inside the frame), `mark` (marker ring or
  box on the image), `hl` (highlighter over a quoted sentence, line by line: `boxes: [[ix0, iy0, ix1, iy1], ...]`), `timer`,
  `line` (a line chart drawing itself: `values`, `labels: [{i, text, below}]`, `min`, `max`), `kicker` (label pill), `stamp`.

## 5. Engine map (`example/src/`)
| file | gives you |
|---|---|
| `main.js` | draws the picture of time t (clip frame, still or ground), the shot's overlays, watermark, link badge, captions; no fade-in; no fade-out when the last line loops |
| `shots.js` | one line: `export { buildShots } from './core/reel.js';` (every video's `src/shots.js` is the same line) |
| `core/reel.js` | the shot list from `data/broll.json` + script.json: stills with punch-in over a dark blurred copy, credits, overlays, sound cues |
| `core/graphics.js` | the motion graphics above |
| `core/look2d.js` | `pill`, `label` (the original `show` items) |
| `core/captions.js`, shared `core/timing.js` | captions + timing (any language, `keys`, `labels`, `tr()`) |

## 6. QA pitfalls
- Watch the sheet for clips that don't match their line, watermarks/logos, text inside the clip, faces under overlays, and a
  stock person shown while the narration makes a claim about someone.
- A highlighter box set from a guessed coordinate lands on the wrong line: crop the page, look at it, measure the line.
- A page zoomed past its text column cuts words at both edges: capture at phone width and keep zoom near 1.
- Charts: a wide chart in a 9:16 frame is small; zoom into the part the line talks about and point at it with `tag`/`mark`.
- `qa_render.py` checks the true peak after the AAC encode (capture.mjs encodes audio at 256k since 2026-11-29: 192k put a
  +5 dB click on one voice transient).
