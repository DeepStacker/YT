# Viral 3D Shorts teardown: picture and sound, shot by shot (2026-11-29)

The owner's question: our animated Shorts get 7-270 views while new faceless channels get millions with "movie-like" 3D
Shorts. Earlier research (`competitor-channels.md`, "Nine breakout Shorts" and "Lazy Motion") read titles, lengths and
transcripts only. This document inspects the picture frame by frame and measures pace the same way on theirs and ours.

## 0. Method (so the numbers can be repeated)
- **Their Shorts:** watched in the owner's Chrome on the normal YouTube player; nothing downloaded. A script paused the
  player and stepped `currentTime` every 0.25 s, drew each frame into a 27x48 canvas and recorded the mean absolute RGB
  difference from the previous step ("picture change"). Contact sheets: every 1 s for the first 10 s, then every 3.5-6 s.
- **Ours:** the same 27x48, 0.25 s signature computed with ffmpeg on `renders/*.mp4` (plus ffmpeg's own scene detector,
  `select=gt(scene,0.3)`). The cut rule is the same for both: a step that is a local peak, at least 18 and at least 2.5 times
  the median of its 8 neighbours.
- **Limits:** the rule cannot tell a hard cut from a fast whip or zoom, and it undercounts cuts in videos that never stop
  moving (Keyhole), so the tables give vidIQ's AI count beside it where we have one. Flat-colour pictures score lower on
  "picture change" than textured ones. **Sound was not heard by us:** the sound rows come from vidIQ's AI watcher (3 Shorts, marked)
  or are marked "not checked".

## 1. The Shorts, one table each
Views on 29 Nov 2026. "ASL" = average shot length. "Motion" = median picture change per 0.25 s (higher = more movement).

**1. Lazy Motion, "Infinite Food Source"** ([QzJWuvg4PcE](https://youtube.com/shorts/QzJWuvg4PcE))
| | |
|---|---|
| Views / length | 7.39 M (5.24 M on 28 Nov) / 152 s; channel 17.3 K subs |
| ASL | 37 picture changes = 4.0 s; vidIQ: "0 hard cuts", one continuous canvas with fast zooms. Motion 11.6 |
| First frame | A farmer with a shovel beside a fresh pit, the ground cut open to show the soil in section, bright noon |
| Camera | One pond for the whole video. Push into the water cutaway for each new fish, pull back to the wide farm to name it |
| Characters | Chibi farmer (dot eyes, no mouth): walk, dig, throw feed. Fish with big eyes swim and eat. No lip sync |
| Style / render | Cel-shaded toon with black outlines, saturated green/blue, flat light, underwater light shafts; rain and sunset mark the crises; thermometer and oxygen gauges |
| Text | Small white one-word captions mid-frame; a big coloured title per new part ("the grass carp", "the duck house") |
| Sound (vidIQ) | Upbeat acoustic folk, 110-115 BPM, ducked under the voice; 8-12 effects per 10 s, all diegetic or cartoon (shovel, splash, chomp, quack, thunder, birds, buzzer); male US voice, about 155 wpm, "sounds like AI TTS" |
| Tool | Not disclosed (About: "I love animations", a Gmail). Outline toon look fits Blender or a web engine. **Low** |

**2. Keyhole, "Prairie Dogs Have a Word for 'Hawk'"** ([dmh31GY3a5U](https://youtube.com/shorts/dmh31GY3a5U))
| | |
|---|---|
| Views / length | 10.45 M / 98 s; channel created 4 Nov 2026, 14.1 K subs |
| ASL | vidIQ: 16 hard cuts = about 6 s. Our rule finds 0-5 because the picture never rests. 7 different framings in the first 10 s. Motion **21.1** (the highest) |
| First frame | A prairie dog diving into its burrow, the ground cut away to show the tunnel below |
| Camera | Always moving: follow-cam down the tunnel, grass-level tracking, crane up to the whole "town" |
| Characters | Textured rigged animals (prairie dog, coyote, hawk) with gait, dig and bite cycles; no facial animation |
| Style / render | Game-like: fur textures, card grass, plain gradient sky, one sun, no depth of field. Cross-section in almost every shot. Diagram overlays: 3 m scale bar, rain and airflow arrows, alarm rings |
| Text | One word at a time, white bold with outline, centre |
| Sound (vidIQ) | Ambient orchestral bed, ducked; 4-6 effects per 10 s, diegetic (digging, rain, wind, alarm bark, hawk swoop); male US voice about 140 wpm, "sounds like AI TTS" |
| Tool | About page empty. Looks like a game engine or Blender with a bought animal pack. **Low** |

**3. Earth in Shell, "How to Actually Survive a Tsunami"** ([6-qcl5Iwqyk](https://youtube.com/shorts/6-qcl5Iwqyk))
| | |
|---|---|
| Views / length | 3.25 M / 85 s; 17.7 K subs (India) |
| ASL | 1-2 cuts: about 30-40 s. One continuous move per scene. Motion 8.3 |
| First frame | A tsunami wall rising over a road, camera at road height |
| Camera | Slow push-ins on one object; drifts at water level |
| Characters | Almost none (a figure inside the capsule late on) |
| Style / render | Basic: chrome cylinder, block buildings, a displaced-plane wave, plain sky. One object evolves: aluminium tank, hatch, seal ring, ribs (x-ray see-through), ballast, radio beacon, orange hull |
| Text | Tiny white captions; a yellow label when a part is named ("Tsunami Capsule", "Radio Beacon") |
| Sound | Not checked |
| Tool | Not disclosed. Render looks like Blender Eevee or similar. **Low** |

**4. Learn With Lee, "How was sewing machine invented"** ([Ho9oFhbm9t4](https://youtube.com/shorts/Ho9oFhbm9t4))
| | |
|---|---|
| Views / length | 7.61 M / 66 s; 11.7 K subs. About page: the creator says he is 15 |
| ASL | 23-27 cuts: **2.3-2.7 s**; 5 in the first 10 s. Motion 12.0 |
| First frame | Extreme macro: a needle piercing woven fabric, orange thread, motion blur. Mid-action |
| Camera | Macro follow of the needle up and down; a final pull-back reveals the whole machine |
| Characters | None. One needle gains one part per line: eye at the tip, bobbin hook, spool, lever, feed, machine |
| Style / render | Clean product look: teal cutting-mat backdrop for the whole video, colour-coded threads (orange top, blue bobbin), motion blur, soft shadows |
| Text | White sentence chunks of 2-4 words, lower third |
| Sound | Not checked |
| Tool | Not disclosed. **Low** |

**5. Tuesdayat3, "Spain Train Crash: How Did Two Trains Collide?"** ([InHG7mMZ8BE](https://youtube.com/shorts/InHG7mMZ8BE))
| | |
|---|---|
| Views / length | 3.55 M / 156 s; 11 K subs |
| ASL | 42 cuts: **3.6 s**; in the hook about 1-1.5 s per shot. Motion 8.0, 15 % near-still steps |
| First frame | A red Iryo train at speed through olive groves, low angle |
| Camera | Train-chase grammar: nose camera, cab view, track level, aerial, a labelled map diorama |
| Characters | Blocky low-poly people (controller, drivers, passengers), little movement; the real radio recordings play with speaker captions |
| Style / render | Low-poly landscape (olive trees are balls), real liveries, "3D RECONSTRUCTION" tag, speed readout. The impact is never shown: cut to black and silence, then the aerial aftermath with ambulances |
| Text | Large white bold 1-3 words, centre |
| Sound (vidIQ) | Tension drone and pulse; a sub-drop into silence at the title; a riser into the impact, then silence; piano outro. 4-6 effects per 10 s; real Spanish radio; British male voice about 138 wpm, "sounds like AI TTS" |
| Tool | **three.js, high confidence.** Their site tuesdayat3.com loads `three@0.170.0`, GLTFLoader and `models/trainIryo.glb` (the train in this Short), and the channel invites viewers to "step inside the scenes we build" |

**6. Cutting Plane, "Nuclear flash? Don't stop to film it"** ([zGBXybjLAY8](https://youtube.com/shorts/zGBXybjLAY8))
| | |
|---|---|
| Views / length | 7.07 M / 87 s; 12.8 K subs |
| ASL | 4-10 cuts: 8-17 s; 34 % near-still steps (deliberate holds). Motion 6.9 |
| First frame | Close-up of a young man in a red puffer looking down at a city crossing; a white flash at 2 s |
| Camera | Ground level, follows the man (runs, drops prone, crawls to a basement); then the building cut open in section |
| Characters | One stylised hero with motion capture (run, dive, crawl, stand); the red jacket makes him readable in every shot |
| Style / render | Clean city kit, sun and shadows, dim basement lit by one lamp. **A running clock is the spine**: 0.3 s, 2.9 s, 10 min, 24 h |
| Text | Karaoke captions (the spoken word turns white) |
| Sound | Not checked |
| Tool | Not disclosed ("How things work, cut open."). **Low** |

**7. Shovel & Panic, "How a School Bus Becomes a Zombie-Proof Bunker"** ([ZXaBeFWvnog](https://youtube.com/shorts/ZXaBeFWvnog))
| | |
|---|---|
| Views / length | 8.03 M / 69 s; 8.8 K subs |
| ASL | 12-24 cuts: 2.8-5.3 s. Motion **18.5** |
| First frame | Zombies chasing a man to a yellow school bus, the ground cut away underneath |
| Camera | Constant motion: dolly through the bus, then the buried bus in section for the rest of the video |
| Characters | Textured people and zombies with walk and zombie cycles (Mixamo-like) |
| Style / render | Game-asset trees and grass, soil section, daylight then night; numbers as labels ("40 TONS") |
| Text | Uppercase white with one yellow keyword, lower third (the same look as ours) |
| Sound | Not checked |
| Tool | About: "every scene is made from scratch, and each Short takes many hours". Engine unknown. **Low** |

**8. How Things Work, "The Hyena Bit the Bark. That Was the Plan."** ([jarmkpqryV0](https://youtube.com/shorts/jarmkpqryV0))
| | |
|---|---|
| Views / length | 4.74 M / 83 s; 4.6 K subs. vidIQ lists it as AI-labelled; we did not see the label |
| ASL | 10-12 cuts: 6-7.5 s. Motion 15.4 |
| First frame | Over the shoulder of "you" walking a savanna path at dusk, the log and bark already in frame |
| Camera | Over-the-shoulder, low hero angles, wides |
| Characters | A stylised realistic young man and a hyena, motion capture |
| Style / render | Photoreal grass and sky, warm grade, a stopwatch readout (1.2 s) |
| Text | Uppercase white with outline, 2-4 words |
| Sound | Not checked |
| Tool | Geometry and character stay consistent shot to shot, so the picture is real-time 3D, not generated video; the AI label (if any) more likely covers voice or script. **Low** |

### Summary: theirs against ours (same measurement)
| Short | Length | ASL (our rule) | ASL (other) | Motion median | Near-still steps |
|---|---|---|---|---|---|
| Lazy Motion | 152 s | 4.0 s | vidIQ: no hard cuts | 11.6 | 0 % |
| Keyhole | 98 s | n/a (never rests) | vidIQ: about 6 s | 21.1 | 0 % |
| Earth in Shell | 85 s | 28-42 s | | 8.3 | 0 % |
| Learn With Lee | 66 s | 2.3-2.7 s | | 12.0 | 0 % |
| Tuesdayat3 | 156 s | 3.6 s | vidIQ: about 5 s | 8.0 | 15 % |
| Cutting Plane | 87 s | 8-17 s | | 6.9 | 34 % |
| Shovel & Panic | 69 s | 2.8-5.3 s | | 18.5 | 0 % |
| How Things Work | 83 s | 6-7.5 s | | 15.4 | 1 % |
| **Ours** yakhchal | 135 s | 3.5 s | ffmpeg: 5.6 s | 7.3 | 9 % |
| **Ours** cables-anchor | 109 s | 3.6 s | ffmpeg: 6.1 s | 4.7 | 12 % |
| **Ours** cables-tonga | 122 s | 3.9 s | ffmpeg: 5.8 s | 4.4 | 18 % |
| **Ours** sinking-car-hi | 150 s | 4.5 s | ffmpeg: 5.5 s | 6.5 | 12 % |
| **Ours** grid-down | 144 s | 4.0 s | ffmpeg: 4.5 s | 11.2 | 4 % |

**Our cutting rate is not the problem.** We cut every 3.5-4.5 s; the winners range from 2.3 s to 40 s. What differs is
what happens *inside* the shot. Our pictures move half as much (median 4.4-7.3 against 8-21), they rest more often (9-18 %
of quarter-seconds nearly still, against 0 % in six of the eight), and we change *sets*, not *framings*.

**Render realism is not the problem either.** Earth in Shell (chrome cylinder on a road) and Tuesdayat3 (ball trees, block
people) are simpler than our renders; a 15-year-old made the 7.6 M sewing-machine Short; and Tuesdayat3 uses three.js, the
same engine as ours. "Movie-like" in the owner's words means *readable, busy and alive*, not photoreal.

## 2. What they all do that we don't (ranked; picture and pace first)
1. **One world that stays and grows.** Every winner keeps one place or one object for the whole Short (the pond, the burrow,
   the capsule, the needle, the bus, the street) and adds one part per line, so the viewer watches something being built.
   `short-survive-grid-down` jumps between about 25 unrelated sets (server racks, a town, a gauge, a kitchen, a fridge, a
   water tower, a pump, a clock, a garage, a CO alarm, a power plant). Each jump resets the viewer's attention.
2. **The cutaway is the default view.** Six of eight show the world sliced open: soil under the pond, the tunnel, the buried
   bus, the basement, the see-through capsule, the fabric layers. We show outsides (a cone, a ship at sea, a car in black water).
3. **A protagonist acts in most shots.** A farmer, a prairie dog, a man in a red jacket, "you" with a slab of bark: someone the
   viewer follows, always doing something (digging, running, diving, carrying). Our people stand, or are absent.
4. **The picture never rests.** Characters move, water flows, parts slide in, the camera travels. Two to five times our
   picture change; no still quarter-seconds.
5. **Big, bright, readable subjects.** The subject fills 30-60 % of the frame, saturated, high-key. Ours are often small
   (the tanker in the first frame of `short-cables-anchor`) or murky (the first frame of `short-survive-sinking-car-hi` is
   nearly black; the anchor's seabed is flat green with no context).
6. **A clean frame.** One caption, at most one label and one readout that *is* the story (the clock, the speed). The yakhchal
   frame carries a watermark, a "3D RECONSTRUCTION" tag, eight progress chips, a label badge and a caption at once.
7. **The first frame is the threat and the subject together, mid-action:** the wave over the road, the coyote at the burrow,
   zombies at the bus, the needle in the cloth, a man and a flash.
8. **Diegetic sound.** Their effects are the sounds of what we see (shovel, splash, quack, rain, train rumble, real radio),
   4-12 per 10 s. Ours are about as dense (90 cues in 144 s in grid-down) but all synthetic UI sounds: riser, tick, tock,
   whoosh, thud, alarm.
9. **A real music bed with a mood, and silence as a tool.** Acoustic folk for the farm, orchestral ambient for nature, a
   tension drone with a sub-drop and dead silence at the impact for the crash. Ours is a synthesized pad.
10. **Voice: the smallest gap.** All three checked are clean AI-sounding male voices at 135-160 wpm (US or British).
    `am_michael` with the broadcast polish is in the same class.
11. **Story spine on screen:** a named part per link (Lazy Motion, Lee, Earth in Shell), or a running clock (Cutting Plane,
    the hyena), or minute-by-minute reconstruction (Tuesdayat3). Our story chains are right; the picture does not carry them.

## 3. Production spec (the new bar for Studio 3D Shorts)
**Seconds per shot**
- Hook (0-10 s): a new framing every 1-1.5 s (a cut or a fast move both count).
- Body: a new framing every 2.5-4 s; a new *set* at most every 25-30 s, ideally one world for the whole Short.
- Measured gate (the section-0 measurement on the render): picture-change median at least 10, near-still steps at most 3 %,
  except one deliberate hold of 1-2 s at the climax.

**First second**
- Frame 0 shows the protagonist (or the object) and the threat together, mid-action, the subject at least 30 % of the frame
  height, bright enough to read at thumbnail size. Only the caption and the watermark on screen.

**Camera**
- One continuous world. Push into the cutaway when a part appears; pull back to the wide to name it; follow-cam on the
  character between parts; end on a pull-back that reveals the whole finished thing (the machine, the town, the bunker).
- Speed varies: whip or fast push for the turn ("But..."), slow drift for the explanation, a hard stop or cut to black for the impact.

**Characters and animation**
- A protagonist in at least 60 % of shots, always acting (walk, dig, carry, run, fall, swim); never idle more than 2 s.
- Stylised is fine (chibi, toon, low-poly); eyes visible; one signature colour (the red jacket). No lip sync needed: none of the eight had any.
- Animals and machines move with their own cycles (gait, dig, spin, pump), never sliding.

**Render**
- High-key, saturated, strong silhouettes; a cutaway section with a textured cap (soil, concrete, water) for the inside view.
- Motion blur on fast objects; depth of field only for macro shots. Night only with one lit subject.
- One look per series, held for the whole Short (Lazy Motion's toon outline, Lee's teal mat): consistency beats realism.

**Captions and overlays**
- 1-4 words, centre or lower-middle, white bold with an outline; one yellow keyword or a karaoke highlight.
- A coloured title label when a new part is named; at most one readout, and only when it carries the story (clock, speed, depth).
- Drop the chip rows, badges and kicker labels from Shorts.

**Sound**
- A music bed with real instruments and a mood per series, ducked under the voice.
- 5-10 effects per 10 s, each tied to an action on screen (foley first, UI sounds only for labels); an ambience layer under
  every scene (wind, birds, rain, room tone, engine).
- Silence or a sub-drop at the single biggest moment; a riser into it.
- Voice: `am_michael` + broadcast, 145-160 wpm for Shorts.

**Story pattern**
- One world, one protagonist, 8-12 links of "problem → so you add X → that's the X → but...", one named part per link, a
  crisis in the middle, the payoff in the last 20 %, and the last line flowing back into the first. Or a clock spine for
  survival stories. (Unchanged from AGENTS.md; what changes is that the *picture* now carries each link.)

## 4. Reaching the bar on zero budget, locally (M4 Pro, 24 GB, Blender 5.3 installed)
| Option | Quality it can reach | Time per Short | Risks | Licence / rule conflicts |
|---|---|---|---|---|
| **A. Improve our three.js engine** | Keyhole / Shovel & Panic / Tuesdayat3 level, proven: Tuesdayat3 is three.js. Needs a persistent "world" kit with cutaway sections (clipping planes plus a capped section material), a toon-outline look option, continuous camera rails, motion blur, more rigged CC0 characters and animals | Render 1-2 min (4 browsers). Building one world and its actions: about 1-2 agent days at first, less once kits exist | Hand-built objects looking dated (the owner's TSMC complaint): use downloaded CC0 models | None. Quaternius packs (animals, people, zombies) are CC0; Mesh2Motion already CC0; Mixamo needs an Adobe account (owner's yes) |
| **B. Render in Blender (bpy scripts)** | Higher ceiling: real motion blur, volumetrics, geometry nodes for water and soil, Cycles if wanted | Eevee about 1-3 s per frame at 1080x1920: 1.5-4 h for 4,500 frames (estimate, not measured); Cycles many times slower | A second engine to maintain; the gates, timing, captions and parallel capture would all need porting; agents can't see a viewport, so iteration is slow | None for Blender (GPL; renders are ours) |
| **C. Local AI video (LTX-Video 2B, installed)** | Good for generic moving plates (sea, storm, sky, crowd blur); weak on specifics, no persistent world, no cutaway diagrams, characters drift between clips | About 75 s per 4 s clip plus a 70 s model load; blocks the machine while running | Uncanny or wrong details; cannot carry the build-a-world format | AGENTS.md: generic scenes only, at most 25 % of a Short, labelled, synthetic box ticked. Fine for backdrops, not the core |
| **D. Free sound libraries** | Closes gaps 8-9: real foley and music beds. Sources with licences that allow monetised YouTube: Sonniss GameAudioGDC bundles (royalty-free, commercial, no credit), Freesound filtered to CC0 (CC BY with a description credit), Kenney audio (CC0), YouTube Audio Library (in Studio, monetisable). Not BBC Sound Effects (RemArc is non-commercial). Pixabay music risks false Content ID claims | Setup once (a tagged local library, a `foley` cue type in `tools/mix.py`); then minutes per Short | Content ID claims on library music; picking sounds that match takes care | **AGENTS.md Core Principle 1 says audio is made by numpy in `tools/mix.py`.** Library audio needs the owner's decision, like the stock-footage exception of 2026-11-16. Freesound needs a free account (owner's yes) |

**Recommendation: A + D.** Stay on three.js and change what we build, not the renderer. The evidence says the gap is
direction (one world, a cutaway, an acting protagonist, constant motion, a clean frame, real sound), not pixels, and a
three.js channel already does 3.5 M. Blender is a big migration for a ceiling we don't need yet; LTX stays for generic plates.

**Plan for the first test Short at the new bar**
1. **Pick and plan one world.** Choose a topic from the radar's survive-it or invented lane, built around one place or one
   object (the "How X becomes a hidden bunker" format had five channels at 1.5-13.6 M in November, so it is proven but
   crowded; an invention built part by part like Lee's needle is the less crowded twin). Script 8-12 links, each line with
   the part it adds, the protagonist's action and the camera move. Build one cutaway set and one CC0 rigged protagonist.
2. **Sound and look.** Get the owner's decision on library audio (Sonniss + YouTube Audio Library first, both no account
   beyond Studio). Add foley and ambience cues to `tools/mix.py`, a music bed, and a silence at the climax. Strip Shorts down
   to the caption, one title label and the watermark.
3. **Measure before publishing.** Run the section-0 measurement on the render (27x48 frames every 0.25 s via ffmpeg) (target: motion median ≥ 10, near-still ≤ 3 %),
   view the contact sheet beside Lazy Motion's and Keyhole's, then publish at a US slot and compare viewed-vs-swiped and
   average percentage viewed after 48 h against our Shorts' median. If it works, turn the targets into an `engage.py` /
   `qa_render.py` gate.

## 5. What we could not verify
- **Sound** of five of the eight Shorts (vidIQ credits ran out after three watches), and none of it heard by us; the
  vidIQ descriptions are AI estimates. vidIQ and our rule disagree on Lazy Motion (0 hard cuts against 37 picture changes):
  most of its changes are fast zooms, not cuts.
- **Tools**, except Tuesdayat3 (three.js, high confidence). No creator names its software; the rest are guesses from the look.
- **The AI label** on the hyena Short (vidIQ says yes; the watch page did not show it to our script).
- **Blender render times** are estimates, not measured on this Mac.

## 6. Four more the owner shared (2026-11-29; frames read in Chrome, channel data from the YouTube API; vidIQ credits were 0)
| Short | Channel (age, videos, subs) | Length | Views | What makes it work |
|---|---|---|---|---|
| How a Dam Works (Y-yizeThMgU) | KVFN (May 2025, 30 videos, 609 K subs, 571 M views) | 112 s | 2.76 M in 3 days | **"Builds it wrong first"**: one cartoon builder in one side-view cutaway of a valley; his first dam washes away, a VHS "<<REW" rewind, then he fixes it part by part (base, spillway, turbine, fish ladder). Flat 2.5D diorama, bright, tiny single-word captions. The channel's whole formula, stated in its description. |
| How Does a Penguin Egg Survive -40° (dRWLCW-hDwA) | Jufox 3D (created 6 Nov 2026, 14 videos, 13.8 K subs, 29.7 M views; Blender) | 52 s | 15.4 M | One protagonist animal, very bright high-key whites and blues, mostly close-ups, an x-ray inside the body, simple icons (fish, clock), the huddle from above with a heat glow, the chick hatching as payoff. |
| The Cucumber That Aims Before It Fires (fdZILVzYusc) | FrameFoundry (2023, 72 videos, 10.6 K subs) | 54 s | 9.9 M | Realistic macro nature render with depth of field, an x-ray of the fruit, seed trajectories and two small readouts (70 km/h, 43°). One plant, one surprising mechanism. |
| India Is 40 Years Late to Rare Earths (-hzypPgM_gs) | Villal Tales (2023, 54 videos, 53 K subs; Indian point of view) | 122 s | 2.5 M, 3 % engagement | **Countries as talking characters** (India and China as faces on a NASA satellite map) arguing a current news story; fact cards and simple 2D cutaway inserts; a satire disclaimer and full sources. The picture barely moves; the dialogue, the rivalry and the Indian stake carry it. |

Lessons added to §2-§3:
1. **A character who fails first.** KVFN's "built wrong, rewind, built right" gives every step a reason and the viewer a joke; it is our "but... so you add X" chain made visible. Use it for build/inside-the-machine Shorts (in our own look, on topics KVFN has not done).
2. **Short can win too.** Two of the four are 52-54 s single-mechanism nature Shorts (one animal or plant, one surprising trick). Our 90-150 s rule fits build stories; a one-mechanism Short should stop at about 55 s.
3. **Bright and close.** Penguin and cucumber are high-key, close-up, with an x-ray of the inside; our daytime igloo frames are pale and wide.
4. **For India: rivalry and stakes beat motion.** The rare-earths Short is the clearest model for @PeeltheStackHindi: countries in conversation over a current India story, sourced, labelled as dramatised. Cheap to make in our engine (map + faces + cards).

## 7. Seven more the owner shared (2026-12-02 to 12-05; two read by vidIQ, the rest frame by frame in Chrome; vidIQ credits ran out)
| Short | Channel | Length | Views | What makes it work |
|---|---|---|---|---|
| Malampuzha: 2,000 Feet Upar Phansa (vh4lG9qOzmQ) | Moment Zero (~2 K subs) | 75 s | 3.7 M in 1 day, 5.5 % engagement | **A true Indian rescue story in realistic Blender 3D, Hinglish narration.** Frame 0: top-down drone shot of a man wedged in a rock crack with "2,000 FEET" and a location pill. Date card, selfie close-up, helicopter "what-if" (labelled), "DO RAATEIN, NA KHANA, NA PAANI", army climb at night, water first, "45 GHANTE BAAD" on the summit; ends on the **real Army photo** ("ASLI TASVEER", credited). Description: full sources, the disputed number explained, AI-voice disclosure. |
| 3d Animation Fact Video (1jSNvneQ1Hs) | Mintup (~2.9 K subs) | 68 s | 2.6 M in 4 days | **"You" survival hypothetical** (buried alive in a coffin): a side-view cutaway of the soil, the coffin, yellow arrows for the earth's weight, a lighter flame for air; one bold word-caption at a time. Simple, mid-realistic 3D. |
| Brakes: block of wood to regen (TJMJEscAjQw) | Until It's Made | 179 s | 1.7 M, 168x outlier | **Problem → fix chain**, 9 links (wood tears rubber → band slips in mud → drum → cables stretch → hydraulics → booster → dual circuit → fade → discs → ABS → ESC → regen). Clean CAD-style 3D, a cut every 3-5 s, callout pins, check/cross status cards, meters and graphs, bridge questions ("Why fluid?", "What if a pipe bursts?"). No verbal CTA; it loops back to the wheel. |
| Pipeline jalebi (5xsv-1KhYV8) | Bhuriya History | 170 s | 579 K in 1 day | **Hindi rivalry story around one physics fact** (thermal expansion loops): cocky boss vs young engineer, month cards, mocking newspaper, the straight pipe bursts at dawn, "Day 30, 0 leaks". 2D stick figures in a 3D desert, a cut every 2-3.5 s, comic sound effects. Dramatised; the "race" is invented around a true principle. |
| Testing the viral ice hammer (jG9fD02hjcw) | John Malecki (real maker) | 66 s | 29 M | A real-world test of another creator's animated claim: viewers stay to see whether it works. (Real footage of a person; not our format, but "does the viral claim hold up?" is a strong hook we can do as a physics check.) |
| Journey of a Date (gXy93aTg0ys) | Subhan Allah ASMR | 59 s | 349 M | AI realistic time-lapse seed → palm, religious recitation, no words on screen: mass reach from a wordless transformation loop. **Not our lane** (AI-only picture, devotional audio); noted only as the ceiling of "satisfying transformation". |
| Ancient Humans दिन भर क्या करते थे? (P4h8eoL65uA) | BitiDuniya | 8:54 | 2.2 M | Hindi long video on a simple curiosity question title (Devanagari + one English noun). Shows Hindi long-form can work when the title is a question everyone has wondered. |

Lessons (what changes for us):
1. **Tiny channels break out in a day.** Moment Zero (~2 K) and Mintup (~2.9 K) each passed 2.5 M: subscriber count does not gate Shorts reach; the first 3 s and the subject do.
2. **The Hindi channel's best bet is true Indian survival and rescue stories in directed 3D**, Hinglish narration, location/date pills, "what-if" labelled, the real photo at the end with credit, sources and the disputed number in the description. This is exactly our survive series and story-Shorts rule (one directed 3D world); it raises the bar on realism of people (faces, uniforms, ropes) and on top-down "where is he" establishing shots.
3. **"You" hypotheticals** (buried alive, stuck in X) work at 60-70 s with a plain cutaway and arrows: cheap in our engine; keep each to one mechanism.
4. **Build/inside Shorts: show the failure, then the fix**, link after link, with bridge questions, callout pins and check/cross cards (brakes, and KVFN in §6). Longer (up to 3 min) is fine when every link is a new problem.
5. **Rivalry drama around one true physics fact** (pipeline) works in Hindi; if we use it, the story must be labelled dramatised and the physics must be right.

## 8. Four more the owner shared (2026-12-06; two read by vidIQ, two from title, description and channel data; vidIQ credits then at 1)
| Short | Channel (created, videos, subs) | Length | Views | What makes it work |
|---|---|---|---|---|
| वह ठिकाना जिसे कोई सैनिक नहीं ढूँढ पाएगा (XCs9FP9d2GU) | उस्ताद (23 videos, 69.6 K subs, 150 M views) | 80 s | 17.3 M in 7 days | **A Hindi "you" survival build, step by step.** You dive into a river to hide from soldiers, then improve the hideout one fix at a time: a dry room whose only door is underwater, hollow reeds for air through willow roots, wet sacks to block light, a river-stone roof against poking sticks, and finally a room under the fort itself. Each step answers the next danger. Not watched frame by frame. |
| A Wasp Built A Nest Inside A Plane (WkC9r2Msw1o) | Zack D. Films (2021, 4,326 videos, 29.9 M subs) | 39 s | 32 M | **A tiny cause leading to a huge effect, one link per shot:** a wasp's nest in a pitot tube, so the sensor reads "TOO FAST", so the autopilot raises the nose and cuts power, so the plane stalls and crashes into the sea (Birgenair 301, 1996, not named). Cutaway of the sensor in the first 2 s, red warning glow, two-word labels, and an investigation coda that loops back to the wasp. |
| The Man Who Flew a Lawn Chair Into Jet Traffic (UCkQBkfZ-r0) | The Why Side (created 26 Sep 2026, 95 videos, 86 K subs, 169 M views) | 47 s | 186 K in 6 days | **A true odd story told in 6 scenes,** hook first: the pilot's radio call ("he just passed a man in a lawn chair"), then the backstory. The stakes are stated as a rule ("pop a balloon, sink a little; pop too many, drop like a rock"), then that plan goes wrong (the gun falls), and it ends on his real quote. Short-phrase captions, sources and a staging note in the description (as ours do). |
| A wheelbarrow is a car. A bad one. (6Tdn27AaGb4) | DSquare Lab (created 14 Oct 2026, 24 videos, 10.8 K subs) | 69 s | 7.0 M, 281x outlier | **Build from the dumbest version up:** wheelbarrow, balance bike, bicycle, motorbike, three wheels, brake pads, steering wheel, windshield, car. Each step fixes the last one's flaw, with one surprising true fact (Bertha Benz's leather brake pads, 1888) and a question at the end. Not watched frame by frame. |

Lessons (what changes for us):
1. **"Fix one problem at a time" is now proven four times** (KVFN dam, the brakes Short, wheelbarrow to car, the river hideout). It should be the default skeleton for inside/invented/survive Shorts: start with the simplest or worst version, add one fix per scene, and state the danger or flaw before each fix.
2. **The Hindi channel's clearest model so far is उस्ताद:** a Hindi "you" survival build, 80 s, 17 M views in a week on a 23-video channel. We can do the same with our own subjects, where each step is a real physical principle (insulation, airflow, light, load), sourced and on brand ("कैसे बचें").
3. **Short beats long when the chain is tight:** 39 s, 47 s and 69 s. Each line should be one link, with no setup lines. Our Hindi Shorts (73-78 s) are fine; EN Shorts over 90 s need a reason.
4. **A tiny cause with a huge effect** (wasp, plane) is a hook we haven't used. It fits "How things really work" when the mechanism (the pitot tube) is the subject, not the deaths.
5. **New channels break out quickly on these formats:** DSquare Lab (7 weeks old) and The Why Side (10 weeks old) passed 7 M and 169 M views. Subscriber count isn't the barrier; the format and the first 2 seconds are.

**Zack D. Films, last 50 uploads (2026-12-06, YouTube API):** 50 Shorts in 11 days (about 4.5 a day), **median 34.5 s, median 5.0 M views**, lowest 0.77 M. Top: a stray bullet that changed direction (31 s, 31 M), sneaking Thanksgiving into a cinema (64 s, 17.6 M), **why revolving doors have side doors (40 s, 11.7 M)**, trapped in a car with no brakes (75 s, 10.5 M), **how chainsaw protective pants work (25 s, 8.6 M)**, **why ducks sleep with one eye open (29 s, 8.6 M)**, how handshakes transfer bacteria (26 s, 7.8 M). Many are plain "How/Why X" everyday-object Shorts, which is our brand, but at a third of our length. Titles are one plain sentence plus one emoji. Lesson: for a single everyday mechanism, 25-40 s is enough. Our 45 s minimum (AGENTS.md) would need changing to test it.

**Owner-shared signals, 2026-12-11 (public page counts; vidIQ credits used up):**
- Zack D. Films, "How A Man In The Middle Attack Works" (BoHBOOExqds): 59 s, **2.48 M views in under a day**. An everyday threat to the viewer (public Wi-Fi), shown as one chain of links, in a plain "How X Works" title. For us this is a cyber-safety angle for the Hindi survival series and Mechanism: free Wi-Fi or a fake UPI QR code, opening on the moment the money leaves. Use our own script and shots.
- Hutchwise 3d, "Building the perfect hamster home from scratch" (DEE1Anpb5n8): **152 s, 1.28 M views in 3 days**. A satisfying step-by-step 3D build holds viewers for 2.5 minutes. The topic (pets) is off-brand for us. The format, "built from scratch, step by step", is our EN promise and supports longer EN Shorts when each step changes the picture.
- **FACT RADAR (@FACTRADAR-1888), "बिना सीमेंट के खुले पत्थरों पर ५००० टन की Train धँसती क्यों नहीं?" (bpaqVtLUjlQ): 150 s, 5.13 M views in 5 days.** The channel has 927K subscribers from only 122 videos, all Hindi engineering Shorts with a paradox question title: a huge number, a thing that should fail but doesn't, 😱, and spoken "यार" Hindi. Its last 12 run from 0.34 to 39 M: a bridge pillar built in a rushing river (39 M), a train tunnel under a river (14 M), ship hulls that don't corrode (10 M), a 20-ton anchor holding a 200,000-ton ship (9.2 M), touching a 400 kV tower (4.9 M). **This is the clearest proof yet for our Hindi lane:** "how it really works" in Hindi pays at 2.5 minutes, in our existing `inside` and `invented` series. Same format, our own subjects (India-first builds they haven't done), script and 3D.
- **Diseapperd Tony, "The Hidden Process Behind Making Pure Gold Bars" (eu6GWao72Mw): 81 s, 5.15 M views in 12 days.** It's an outlier on a small channel (85 videos, mostly 20-250K) that makes 3D "how it's made" process Shorts. The same format on chocolate, ramen or sushi stays under 250K; gold multiplied it about 20 times. **What made it travel was the object** (valuable, everyone wants it), not the format. For India, gold is the strongest such object; a Hindi "सोने की ईंट कैसे बनती है? 99.99% शुद्ध" fits `invented`/`inside`.
- Zack D. Films, "The Bathroom Mode 😏 (Patent Pending)" (l85TVfe-wo0): 77 s, 41.6 M views in 2 months. The title alone tells us it's a joke "invention" for an embarrassing everyday moment. It's comedy, not a real mechanism, so it's off-brand for us. The lesson: an awkward moment everyone has had travels furthest. (Contents not checked: vidIQ has no credits left and the description is empty.)
- **Meanwhilefact, "Daaru Nahi Peeta, Phir Bhi Fatty Liver?" (lKkkz6FYcko): 89 s, 3.08 M views in about a day, on a 16-video channel.** It has other hits too: "Kaan Khajura Dil Rok Sakta Hai?" (1.5 M), "Salad Khaane Se Dimaag Mein Keeda?" (1.3 M), "Raat Ke Chawal Jaan Le Sakte Hain?" (1.1 M). The format is a Roman-Hinglish question title, short, about a hidden risk in the viewer's own home, body or plate, built on a real Indian study (AIIMS/SGPGI 2022, 38.6 %). It confirms our packaging rule (Hinglish titles) and our "stake for the viewer" rule from a brand-new channel. Medical advice is off-brand and a policy risk for us. **The mechanism of a home danger fits `survive`**: what really happens inside, sourced, ending on the one safe action. Examples: why reheated rice can poison (Bacillus cereus spores), why a mosquito coil in a closed room harms, why a swallowed button battery burns through in 2 hours.
- Chai Pe Hisaab, "Raja Ko Roz Zeher Deta Tha Uska Guru 😱 | Chanakya Ki Chaal" (DBYUt4WBHvc): 55 s, 6.7 M views in a week on a channel with 5.2K subscribers and 40 videos. Its other Shorts get 0.1-124K, so this is one outlier, not a format that repeats. Hindi history told as a story, with a mystery title ("roz zeher"). It's off-brand for all three channels. It's evidence for the Hindi untold-history test the owner asked for on 2026-12-07 (a new channel, after the owner judges one test video), not for a change now.
- **Mister Magic, "How a Normal Car Becomes the Presidents Car" (F9q21_pj3cM): 73 s, 25.9 M views in 4 weeks** (86K subscribers). It's a series: "How a Normal Basement Becomes the President's Bunker" 19 M, "a Paper Door Becomes a Ninja House" 4.7 M, the helicopter 0.27 M. **The format is a transformation: an ordinary thing, upgraded step by step into a famous protected one.** That is our EN "inside the famous object" promise, built step by step, and the strongest EN signal in this batch. We use our own subjects, not their president series. Ideas: how normal glass becomes bulletproof glass; how a normal van becomes an armoured cash truck; how a normal room becomes a bank vault; how a normal plane survives a lightning strike.
- INFOTONIC, "Percent Ka Sign Asal Mein Kya Kehta Hai? 🤯 Math Trick" (jVt39gw0kvI): 106 s, 270K views in 4 days on a 3-video channel (2.4K subscribers). The hook is a hidden meaning inside a symbol everyone has seen ("%" means "cross out two zeros"), followed by a payoff the viewer can use at once (mental percentages). The owner found it "very interesting". **For us: a cheap Hindi `invented` strand of "the secret in an everyday design".** Each one shows why the thing is shaped that way and ends on something the viewer can try. Ideas: the tiny hole in a plane window, the hole in a pen cap, why QWERTY, the shape of the ₹ sign, the arrow on the fuel gauge. Short (60-90 s), mostly 2D/close-up 3D, so quick to build between the heavy 3D Shorts.
- OSC Films, "He Mailed Himself😳" (jjXAAo4g7dI): 54 s, 780K views in 9 days (201K subscribers, 317 videos; the channel usually gets 20-310K). A true incident about one person, a 3-word title plus an emoji, and the story told as it happens. That's above its usual; the subject is a person's stunt, not a mechanism, so for us it's a packaging lesson only: a 3-4 word past-tense title can work for EN story Shorts.
- **Mustafa Najm, "The Man Who Grew Ice in the Desert 🧊" (Xdq0VD5Ow2A): 67 s, 1.21 M views in 6 days.** The ancient Persian yakhchal (domed ice house, shade wall, night-sky cooling), told as a story ("everyone laughed"), with the invented characters disclosed in the description. **This is our film-grammar §0 exactly: a story you watch, where the mechanism is the payoff.** For `invented` (EN and Hindi): old technology that still beats intuition, with a labelled reconstruction. Our own India subjects: Delhi's iron pillar that hasn't rusted in 1,600 years; stepwells (baoli) as natural coolers; how Hawa Mahal keeps cool without AC; how Chola builders put an 80-ton capstone on Brihadeeswarar.
- Zack D. Films, "If Earth Had Just One Man Left 😳" (LvDEU1G8L-M, Sept 2025): **43 s, 47.8 M views.** One huge "what if" premise, then a fast chain of consequences, one per shot, with no setup. It confirms our `what-if` series rule (Shorts cut from each long video, each telling one link). Keep those Shorts at 40-60 s, open on the premise as a picture, and make each link a visible change.
- Mind Trail, "kya app isko ekele unlock kar pate ?🤔" (Sgew1FHtHoM): 128 s, 21.7K views in 2 days on a 53-video Hinglish channel (usually 1-45K). The viewer is challenged directly ("could you do it alone?"), which pulls comments. That's a weak signal by reach. It supports our "upload.pin" question rule and suggests a challenge-style line 2 or end ask ("Aap hote to kya karte?"), not a format change.

## 9. Winners teardown 2026-12-19 (scenes, sound, voice, hooks, titles, thumbnails)
Owner, 19 Dec: "take the interesting part where user can keep engaging... study their scenes, sound, emotion, way of speaking, hooks,
thumbnail, title." Eight more Shorts measured with `study.py` (labels in `~/.faceless-shorts/study/`), on top of the two FACT RADAR
ones in `film-grammar.md` §4 (`factradar-heli`, `factradar-tank`, not re-measured). A ninth (Kam Ki Bat Studio, real-footage craft
videos, not our lane) failed to download and was skipped. Cut counts are hard cuts only: 3D Eye has none but changes the picture
every 2-4 s by camera swing. Ours = `birdstrike-hi`, `jet-hi`, `wing-hi`, `reverser-hi`, `matka-hi`, `short-why-birds-jet-engine`.

### Measurements
| Label (views, subs, age) | Len | Words/s | Pitch spread | Pauses >0.3 s | Cuts (mean shot) | Loudness / bed under voice | Likes % / comments |
|---|---|---|---|---|---|---|---|
| **hi** FACT RADAR sand city `fr-sand` (4.27 M, 1.06 M, 5 d) | 147 s | 3.58 | 5.8 st | 0 | 41 (3.5 s) | -12.1 LUFS / no separate bed | 2.2 % / 220 |
| **hi** 3D Eye percent trick `eye-percent` (2.95 M, 254 K) | 97 s | 2.95 | 5.1 st | 3 | 0, one 3D stage, camera swings | -15.6 / 9.9 dB | 4.4 % / 441 |
| **hi** SCI XRAY fighter-jet fuel `scixray-wing` (213 K, 21 K) | 155 s | 3.46 | 5.2 st | 2 | 41 (3.7 s) | **-6.1 (crushed)** / none | 2.8 % / 14 |
| **hi** Nirmaan duck-egg palace `nirmaan-palace` (26 K, 9.4 K) | 72 s | 3.26 | **6.4 st** | 3 | 5 (12 s, many in-scene moves) | -14.2 / ~0 | n/a / 7 |
| **hi** explore with Ali Mumbai sewage `ali-mumbai` (**1.2 K**, 23.6 K) | 131 s | 2.90 | 4.4 st | 1 (a 37 s hole in the transcript) | 62 (2.1 s) | -14.7 / ~0 | 2.6 % / ~0 |
| **en** OddFrame pipe sand `oddframe-sand` (7.6 M, 224 K, 2 d) | 47 s | 3.33 | **8.4 st** | 21 (all under 0.62 s) | 16 (2.8 s) | -18.0 / **16.6 dB** | 1.1 % / 343 |
| **en** The Why Side popcorn `whyside-popcorn` (27 K, 91 K) | 31 s | 3.39 | 8.5 st | 9 | 2 (continuous camera) | -16.0 / 12.8 dB | 2.3 % / 11 |
| **en** DSquare Lab concrete jet `dsquare-concrete` (805 K, 12.7 K) | 37 s | 3.15 | 7.9 st | 7 | 3 (whip-pan blur between beats) | -11.4 / 5.7 dB | 0.9 % / 33 |
| **Ours, hi (5 videos)** | 57-163 s | 2.66-2.81 | 1.6-2.0 st | 8-30 | 3-6 (8-38 s) | -14.0 / 3-11 dB | none yet |
| **Ours, en** `short-why-birds-jet-engine` | 58 s | 3.35 | 4.1 st | 4 | 4 (11.5 s) | -13.9 / 6.8 dB | none yet |

### How each one is told (beat by beat, only what we can reuse)
- **fr-sand (the template, again).** 0 s "सोचो यार" + the viewer's own act (you throw a bucket of sand into the surf) -> "it vanishes in
  a second" -> 9-13 s the impossible claim (a whole city and airport built from plain sand, no cement) -> 15 s "science says it washes
  away" -> 21-30 s two wrong guesses voiced by "most people" (trucks of cement; desert sand), each killed in one line ("real truth is
  different") -> 45 s the villain named (40-ft storm waves) -> 58-76 s fix 1, a rock wall, shown as a person-scale job -> 80-90 s fix 2, dredger
  spray -> **92 s (62 %) "but the most dangerous twist is hidden here"**: soft sand liquefies in a quake, a 20-storey tower sinks -> 112-137 s
  fix 3 (vibro compaction) explained by a **kitchen picture, sugar shaken down in a box** -> 141 s close; last words "to know such
  engineering, subscribe". One long chain of problem -> fix -> new problem; no pause at all (0.99 speech share), a question every ~20 s.
- **scixray-wing** copies the same script frame (a 21 K-subscriber channel, 213 K views): "सोचकर देखो ब्रो" + 2,000 km/h hook ->
  "films show a fireball; real war doesn't" (10 %) -> belief, then "truth is the opposite" (13-19 %) -> the secret named in a 3-word
  line ("not petrol", 23 %) -> a **match dropped in the fuel goes out** (everyday test, 27 %) -> hot bullet in the empty gap would blow the wing (37 %)
  -> machine 1: nitrogen, with a candle-under-a-glass picture (45-54 %) -> machine 2: foam (58 %) -> **"now the most dangerous question"** (66 %):
  a leak would empty the tank in 2 minutes and drop a Rs 500 crore jet -> machine 3: self-sealing rubber, tyre-puncture picture (77-90 %) -> subscribe at 99 %.
  Its weakness vs FACT RADAR: -6.1 LUFS crushed audio, 14 comments, 2.8 % likes: the copy gets reach, not love.
- **eye-percent.** 3D Eye does a *trick*, not a mechanism: "तुम्हें कब पता चला कि percentage का मतलब दो शून्य हटाना होता है?" in the first 3 s
  (a question about the viewer's own school years), then 4 examples, each easier-looking and slightly harder than the last (400x5, 80x30, 40x5, 250x3...),
  the exact trap case ("what if the second zero isn't there?") at 63 %, "learn this smart method, follow" at 97 %. Likes 4.4 %, the best rate of all nine.
  The picture is the maths itself: big 3D digits on a stage, a zero lifts off and falls when it is cancelled, the answer lands in yellow. No people, no stock.
- **nirmaan-palace** (72 s, 26 K on a 9 K channel, 2.8x subs, the closest to our own stylised 3D). Hook is an absurd recipe ("mix one duck egg into sticky
  rice and build a king's palace, funny, right?"), then "it has stood 250 years, and cement did not even exist" (8 s) -> "how can breakfast food hold
  walls?" (10 s) -> a real Commons photo with credit (14 s) -> "but cooked rice goes soft in the rain" (23 s, the first doubt) -> a lab test shown as
  split-screen big grains vs rice paste (29-45 s) -> **an unsolved mystery as the ending**: IIT Kanpur radar found no tunnels, "the real answer is still not
  known" (49-62 s) -> kicker 66 s "next time rice sticks to your fingers, remember this palace", and the last frame **loops to the first** (egg on brick).
- **ali-mumbai (the control).** Same photoreal AI-clip look as FACT RADAR, 62 cuts, a 23.6 K-subscriber channel: **1.2 K views**. The script is a
  report: no "you", no wrong belief, no villain, no number, no question that is answered; it tells a process ("water goes to pumps, then screens, then
  treatment"), the middle has a 37 s hole, the close is "trust stays with regular testing". Conclusion: **picture quality does not carry a Short; the belief-flip and the stake do.**
- **oddframe-sand (en, 47 s, 7.6 M, 34x subs).** Hook is the failure in 4 s: "Bend an empty steel pipe and it caves in like a drinking straw" (a real straw
  shown on the word). Then one procedure in steps with exact numbers ("10 cm pipe, 4 hours, one Navy manual") and a **spoken aside** ("Pace yourself.", 21 s);
  a surprise sub-fact at 52-63 % (dry-looking sand hides water, shown at grain scale, a hole in the plug or it blows out); mechanism in 4 short parallel
  lines ("outside stretches, inside squeezes") at 70-77 %; payoff and result in the last 6 s. Almost every line is 4-8 words and ends on its noun.
- **dsquare-concrete (en, 37 s, 805 K, 63x subs).** "What if" question in the first line, then a chain of **"so... but... now you could... but..."**: each fix creates the
  next failure, and the final image is a dry-humour punchline ("everyone still buckled in for takeoff"). 3D worker mannequin as a constant avatar, giant on-object
  number labels (1.6 -> 2.4 -> 2.8 kg counting up), whip-pan motion blur between beats, 3-word captions.
- **whyside-popcorn (en, 31 s, only 27 K on a 91 K channel, the weakest of the eight).** Characters with faces (a kernel with a crack, "his shell", "he never pops"),
  emotion in the close-ups, ending twist "he's the one who breaks your tooth". Good craft, low reach: the title/first frame names no viewer stake ("The Popcorn Kernel
  That Never Pops") and it has no wrong belief to overturn. Character cuteness is not the driver.

### Sound and voice (patterns)
- **Hindi winners speak 3.2-3.6 words/s, nearly pause-free, with 5-6.4 semitones of pitch spread**; the English ones 3.2-3.4 w/s with **8-8.5 st** (+ many sub-0.6 s breaths). We: 2.7 w/s and 1.6-2.0 st
  (Hindi), 4.1 st (English). The voice is the largest measurable gap; it is the clone's flat delivery plus comma-chopped lines (see `film-grammar.md` §4).
- **Emotion is placed, not constant:** a drop to a flat "सच बिल्कुल उल्टा है" on the twist, a rise on the number, a question lift on "जानते हो?"; the opening
  word is sharp ("सोचो यार", "सोचकर देखो ब्रो", "Bend an empty steel pipe") at 0.0 s with 9-12 words in the first 3 s (ours 7).
- **Music is felt, not heard:** English small-channel winners put the bed **13-17 dB under the voice** (OddFrame 16.6, Why Side 12.8); 3D Eye 9.9; DSquare 5.7 with louder
  overall level (-11.4 LUFS). FACT RADAR and SCI XRAY show no separable bed and no silent gaps: the voice is the track, loud (-12 / -6 LUFS). Ours: bed 3-5 dB under on 150 s
  Shorts (too present on the long ones) and 10-11 dB on the 57 s ones (right), at -14 LUFS.
- **Sound effects (not measured by `study.py`; heard on the sheet timing only, so treat as a hypothesis to A/B):** accents land on picture changes. No winner uses silence as a rest except one
  7 s gap in the FACT RADAR tank video and OddFrame's 0.3-0.6 s breath after a fact ("Pace yourself." / "Now bend.").

### Scenes and captions (patterns)
- **Something new every 2.5-4 s in 130-155 s Hindi (41 cuts), every 2-3 s in 31-47 s English.** Our Hindi Shorts change picture every 8-38 s (3-6 hard cuts per 150 s). The continuous-camera winners (3D Eye, Why Side) still
  change the *state* of the object every 2-4 s (a zero drops, an expression changes).
- **A human in the frame is the stake carrier:** the man with the bucket (fr-sand), the worker with a helmet watching the waves, the mannequin worker (DSquare), the pipe-fitter (OddFrame). Always one recurring figure, always doing the thing the line says.
- **The everyday analogy has its own shot:** sugar in a box, a candle under a glass, a tyre puncture, a drinking straw, books squeezed in a row, rice on your fingers. Each takes 3-5 s and sits right after the first technical term.
- **Captions:** English winners burn in 2-4 words at a time, white with a black outline, lower third, key noun last; Nirmaan (Hindi) one Devanagari word at a time in yellow; FACT RADAR and SCI XRAY use **no burned captions** at all (the picture carries it). Number pills ("250+ साल", "1950 . 8.6") in a yellow rounded box.
- **Photoreal beats stylised in Hindi, for reach:** FACT RADAR/SCI XRAY/Ali use AI photoreal clips; the stylised 3D of Nirmaan and the 3D stage of 3D Eye also work. A plain model is not the issue; flat script is (ali-mumbai).

### Titles and thumbnails (hqdefault read for all nine; Shorts show the title mostly, and a chosen frame in the shelf)
- **Hindi hits are a question in Devanagari with Latin tech nouns + 😱 + #shorts:** "X के बीच बिना Y के सिर्फ़ Z से पूरा शहर कैसे बनाते हैं?😱", "...में पायलट सीट... पंखे से कटता क्यों नहीं?😱". Length ~55-70 characters, always a **"how is the impossible thing possible" or "why doesn't the bad thing happen"** claim. 3D Eye: plain "Simple Percentage Trick / 3D Animation" and a 3D % in the thumbnail.
- **Thumbnails (FACT RADAR, SCI XRAY):** the real picture of the impossible scene, **a 2-line bold Hindi headline** in white/yellow with a red underline on the hook word ("ब्लास्ट क्यों नहीं?"), **1-3 red arrows** onto the mechanism, a cutaway of the object. 5-8 words, i.e. more text than our "0-3 words" rule.
- **English (OddFrame, DSquare):** plain topic title with the verb "Why/How" ("Why Pipe Fitters Fill Pipes With Sand"), and a thumbnail from the **middle of the video** at its most curious frame (sand grains, "sand can hide water" caption in frame) or 2 words ("CONCRETE JUMBO JET?") over the strange object.
- Engagement is not what predicts reach: OddFrame 1.1 % likes with 7.6 M, 3D Eye 4.4 % with 2.9 M; comments are 0.005-0.02 % everywhere, so a comment ask is for the pinned question only.

### Apply to our Shorts (numbered; H = Hindi, E = English, B = both; "now" = what we do today)
1. **B. Open on the viewer, not the object:** word 1 at 0.0 s, 9-12 words in the first 3 s, a "सोचो यार / think about it / imagine" plus something *you* do (throw sand, bend a pipe, board a jet). Now: first word at 0.3-0.6 s, 7 words.
2. **B. Claim of the impossible by 10-13 s, "science says it should fail" by 15-20 s.** State the contradiction twice (viewer terms, then the physics). Now: mechanism first.
3. **B. Two wrong guesses ("ज्यादातर लोग सोचते हैं...") killed in one line each by 35 s.** Never explain before the belief is stated. Now: absent.
4. **B. Name the villain (waves, steam, stretch) by 45 s and make each fix create the next problem (so/but).** Fix 1 by 60 %, twist ("but the most dangerous part") at 62-68 %, last fix and payoff 77-92 %. Now: one problem, one fix.
5. **B. One kitchen-or-school analogy per mechanism with its own 3-5 s shot** (sugar in a box, candle under a glass, straw). Now: analogy only in the voice.
6. **H. Speak 3.2-3.5 w/s, at most 1-5 pauses over 0.3 s per Short, pitch spread >= 5 st**; write long spoken sentences that end on the key noun, a lift on questions, a drop on the twist. **E: >= 3.3 w/s, spread >= 7 st with 0.3-0.6 s breaths after facts.** Now 2.7 w/s, 1.6-2.0 st, up to 30 pauses (Hindi). Gate: add `words_per_s`, `pitch_spread_st` floors to `engage.py` from `study.py` output.
7. **B. A visible change every 2.5-4 s (Hindi long Shorts), 2-3 s (English 30-47 s):** new shot, camera swing or object state. Hard cuts not required; 0 s-gap holds over 5 s need a reason. Now: 8-38 s per shot.
8. **B. One recurring human figure** (worker, pilot, you) in at least 30 % of shots, reacting to the line (worried at the wave, pulling the cable).
9. **B. Music bed 12-16 dB under the voice, -14 to -12 LUFS overall; try SFX on camera changes and numbers (A/B, not yet measured).** Now 3-5 dB under on 150 s Shorts: raise the duck there. Never crush to -6 LUFS (SCI XRAY: loud, 14 comments).
10. **B. On-screen words: key numbers in yellow pills ("250+ साल", "40 ft"); English captions 2-4 words, bottom third, key noun last; no full-sentence captions.** Hindi: either one word at a time (Nirmaan) or none; do not stack both.
11. **H. Hindi titles:** "<impossible thing> कैसे / क्यों नहीं <bad thing>?😱" with the English noun in Latin, <= 65 characters. **E: "Why/How <odd detail> ..."**; keep the hook word in the first 40 characters.
12. **H. Thumbnail:** 5-8 words in 2 lines (the question, hook word red-underlined), 1-3 red arrows, a cutaway of the object; **E: the most curious mid-video frame or 2 words over the strange object.** Run `thumbs.py check` as now; raise the Hindi text limit from 3 words to 8 for a Hindi Short only if the first A/B says so (test one pair, not all).
13. **H. Ending: a loop or an unanswered true question** ("IIT Kanpur found no tunnels; nobody knows") or a "next time you..." personal line, then the one-line subscribe/next-Short promise. English: a darkly funny last image (DSquare) or a "that's the one who breaks your tooth" stake twist. Now: end card question only.
14. **B. Test the control:** make one Hindi Short as a pure process report and one as the full template on a topic of equal demand; ali-mumbai (1.2 K) vs fr-sand (4.3 M) says the template, not the footage, wins. Keep the fact-check rule (AGENTS.md principle 2): every number still sourced.
Not copied: scripts, shots and frames stay with their makers; this is structure, timing and numbers only. Thumbnails fetched for reading were deleted.
