# Real Footage: narrated shorts on real video clips, 9:16

Real people and places from free stock libraries (Pexels, Pixabay), one clip per cut line, with the same word-synced
captions, pop-in facts, sound and music as the code-drawn styles. Use it when the story needs the real world (everyday
life, places, nature, cities, work, sport). Use a code-drawn style when cameras can't show it (inside the body, x-rays,
history before film, a specific person's story): stock clips can only show what exists.
Example: `example/` = **WHAT HAPPENS TO YOUR BRAIN IF YOU SCROLL IN BED?** (39 s, 11 clips). It renders offline with
placeholder clips (`footage.py placeholder`); with a key, `footage.py fetch` gets the real ones.

## 1. The look (rules)
- **One clip per line, cut just before the line.** Clips get a slow push-in, a light contrast/saturation grade and a soft
  vignette (footage.py build), so different sources sit together.
- **The clip must match the words.** Write `"clip"` as what the camera sees ("woman yawning in bed", not "melatonin").
  Abstract lines get a literal picture (a clock, a phone screen, a dark window).
- **Faces are fine; identifiable people are real people.** Never imply a stock person did, said or suffered something
  (no "this man is addicted"); the narration talks to *you*, the clips illustrate. No medical claims about who is shown.
- Captions: sentence case, 1-3 words, white with a dark outline, one yellow word (same as Deep Dive, y 1480).
  Facts: pills at the top (`show` in script.json), never over faces.

## 2. Format
- 1080x1920, 30 fps, 25-60 s (longer works; it's just more clips). Any voice, any language, AI or own voice, emotion engine.
- Music: `"bed"` for light topics, `"tension"` for serious ones.

## 3. The pipeline
```
voice.py → words.py → footage.py <proj> fetch → footage.py <proj> build → capture.mjs check → cues → mix.py → sheet → video
```
- `fetch` needs a free key: `~/.faceless-shorts/pexels.key` (https://www.pexels.com/api/) or `$PEXELS_API_KEY`;
  Pixabay (`pixabay.key`) is the fallback. Clips are cached in `footage/` (with `.json` credits); `--refresh` re-searches.
- Per line in script.json: `clip` (search words), `pick` (use the n-th result), `clip_from` (start offset s), `focus`
  (crop centre 0 left … 1 right), `push` (zoom amount, default 0.06), `clip_file` (your own clip), `show` (facts).
- After any timing change (new voice, edited script), run `build` again: frames are cut to the exact narration.
- Credits live in `data/footage.json`; `deliver.py` adds them to `<name>.upload.txt` (not required by the licences, but kind).

## 4. Engine map (`example/src/`)
| file | gives you |
|---|---|
| `main.js` | awaits footage frame `data/broll/f#####.jpg` for time t, paints it, then shots' 2D layer, then captions |
| `shots.js` | builds the shot list from script.json: one shot per line, `show` items pop on their word (`Wd`), whoosh/pop cues |
| `core/look2d.js` | `pill`, `label`, `warning`, `blackout` (shared with Deep Dive) |
| `core/captions.js`, `core/timing.js` | the shared caption + timing modules (any language, `keys`, `labels`, `tr()`) |

## 5. QA pitfalls
- Watch the sheet for clips that don't match their line, watermarks/logos, text inside the clip, and faces under pills.
- A clip shorter than its line loops (visible jump): pick a longer one (`pick`) or split the line.
- Landscape clips are centre-cropped to 9:16: set `focus` so the subject stays in frame.
