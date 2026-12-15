# Peel the Stack Studio: intro reel

A 48 s, 16:9 promo for the Fiverr seller account: the gig video on both gigs, and a candidate profile intro (Fiverr's
profile intro asks for the seller on camera, see `../intro-video.md`, so it may be refused there). No person, no face;
the narration is the channel voice (Kokoro `am_michael`, broadcast finish) speaking as the studio and saying that the
voiceover is AI. Every picture is ours: clean re-renders of three Studio 3D videos, a three.js logo, and 2D graphics.

It is not a channel video: no series, hook, products or upload block, so `engage.py`, `deliver.py` and the build
pipeline's channel gates do not apply. The voice gate (`qa_voice.py`, VOICE OK) and a frame check do.

## Files

| File | What it is |
|---|---|
| `script.json` | narration lines and pacing for `voice.py`; `"music"` points `mix.py` at `data/music.wav` |
| `clips.json` | which seconds of which source video become plates, and the clips cut from them |
| `prep.py` | `plates`: re-renders those seconds clean (no captions, labels, watermark); `clips`: cuts them into JPG frames and writes the narration envelope |
| `music.py` | the 120 BPM music bed, synthesised with `tools/mix.py`'s helpers, structured around the reel's sections |
| `index.html`, `src/main.js` | the page `capture.mjs` renders: boot, captions, sound cues, the peel transition between sections |
| `src/reel/scenes.js` | the scenes in order, each a pure function of time |
| `src/reel/logo3d.js` | the 3D mark: three clear-coat slabs and a top sheet that curls back |
| `src/reel/fx.js` | drawing helpers: clip frames, panels, blurred fills, kinetic type, captions, the peel |

`"style": "studio-3d"` in `script.json` only lends the page the shared fonts, three.js and `timing.js`; the reel
overrides `index.html` and `src/main.js` and uses none of the engine's shots.

## Rebuild

From this folder (`SKILL` = `../../../.agents/skills/faceless-shorts`):

```
SKILL/scripts/py SKILL/scripts/voice.py .        # data/narration.wav + data/lines.json
SKILL/scripts/py SKILL/scripts/words.py .        # data/words.json
SKILL/scripts/py SKILL/scripts/qa_voice.py .     # must print VOICE OK
SKILL/scripts/py prep.py plates                   # ~3 min; needs the three source projects' data/ folders
SKILL/scripts/py prep.py clips                    # data/clips/ (~130 MB) + data/env.json
SKILL/scripts/py music.py                         # data/music.wav
node SKILL/tools/capture.mjs check                # CHECK OK
node SKILL/tools/capture.mjs cues && SKILL/scripts/py SKILL/tools/mix.py .
node SKILL/tools/capture.mjs sheet review/all.jpg 0.5 8     # look at it
MASTER=1 node SKILL/tools/capture.mjs video renders/studio-intro.mp4
```

Then the two delivery encodes (two-pass H.264 + AAC, sizes for Fiverr's 50 MB limit and our 10 MB upload tool):

```
ffmpeg -y -i renders/studio-intro.mp4 -c:v libx264 -preset slow -b:v 7000k -pass 1 -an -f mp4 /dev/null
ffmpeg -y -i renders/studio-intro.mp4 -c:v libx264 -preset slow -b:v 7000k -pass 2 -c:a aac -b:a 192k -movflags +faststart ../samples/studio-intro.mp4
ffmpeg -y -i renders/studio-intro.mp4 -c:v libx264 -preset slow -b:v 1300k -pass 1 -an -f mp4 /dev/null
ffmpeg -y -i renders/studio-intro.mp4 -c:v libx264 -preset slow -b:v 1300k -pass 2 -c:a aac -b:a 128k -movflags +faststart ../samples/studio-intro.small.mp4
ffmpeg -y -ss 45 -i renders/studio-intro.mp4 -frames:v 1 -vf scale=1280:720 -q:v 2 ../images/studio-intro-poster.jpg
```

`data/`, `review/` and `renders/` are build output and stay out of git (`.gitignore`); `data/lines.json`,
`data/words.json` and the audio are rebuilt by the steps above.

## Sources of the pictures

| Clips | Source (our own render) |
|---|---|
| `lib-*` | `videos/short-inside-liberty-skin` (Studio 3D Short) |
| `tun-*` | `videos/short-built-wrong-tunnel` (Studio 3D Short) |
| `cab-*` | `videos/undersea-cables` (Studio 3D long video) |

When those folders are removed after upload (`clean.py --remove`), the plates can no longer be rebuilt: keep the
finished files in `../samples/` (ignored by git, back them up with the masters).
