# Inside Out: flat 2D "What happens if…?" shorts, 9:16

Curious, slightly shocking, satisfying. A simple flat hero, x-ray cutaways into the body, organs and props as clean
vector shapes, bold 1-3 word captions with one yellow word, and a cut every 1-3 seconds with the camera always moving.
Example to study and copy: `example/` = **WHAT IF YOU SWALLOW GUM?** (30 s, 11 shots). Style sheet: `style-sheet.png`.

## 1. The look (rules from the sheet: do not break them)
- **Flat shapes only.** No gradients, textures or realistic lighting. Depth comes from flat darker/lighter tones of the
  same colour (shirt shade, organ highlight), never from blur or glow.
- **Palette:** skin `#E8B89A` · organ pink `#E57A8A` · danger red `#D62839` · x-ray cyan `#4FD1E8` · highlight yellow
  `#FFD43B` · background `#F4F1EA`, plus ink `#1A1A1E` and the derived shades in `lib.js` `C`.
- **X-ray cyan is only for inside-the-body views** (skeleton, x-ray film background, gut glow). **Red marks danger or the
  problem** (X, warning, blockage ring, stopwatch hand). **Yellow is the one keyword per caption**, impact bursts and acid.
- **One visual mode per shot.** X-ray means the whole body is x-ray (arms, neck, legs), only the head stays normal.
- Characters are minimal and friendly: round head, dot eyes with a highlight, simple tee and pants, expressive brows and
  mouth. They react on the beat (gulp, shock, smirk, finger wag) and may look at the camera on the twist ending.
- Mood: curious, slightly shocking, satisfying. Accurate science, no gore, no injury on screen.

## 2. Format
- **1080x1920, 30 fps, 25-45 s.** Lead silence 0.45 s, outro 0.9 s (they're in `script.json`).
- **Story shape:** hook question (hero + the thing) → x-ray: where it goes → close-up of what happens → the key fact →
  myth busted (red X) → what really happens → time passes → **twist: "but if you…"** (danger, red) → the hero's punchy
  last line to camera (loops back to the hook).
- **One line = one shot = one cut**, and a sentence usually spans 2-3 lines (`"It slides down your throat and lands
  right in your stomach,"` / `"where strong acid gets to work on it."`). The voice speaks each sentence in one pass, so
  it sounds natural, and the cuts are found at the pauses inside it. Shots are 1.5-3.5 s; split a line that runs longer. Every cut gets a punch-in + a brief
  white flash + a whoosh (automatic in `main.js`; add the whoosh cue yourself).
- **Narration:** conversational, like explaining to a friend: flowing sentences with connecting words, never a list of
  caption-like fragments. Kokoro `am_michael` x1.0 with `"voice_fx": "broadcast"` (Peel the Stack's channel voice; long videos x0.93) (or `am_puck` for playful, `af_heart` for a warm female voice). Calm, curious,
  matter-of-fact. Numbers spelled as said.

## 3. Captions
`script.json` line: `{ "text": "Stuck for seven years? Total myth.", "caps": "STUCK 7 *YEARS? | TOTAL *MYTH" }`
- `|` splits the line into caption chunks; `*` marks the ONE yellow word of each chunk. 1-3 words per chunk.
- A chunk appears when its first word is spoken (matched by spelling, else by word count), pops in (0.2 s overshoot), and
  stays until the next chunk. Inter Black 150 px, white, ink outline 30 px + drop, centred at y 1400 (`CAP` in captions.js).
- Caps may differ from the spoken words ("7" for "seven") but should start with the same word as the spoken chunk.
- Without `caps`, lines are auto-chunked (2-3 words, longest word yellow): fine for drafts, write caps for the final.

## 4. Engine map (`example/`)
| file | gives you |
|---|---|
| `script.json` | title, voice, speed, lead, outro, gap, music (`bed`·`none`·`audio/x.mp3`), sources, lines `{text, caps, gap}` |
| `src/shots.js` | **the per-video file**: the shot list + sound cues |
| `src/core/kit.js` | the component zoo (below) |
| `src/core/lib.js` | `W H FPS`, palette `C`, `clamp lerp seg eo eio eob rnd`, `rr circle ell line fillAll bigText` |
| `src/core/tech.js` | flat tech/product pieces (`import * as X`): `chat` window, `logo`, `cloud`, `doc`, `chunk`, `vec`, `db`, `beam`, `tool`, `hub`, `wire`, `badge`, `lock`, `shield`, `redact`, `meter`, `bolt`, `chip`, `panel` (trace/log/eval), `stack` (layers), `mark`, `task` |
| `src/main.js` (formats) | `"format": "wide"` in script.json renders 16:9 with chapters, a talking host and a progress bar (SKILL.md, Long widescreen videos); shots may set `mood` / `hostInScene` |
| `src/core/money.js` + `"look": "bold"` | illustrated money scenes (pump, split, swipe, shrink, store, loop, gate, hotdog, chart, grid100, card3d, gap, many, cash, math, tip, scale, receipt, timeline; options at the top of the file) and the bold colour look: chapter colours with moving stripes, white panels, counting numbers, push transitions; bold Shorts draw scenes 10% larger with captions near y 1640. A video imports `./core/money.js` in its `src/shots.js`. References: `../../references/gas-stations/`, `../../references/costco/`, `videos/short-gas-two-dollars/` |
| `src/core/objects.js` | the objects library (section 8): 29 scenes of devices, money flows, goods, internet, systems and places; a video imports `./core/objects.js` after money.js. Contact sheet: `objects-gallery.jpg` |
| `src/core/mechanism.js` | Mechanism's system world (§10): an isometric world of buildings, rails and a travelling message on a camera rail, the phone screen design and the flow strip; a video imports it as `./core/mechanism.js` in its own `src/shots.js` (example `videos/mech-upi`) |
| `src/core/timing.js` | `L(i)` line start, `Le(i)` line end, `Wd(word, line)` word start (prefix match, throws if missing), `T.dur` |
| `src/core/captions.js` | caption chunking + drawing (`CAP` = position/size) |
| `src/main.js` | boot, camera (punch-in + slow push), cut flash, fades, `window.OP` for capture |
| `SKILL/shared/src/core/aiclip.js` | AI illustrations (SKILL.md, "AI illustrations"): the `aiclip` scene (scripted.js; a generic clip from the local LTX-Video model, full frame), `"backdrop": { "ai": id }` and the `phone` scene's `"ai": id` screen; `main.js` waits for each exact frame (`withAI`) and labels the shot "AI ILLUSTRATION" under the watermark |
| `SKILL/shared/src/core/thumbs.js` | the ten shared thumbnail layouts and their palettes (section 9); `main.js` `OP.thumbFrame` draws them |
| `SKILL/tools/capture.mjs` | `check` · `cues` · `sheet` · `frames` · `video [start end] [--draft]` · `thumb` · `thumbs [specs.json]` · `preview` |
| `SKILL/tools/mix.py` | voice + music bed (ducked) + procedural effects → `data/mix.wav` |
| `data/` | `lines.json`, `words.json` (timing), `narration.wav`, `cues.json`, `mix.wav` |

## 5. The component zoo (`kit.js`, `import * as K`)
**Hero** `K.man({ x, y, s, arm, armL, finger, eyes, mouth, chew, brow, smirk, frown, look, xray, pulse, holding, inside })`
- origin = chest centre; at `s: 1` he is ~1100 px tall (head top ≈ -480, feet ≈ +620). Close-up: `s: 1.6-2.0`, y 1150-1300.
- `arm`: `K.ARM.down | mouth | point | wave | hip`, blend with `K.armPose(a, b, t)`. `finger`: angle (rad) shows a raised
  index finger (wag with `Math.sin(lt * 11) * 0.35`).
- `eyes`: `'n' | 'wide' | 'closed'` · `mouth`: `'smile' | 'smirk' | 'chew' | 'o' | 'flat' | 'grin'` · `brow` 0..1 raise.
- `xray: true` turns the whole body into x-ray (skeleton, stomach), head stays normal. `pulse` 0..1 swells the stomach.
- `holding: (x, y) => K.gum(x, y, 0.55)` draws a prop AT THE HAND (it follows the arm). `inside: [x, y, rot]` = a gum
  inside the body in local coords; `K.foodAt(u)` walks mouth → throat → stomach (u 0..1).
**Organs & props** `K.gum(x, y, s, rot, sx, sy)` · `K.stomach(x, y, s, pulse)` + `K.stomachTop(x, y, s)` · `K.heart(x, y, s, beat)`
· `K.stopwatch(x, y, s, angle)` · `K.calendar(x, y, s, '7', 'YEARS', rot)` · `K.makeGut()` → `{ draw(), at(u) }` serpentine
intestine · `K.gutTube(y, t)` straight gut close-up.
**Graphics** `K.pill(text, x, y, size, bg, fg, scale)` · `K.tag(text, x, y, targetX, targetY, size, scale)` · `K.redX(x, y, s, alpha)`
· `K.arrow(x, y, len, angle, alpha)` · `K.warning(x, y, s)` · `K.chomper(x, y, r, open, flip)` (enzymes) · `K.burst(x, y, s, a)`
· `K.speedLines(x, y, a)` · `K.shockLines(x, y, r, a)` · `bigText(text, x, y, size, fill, rot, scale)` (e.g. "GULP!").
**Backgrounds** `K.room()` (A, real world) · `K.xray(t)` (B, x-ray film + scan line) · `K.insideStomach(t, acid)` (C, macro).
New topic = new components: add them to kit.js in the same look (flat fills, one darker shade, one light highlight, ink
outlines only on graphics), document them here, and check them full size.

## 6. A shot
```js
const st = cut(5), slam = Wd('myth', 5) - st - 0.05;          // cut just before line 5; the X lands on "myth"
add({ id: 'S06', at: st, cam: [540, 800], zoom: 0.06, note: 'calendar drops, red X on "myth"',
  draw(lt, d, t) {                                              // pure function of time: no state between frames
    ctx.fillStyle = C.bg; ctx.fillRect(-300, -300, W + 600, H + 600);   // fill past the edges (the camera zooms)
    K.calendar(540, lerp(-400, 780, eob(seg(lt, 0, 0.45))), 1, '7', 'YEARS');
    if (lt > slam) K.redX(540, 780, lerp(1.9, 1, eo(seg(lt, slam, slam + 0.2))), 1);
  } });
cue(st, 'whoosh'); cue(st + 0.4, 'thud'); cue(st + slam + 0.1, 'slam');
```
`cam` = the point the camera pushes toward; `zoom` = how much it pushes over the shot (0.06 default, 0.3 = strong).
Keep the hero and key objects between y 250 and 1250 so the caption (y 1250-1550) never covers them.

**Sound cues** `cue(t, type, { gain, dur })`: `whoosh` (every cut) · `slide` (dur, something travelling) · `pop` (a label
appears) · `plop` (lands in liquid) · `gulp` · `boing` (bounce, comedic beat) · `bubbles` (dur) · `sizzle` (dur, acid) ·
`sparkle` (dur, dissolving / magic) · `thud` (something lands) · `slam` (the big X / impact) · `tock` (time passing,
soft) · `zip` (fast exit) · `alarm` (dur, low danger pulse). All soft and rounded by design.

## 7. QA pitfalls we've hit (check these first)
- An x-ray body with normal shirt sleeves or skin arms → `xray: true` handles the whole body; never x-ray only part.
- A prop floating where it will be, before the hand gets there → use `holding`, which follows the hand.
- A moving object crossing a label or counter (the gum zipping through "DAY 3") → give moving things their own lane.
- A caption landing a word early → put `caps` chunk boundaries on real spoken words; check `capture.mjs check` output.
- Things hidden under the caption → keep key action above y 1250.

## 8. Objects library (`example/src/core/objects.js`)
Made 2026-11-22 because videos built only from cards, bars and lists all looked alike (owner: "same objects, same way of
explanation"). Each scene draws a real-world object or mechanism and animates the moment the narration names, so a story
about a fee shows the statement, a story about an outage shows the network failing. Every scene, finished, is on
`objects-gallery.jpg` (next to this file); options are listed at the top of each section of `objects.js`.

| group | scenes (what each shows) |
|---|---|
| devices and parts | `phone` (screen: apps, text, price, video; `explode` into labelled layers) · `laptop` (spec screen, a bar shrinks or grows) · `part` (SSD or RAM stick, swinging price tag, `old` price struck out) · `chip` (lid fades, dive into the die's cores) · `router` (Wi-Fi waves and data to devices; `weak` drops them) · `battery` (charge or drain, `health` greys out lost capacity) · `cooling` (rack with air flow and thermometer, or liquid loop to a tower losing vapour) |
| money and business | `notify` (lock-screen alerts stacking) · `stock` (price line with annotated events) · `statement` (card statement, the fee highlighted and circled) · `renewals` (calendar of subscriptions renewing into a total) · `checkout` (fees added one by one, total climbs, cursor to pay) · `auction` (ad slot, bidders racing, winner fills the slot) |
| goods moving | `supply` (stops joined by roads with moving boxes; `jam` piles them up) · `ship` (container ship at sea with a voyage strip and day count) · `route` (delivery truck on a street map, a pin ticked at each word) |
| internet and apps | `browser` (page loading, then a status code such as 503 with an unplugged cable, or the page) · `appstore` (rating, download, `drop` review-bombs it) · `search` (AI answer box pushes the links down) · `thread` (phone message bubbles, typing dots, Read) |
| systems and security | `outage` (network failure spreading hop by hop) · `gauge` (dial and display for power, water, heat, speed) · `robot` (`arm` picking boxes off a conveyor, or a `fleet` of warehouse robots) · `countdown` (time-lapse clock, draining time, alarm) · `breach` (password cracked letter by letter, lock bursts, leaked rows) |
| people and places | `queue` (people filling a roped line, counter) · `world` (map zoomed to the regions used; highlights and flow arcs) · `skyline` (city at night or day, one tower lights up) · `factory` (conveyor and machines changing each item, counter) |

Rules the library keeps (follow them when adding a scene): content between y 230 and 1220; pills through `lab()`, which
shrinks text and keeps it inside x 110..970 because bold Shorts draw scenes 10% larger and the camera pushes in; every label
through `tr()` (Hindi `labels` render in Devanagari); full-bleed sea, sky, roads and belts span `VIEW` so the wide layout is
filled edge to edge; a pure function of time (checked by drawing frames forward and in reverse: identical); a scene's
first element shows within 0.4 s (`first()` / `soon()`); generic names only, no brand logos. `gadget(kind, ...)` (small
devices) and `place(kind, ...)` (factory, ship, port, warehouse, store, truck, plane, house, data centre) are exported for
a video's own scenes. A new reusable object goes into `objects.js` with its options in the section header, then onto the
gallery sheet.

## 9. Thumbnails (long videos)
The owner, 2026-11-23: "you are creating that thumbnail every time in the same way, which feels repeated". The four
layouts in `main.js` (`money`, `vs`, `xcheck`, `poster`) all show the same cartoon host, Inter Black, flat colour blocks
and a red arrow. Eleven layouts in `SKILL/shared/src/core/thumbs.js` look different from those and from each other, and any
engine can draw them (Studio 3D too, with its frames saved as pictures). None needs the host.

| layout | what it shows | spec (besides `layout`, `palette`) |
|---|---|---|
| `photo` | the named person's or company's real photo, full bleed, claim low-left in condensed type, one word on a colour block, optional ringed portrait | `photo`, `big`, `sub`, `inset: { photo }` |
| `dossier` | a "leaked document" on a blurred real scene: typewriter text, redactions, one marked line, a worn rubber stamp | `photo` (backdrop), `title`, `line`, `stamp` |
| `rocket` | a chart line that runs flat, then leaves through the top of the frame | `points` (real values), `big`, `start`, `end` |
| `hotspot` | a map (scene) or aerial photo gone dark around one glowing place | `scene` or `photo`, `spot: [x, y]`, `r`, `label`, `big` |
| `headline` | a front page of our own design (masthead "PEEL THE STACK", never a real outlet) with a serif headline and a newsprint photo | `photo`, `big`, `dateline` |
| `split` | before / after: the left half in grey, the right in colour, torn apart, an arrow between | `photo` (or one per side), `before: { text, label }`, `after: {...}` |
| `closeup` | one object so close it fills the frame, one hollow giant word | `photo`/`image`/`scene`, `zoom`, `focus`, `big` |
| `cutaway` | the "inside the famous object" look (2026-12-01): a clean, bright 3D render of the object cut open, full frame, and only its name small at the bottom left on a thin colour bar; no number, no hollow word | `image` (a 3D frame), `photo`, `big` (the name, `\|` for two lines), `sub` |
| `noir` | a cinematic still in letterbox, teal-orange grade, a hand-drawn marker circle | `image` (3D frame) or `photo`, `circle: [x, y, r]`, `big`, `sub` |
| `number` | one giant number on one flat colour, a small label: a Swiss poster | `big`, `sub` |
| `question` | the subject blurred behind a giant question mark, the question in 2-3 words | `photo`/`image`/`scene`, `big` |

- **Pictures**: `"photo"` is a file in `data/photos/` with its credit in `data/photos.json` (fetched by `photos.py` from
  Commons; `deliver.py` writes the credit into the description); `"image"` is our own picture (e.g. a 3D frame in
  `data/thumbs/`); `"scene"` is any scene spec, drawn finished (inside-out only). `"focus": [fx, fy]` and `"zoom"` crop it.
  No AI-generated faces or images, no real outlet's logos or mastheads.
- **Text**: `"big"` uses `|` for a line break and `*word` for the highlighted word. At most 5 words of feed text per
  thumbnail (3-4 is better): look at it at 168x94, YouTube's small size. Every claim must be delivered in the video.
- **Palette**: `"palette"` is one of `red orange yellow green teal blue purple pink black white` (the dominant colour).
- **Corner**: every layout keeps x > 1600, y > 900 clear for YouTube's duration badge.
- **Variety gate** (`scripts/thumbs.py check`, run by `build.py`'s thumb step): a long video needs `"thumb"` plus
  `"thumb_variants"` in 3 different layouts (YouTube's Test & compare), and `"thumb"` may not reuse the layout or the
  dominant colour of the channel's last 3 long videos in `channel/thumb-history.json` (`youtube.py upload` records each
  upload; `thumbs.py record <video>` after a Studio upload). Prefer the shared layouts; the four old ones still render.
- **Render**: `capture.mjs thumbs` writes `"thumb"` to `renders/<name>.thumb.jpg` and each variant to its `"file"`
  (default `renders/<name>.thumb-<n>.jpg`); `capture.mjs thumbs trial.json` renders a list of specs (each with `"file"`)
  without touching script.json, for trying ideas.

## 10. Mechanism's system world (`example/src/core/mechanism.js`, 2026-12-03)
The look of every Short on Mechanism (@MechanismIndia, script.json `"channel": "mirror"`): how one of India's systems
works, shown as one isometric world. First video: `videos/mech-upi` (UPI); its `src/shots.js` is the worked example.
- **Look:** dark ground `#101318` with a faint steel iso grid; buildings in flat steel tones (top light, left mid, right
  dark); one hero colour, brass `#F2A900` (the message or the money); teal `#1FC8B0` for replies, success and data coming
  back; red only for a failure; dashed grey for a path nothing really travels. Real figures carry a source line.
- **One world, one camera:** buildings stand on a plane in "plane px"; `camRail(keys, t)` eases between keys
  `[t, { x, y, z, move, dx, dy, push }]` (absolute film time; it keeps drifting and pushing while held, so no frame
  freezes); `view(cam, fn)` draws the world, `P(cam, X, Y, Z)` projects a point for 2D labels. Shots share the world and
  set `punch: false, flash: false, zoom: 0` (main.js shot flags) so cuts never punch or flash.
- **Pieces:** `bank`, `server`, `hub` (the switch hall with the channel's gear turning on its roof), `vault`, `stall`,
  `phoneStand` (a phone standing on the ground whose screen is `phoneUI`, readable when the camera comes close), `tower`,
  `box` + `face` (any block; draw details in a face's unit square), `rail` (dashes flow with `flow`, lit with `active`),
  `packet` (the message: a hovering capsule with a glyph and trail), `along`/`trailOf`, `field` (the whole country's
  traffic when the camera is far out; marks scale with `zoom`). Overlays in frame px: `tag` (label with leader line),
  `pill`, `readout`, `ledger`, `lookup`, `tally`, `clockRing`, `photoCard`, `noMoney`, `chai`, `thumb`, `padlock`.
- **`phoneUI` screens** (our own design, never a real app's): scan, amount (PAY button, press ripple), pin (dots, padlock),
  wait, done ("Payment Successful"), got (amount received, speaker ripples), fail.
- **The flow strip** `flowStrip(steps, pos, t, a)`: the whole chain as chips across the top (y 268), filling as the
  message travels (`pos` 2.4 = step 3 reached, 40 % on to step 4). It is the channel's signature and recurs in every
  video, so the viewer always knows where in the system we are.
- **Watermark:** `"channel": "mirror"` draws the Mechanism gear mark and name (`shared/src/core/brand.js` `BRANDS`).
- **Text sizes** (phone-readable): labels 58-74 px, ledgers 50-54 px, strip 33 px; keep overlays between y 300 and 1200
  (strip above, captions at 1400 below).
- **Loop:** an inside-out Short made from 2026-12-03 whose last line has `"loop": true` ends on its picture without the
  fade to black; end on frame 0's framing.
