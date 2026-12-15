# Studio 3D: full-screen 3D stories (breakout Shorts, 9:16; long videos, 16:9)

The channel's main style since 2026-11-24 (AGENTS.md: "mostly 3D"). Product-render quality: physically based
materials, studio or photographed-sky light, ambient occlusion, a light lens blur, filmic tone and little grain, all
from the shared renderer `shared/src/core/film3d.js`. This sheet is the rules; the details, options and kit APIs live
in SKILL.md "Studio 3D" (the single source), so read both before planning.
Model gallery: `models-gallery.jpg`. Worked Shorts (2026-11-25): `videos/short-invented-microwave` (How It Was
Invented), `videos/short-survive-sinking-car` (Survive It), `videos/short-inside-elevator` (Inside the Machine);
scripted long video: `videos/tsmc` (deleted from the repo once uploaded; `SKILL/references/` keeps the worked examples).

## 1. The look (rules)
- **The picture fills the frame.** Shorts: no host, no title bar, no framed window; the channel watermark only.
  Captions are one or two words at a time, around y 1430.
- **One event, lit like a film.** Light each shot around the one thing that happens in it: a low-key set with a
  bright subject reads at thumbnail size; a pale, evenly lit wall does not (the elevator's first cut, 2026-11-25).
- **The first frame is mid-action**, the most dramatic true moment of the story (rope snapping, water at the
  window), never a set-up shot or a text card (`engage.py` checks line 0).
- **The camera always travels.** Every line carries `"act"` and `"cam"` (SKILL.md "Action and camera plan");
  never `static` twice in a row, never one move three lines running.
- **Every picture shows its line**: the object, person, place or number the line names, built for this video.
  Reuse a kit object only when the line names that same object; add new objects to a kit, not to the video,
  when a later video will need them.
- **Real people and records stay real.** A named person, company or historic event is shown with its Commons photo
  (the `photoCard` pattern in the worked Shorts, credited on screen); a 3D re-staging carries the `RECONSTRUCTION`
  tag. No AI faces, no invented objects, no fake reactions.
- **People act.** Rocketbox people with the 63 CC0 acting clips (`core/motion.js`: walk, flinch, fall, swim,
  tread, crawl, reach...), blended and placed per line; never a T-pose or a person gliding. Hindi and Mechanism videos
  cast the viewer from the `desi-m` / `desi-f` kinds (South Asian-looking faces, 2026-12-07), so they see someone like them.
- Materials that read: wet or glossy surfaces need low roughness (water at 0.25-0.4; matte water reads as fog).

- **Story Shorts at the 2026-11-29 bar** (workspace `docs/research/viral-shorts-teardown.md` §3, SKILL.md "One-world
  Shorts"): one world for the whole Short, shown in cutaway (`core/world.js`); one protagonist in a signature colour
  (`core/outfit.js`) always acting; rails that push in on each new part, pull back to name it and whip on each "but";
  motion blur on fast moves; a clean frame (caption, at most one part label, at most one readout, the watermark);
  diegetic foley, an ambience bed and a silence at the climax (`tools/mix.py`). Measure the render (motion median
  at least 10, near-still at most 3 %) before calling it done. Reference: `videos/short-survive-igloo`.
- **"Built wrong first"** (2026-11-30, after KVFN's dam Short; `docs/research/viral-shorts-teardown.md` §6): the builder's
  first attempt fails physically in the first seconds (with a silence at the break), the frame peels back
  (`world.js` `peel()`) while the world runs backwards, then each part goes in as "so you add X → that's the X → but…",
  each "but" shown as a small failure first. Keep the camera a diorama distance from the cut (about 6-9 m, looking
  square at the section): too close, the flat cap colours fill the frame and nothing reads. Reference:
  `videos/short-built-wrong-tunnel`.

## 2. Format
- Short: 1080x1920, 30 fps, 40-55 s (gate 60 s, 90 s with `long_ok`; `docs/decisions.md` 2026-12-12), 12-18 lines. Long: 1920x1080, 12-15 min, `"speed": 0.93`,
  `"gap": 0.45`, a realistic presenter (`presenter3d.js`).
- Voice `am_michael` with `"voice_fx": "broadcast"`, `"speed": 1.0`, `"gap": 0.24` (Shorts). Music `"cinematic"`.
- Story shape (AGENTS.md growth plan): the problem, the tries, the twist, the result. A "but / so" turn at least
  every 22 s, the main answer only in the last 20 %, the last line `"loop": true` and worded to flow back into line 0.

## 3. Kits (engine, `example/src/core/`)
| File | For | Holds |
|---|---|---|
| `invent.js` | How It Was Invented | lab and workshop objects of the microwave Short |
| `sink.js` | Survive It | water, splash, ripples, bubbles, a car cabin with a belted driver, window-breaker tools, glass test panes |
| `lift.js` | Inside the Machine | shaft, car, ropes that bend and snap, governor, safeties, buffers |
| `snow.js` | Survive It, cold | igloo built in a spiral of real-size blocks, snowpack slab, sky with aurora, ground blizzard, puffs, air arrows and volumes, seal-oil lamp, knife, hide |
| `world.js` | one-world Shorts | `cutaway()` (sliced and capped geometry, `cut.hole()` carves bores and shafts), `rail()` cameras with hard cuts and motion-blur measure, `toScreen()`, `peel()` our rewind |
| `outfit.js` | a protagonist | `outfit()` recolours a person's clothes by body region, `hood()` a parka hood with fur ruff, `helmet()` a hard hat |
| `tunnel.js` | Inside the Machine, built wrong first | river valley in section (strata, river, grass, stones), bores and shafts, crack, flood, jets, lining rings and gaskets, shield, cutter wheel, bulkhead, screw, belt, road deck, vent towers, sump pump, pipe, shovel |
| `bunker-*.js` | Inside, Cheyenne Mountain | the mountain cut open with the NORAD complex inside (chambers, cross tunnels, reservoirs, main tunnel and side branch), buildings on springs, blast doors, digging, utilities, the globe, the operations rooms; one-line `src/shots.js` via `bunker-shots.js` (SKILL.md, Bunker kit) |
| `car.js` | Survive It, cars | a sedan whose trunk cuts open (closed solids round a hollow trunk), the lid on gooseneck hinges, the rotary latch (claw, catch, striker loop, pull cable), the glow-in-the-dark release handle (OEM T-handle or add-on kit) on its cord |
| `ui2d.js` | 2D overlays | cards, chips, Subscribe, `pill()`, `partLabel()` (one part name pinned to its 3D part), `photoCard()` |
| `people.js`, `motion.js` | everything | people, poses, acting clips, `act()`, `reachTo()` |
| `scenes3d.js`, `scripted3d.js` | scripted videos | `"scene3d"` scene types from script.json |

## 4. Checks before rendering
- `node SKILL/tools/capture.mjs probe` prints PROBE OK (shots are pure functions of time; hide with
  `.visible = false`, never opacity 0), so the render uses 4 browsers.
- Hand-written shots add `libsFor([...])` to `window.__modelsUsed` so `deliver.py` credits the models used.
- The contact sheet and key full-size frames are inspected line by line for relevance, then `qa_render.py`
  must print RENDER OK after the render (`build.py` runs it).
