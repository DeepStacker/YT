# Film grammar for Peel the Stack flagship videos (2026-12-01)

Owner's goal: every flagship video looks and sounds like a professional film: clear camera angles, a 3D picture that
explains, a strong hook, music and sound like a movie. This guide turns film, documentary and 3D-explainer practice
(Jared Owen, Animagraffs, Branch Education, Real Engineering, Kurzgesagt, Practical Engineering) into rules a
code-writing producer can follow and check on still frames. It sits on top of SKILL.md ("Action and camera plan",
"Studio 3D", "One-world Shorts"), `styles/studio-3d/STYLE.md` and `docs/research/viral-shorts-teardown.md` §3; where
those set a number, theirs wins. Required reading for every flagship producer; section 6 is the gate you run before
calling a video done.

Source note: craft claims below come from standard film-school grammar and published channel or sound-design
practice; URLs are given as pointers and were not all re-fetched on 2026-12-01. Rules marked (ours) come from our own
measurements, not from outside sources.

## 0. Shorts: a story you watch, not a lesson you read (2026-12-07; read this first for every Short)
The owner, after our first Hindi-first Shorts: "whatever you are creating is a correct direction, but the way you are creating
is not very engaging." Watched frame by frame against the Shorts that win (उस्ताद hideout 19.5 M, Zack D. Films wasp 32 M,
DSquare Lab wheelbarrow 7.2 M, FACT RADAR tower 3.7 M; evidence in `docs/research/competitor-channels.md`). The gap is not the
topic and not the realism. It is that ours are presented, theirs happen.

| | The winners | Ours on 7 Dec (gas leak, brake fail) |
|---|---|---|
| What the viewer watches | one living world that changes: the shelter grows inside one sliced riverbank, day turns to night to candlelight; one man on one dirt track while his wheelbarrow becomes a car | separate inserts: x-ray, dials, a disc on a blue vignette, a switch box, a photo card, then back |
| On-screen UI | almost none: no labels, arrows, pills or crosses (FACT RADAR has no captions at all) | labels on every beat ("Gear 4", "Brake Fluid", "Hazard + Horn", red X, "BRAKE FAIL!", padlocks) |
| The character | always doing something with a consequence: dives, digs, tips over, gets rained on, the plane stalls and crashes | stands, reaches, poses; the right action is shown, the wrong one mostly told |
| Story engine | a ticking threat that reacts: each fix is answered by a new danger (dogs, light seen, probing sticks...) | a list of rules ("पहला नियम..."), each beat a separate instruction |
| Camera and cut | camera never still; a new shot every 1-2 s (Zack) or one continuous moving camera (उस्ताद); whip-pan blur transitions; macro close-ups of the exact thing | slow keyframed moves, a new shot about every 4-5 s, wide or medium |
| Light and mood | time of day, storm, candle, golden hour carry the emotion | flat bright light everywhere (we brightened to pass the motion check) |
| Captions | small, 1-2 words, on the action, the key word coloured | huge bold yellow/white block over the lower third |
| Voice | one storyteller speaking in whole thoughts, about 2.8-3.3 words/s | 17 of 19 lines with their own pause, so each line is its own pass (2.5 words/s): the "disconnected" sound again |

**Direction for every Short from now:**
1. **One world, one protagonist, one situation, in time.** Build one set (the kitchen, the ghat road, the riverbank) and keep
   the viewer in it; it changes as the story moves (light, weather, damage, what has been built). Inserts are close-ups *inside*
   that world (the valve, the pedal, the disc in the wheel), never a diagram on a coloured background.
2. **Show the wrong move happening, then the right one.** The hand presses the switch and the room flashes (then rewind:
   "रुकिए"); the yanked handbrake spins the car into the barrier (then rewind). The consequence on screen is the stake.
3. **An antagonist that escalates.** The gas spreads toward the stove pilot; the descent steepens and a hairpin and a bus come
   up; each fix buys seconds and the next danger arrives. Write the beats as "threat, fix, new threat", never "rule 1, rule 2".
4. **Mechanism in the world, not on a slide.** The x-ray or cutaway happens on the real object in place (the road and car stay
   around it), one beat at a time, and the camera returns to the action at once.
5. **Almost no UI.** At most one short label per scene, only when the picture cannot say it; no pills, crosses or padlocks by
   default. Captions small, 1-2 words, placed near the action, key word coloured.
6. **Kinetic camera.** Always moving (push, orbit, chase, handheld shake on danger); a new angle every 1.5-3 s; whip-blur or
   match cuts; at least one macro on the exact part per beat; the hero object big in the foreground of frame 0.
7. **Mood by light.** Pick the light the story needs (night kitchen lit by a phone screen, golden-hour ghat, storm), and get
   motion and contrast from the camera and action instead of flattening the light.
8. **The voice tells a story.** Whole thoughts per pass: a "gap" only where a thought really ends (3-5 per Short, not per line);
   lines written as a storyteller talking to one person, 2.8-3.2 words/s; the payoff line slower.
9. **Line 2 shows the threat happening** (2026-12-10, `docs/decisions.md`): a consequence on screen, never a "but"/"so why"
   bridge or an explanation; viewers left at 6-9 s on three Shorts running. The first explanation starts at about 10 s or later.
10. **Promise the next Short.** The end lines name the next Short in the series and its day, beside the subscribe ask; that
   Short is then published as promised.
11. **The loop or the call.** End on the image of frame 1 or on the answer to the title; the end card stays (owner's rule
   2026-12-03) until the owner decides on loops.

## 1. Shot grammar for explainers

**Progression.** Orient, then locate, then inspect: establishing (the whole world, once) → wide (the machine in its
place) → medium (one assembly) → close-up (one part doing one thing) → pull back to wide to show how the part fits.
Return to the wide after every 3-4 close-ups so the viewer never loses where they are. A pull-back to the whole
finished thing is the standard ending.

| Shot size | Subject height in frame | Use it for | Typical length (Short / long) |
|---|---|---|---|
| Establishing / extreme wide | under 15 % | the world, scale, the threat arriving | 2-3 s / 4-8 s |
| Wide | 15-40 % | where the part sits; the whole mechanism | 2-3 s / 4-6 s |
| Medium | 40-70 % | one assembly, the protagonist acting | 2-4 s / 4-8 s |
| Close-up | 70 %+ | one part, one cause, one reading | 1-2 s / 3-5 s |
| Insert / macro | fills frame | a number, a latch, a weld, a tooth | 1-1.5 s / 2-4 s |

**Cut vs move.** (Rules of thumb from editing practice; see Walter Murch, *In the Blink of an Eye*.)
- Cut when the subject, place or scale changes (new part, new set, "but..."). A cut says "different thing".
- Move when it is the same thing seen more closely or from another side. A move says "same thing, look closer".
- Never cut between two framings that differ by under about 30 degrees of angle or under about 25 % of size (a jump cut
  that looks like a glitch). Change both a lot, or move continuously instead.
- Hook: a new framing every 1-1.5 s for the first 10 s (a cut or a fast move); body 2.5-4 s per framing
  (teardown §3). Long form: 4-8 s per framing; hold a locked wide up to 10 s only while something visibly runs.

**Motivated moves.** Every move needs a reason the viewer can say in one word. Map to our `"cam"` vocabulary:

| Move (`cam`) | Motivation | Not for |
|---|---|---|
| `push` | reveal a detail; "look at this part" | filler; pushing on nothing |
| `pull` | scale, consequence, "the whole thing"; the ending | hiding a mistake |
| `orbit` | show 3D form; the part has a hidden side | a flat object (a card, a screen) |
| `track` | follow a moving part (piston, water, a car, the protagonist) | static machines |
| `crane` | hierarchy: up through floors, depth of a shaft, "above/below" | decoration |
| `tilt` / `pan` | follow a length (a cable, a dam face); reveal along an axis | reframing a static subject |
| `handheld` | tension, disaster, the "but" | explanation shots (it blurs reading) |
| `static` | a number, a result, a reveal hold | twice in a row (gate) |

Speed varies with meaning: whip or fast push on "but...", slow drift while explaining, a hard stop or cut on impact.
Ease in and out (smoothstep) on every move; a linear move reads as a drone, not a camera operator. Keep a move to one
axis per shot (push or orbit, not both unless one is under 20 % of the other).

**180-degree rule and screen direction.** Draw an imaginary line along the direction of travel or the line between two
subjects; keep every camera on one side of it. Water, current, cars and the protagonist keep moving the same way across
the frame (left to right = forward) in every shot of a sequence. Crossing the line is allowed only through a
visible camera move across it, or a neutral head-on shot, or a cut to a new world. Source: StudioBinder, "What is the
180 degree rule": https://www.studiobinder.com/blog/what-is-the-180-degree-rule-in-film/ . In a one-world Short fix the
flow direction once in the storyboard (e.g. river flows left to right) and never change it.

**Composition.**
- Rule of thirds: put the subject or the part named by the line on a third line or power point, not centre, except
  deliberate symmetry (a shaft, a tunnel, a dam face looked at square).
- Lead room: a moving or looking subject has more empty frame in front of it than behind. A car travelling right sits in
  the left third.
- Vertical 9:16: the safe subject zone is y 15-70 % of height; captions sit at about y 1430 (74 %), watermark at the
  corner; keep the subject out of the caption band.
- Depth: every wide has foreground (a pipe, a railing, a blurred edge), midground (the subject) and background
  (valley, sky, wall). Layers give parallax when the camera moves and make a three.js scene read as space, not a diagram.
  Foreground pieces cover at most 15 % of the frame and never the labelled part.

**Lens by FOV (three.js `camera(fov)`; vertical FOV; our default is 30).**

| FOV | Look | Flatters | Avoid |
|---|---|---|---|
| 14-22 | telephoto: compressed, flat, calm, stacked layers | product and part close-ups, long machines, dam faces, hero reveals | tight indoor sets (camera ends up outside the room) |
| 28-36 | normal: honest proportions | default for medium and wide explainers | |
| 45-65 | wide: strong parallax, speed, scale | pushes through a shaft or tunnel, disaster, a person next to something huge | faces or objects close to camera (stretched edges); the product-render feel |
Rule: do not vary FOV more than 2x inside one sequence except as a deliberate dolly-zoom for a shock. A wide FOV with a
short camera distance is the usual cause of "ugly" 3D: prefer telephoto and a longer distance for beauty shots.
Reference: Jared Owen and Animagraffs rely on long-lens, high-key, orbiting product views for their machine shots;
see their channels https://www.youtube.com/@JaredOwen and https://www.youtube.com/@animagraffs .

**Match cuts and continuity.** Join two shots by a shared shape, colour or motion at the cut (a spinning rotor to a
spinning wheel; the same diagonal direction; a bright part to a bright part). Keep the subject at the same screen
position across a cut when the subject is the same (an "eyeline match" for parts). Carry one colour, one motion
direction and one light direction across a scene boundary. Murch's "rule of six" ranks emotion first, story second,
rhythm third, eye-trace fourth, 2D plane fifth, 3D space sixth: when a cut is wrong, fix the story and the eye-trace
before the geometry.

## 2. Explaining mechanisms clearly in 3D

Practice from Animagraffs, Jared Owen, Branch Education and Real Engineering (their videos are the best free course:
https://www.youtube.com/@BranchEducation , https://www.youtube.com/@RealEngineering ,
https://www.youtube.com/@PracticalEngineeringChannel ). Rules:

1. **One idea per shot.** If the line has two ideas ("the valve opens and the pressure drops") split it into two
   shots or two beats of one move. The viewer must be able to say what the shot shows in one sentence.
2. **Reveal in the order of the explanation.** Show the casing first, then peel (`world.js peel()`, ghosted shell,
   `cutaway()`), then the part. Never show the finished inside before the line names it.
3. **Cutaway and ghost.** Use `cutaway()` with a textured cap for sections (soil, concrete, water). For hidden parts,
   ghost the shell at 15-25 % opacity with a visible edge line, never at 50 % (muddy double image). Fade the shell
   in 0.3-0.5 s, timed to the word. Hide with `.visible = false` (probe rule), fade with a second material parameter.
4. **Exploded view** when a part list is the point: parts slide apart along one axis (the assembly axis), in order,
   0.15-0.25 s apart, ending with a short hold (0.6 s) so the layout can be read; reverse to reassemble.
5. **Colour language, fixed per video** (write it in the storyboard header and never break it):

| Meaning | Colour | Notes |
|---|---|---|
| hot / danger / failure | warm red-orange | glowing, never pink |
| cold / water / safe flow | cyan to blue | |
| pressure / force | yellow arrows, length = size | `pressureArrows` in `sink.js` |
| electricity / signal | white-yellow, moving dashes | |
| the protagonist / the hero part | one signature colour used nowhere else | |
| everything else | desaturated neutrals | so colour always means something |

6. **Flows move.** Use animated arrows, particles or dashes with speed proportional to the quantity; a flow with
   no motion is a diagram, not an explanation. Direction matches the screen-direction rule.
7. **Labels.** One part name per shot, at most one readout (teardown §3). Placement: beside the part on the side with
   the most empty frame, 40-80 px gap, a thin leader line (2-3 px) ending on the part with a dot; never over another
   part; never in the caption band. Timing: the label appears on the spoken word (`Wd('word', line)`) or within 0.2 s
   after it, stays 1.5-2.5 s, disappears before the next cut. Text is at least 5 % of frame height in Shorts (readable
   on a phone). Use `partLabel()` in `ui2d.js`.
8. **Scale references.** The first time a size matters, show a person, a car or a hand next to it (a standing figure for
   height, a car for width), and keep it in the frame for the pull-back. Numbers on screen (60 m) get a visual
   comparison, not just text.
9. **Slow reveals earn attention.** Reveal a big thing in two moves: a close detail, then a pull-back that discloses
   the scale (Practical Engineering and Real Engineering both do this for dams and plants).
10. **Show the cause before the effect** (cause-before-effect check in AGENTS.md): the valve moves, then the pressure
    arrows change, then the part reacts. Minimum 0.3 s between cause and effect so the eye can link them.
11. **Built-wrong-first** (our series): the failure is shown small and physical, then the fix is added part by part.

## 3. Lighting and look

- **Three-point logic.** Key: one dominant directional light (soft shadow), 35-60 degrees off the camera axis and above.
  Fill: low, wide, about 1/3 to 1/2 of key, so shadows keep detail. Rim/back light: behind and above the subject, cool or
  warm against the background, to separate silhouette from background (the strongest cheap upgrade for readability).
  Source: StudioBinder, three-point lighting https://www.studiobinder.com/blog/three-point-lighting/ .
- **High-key explainer look** (Animagraffs, Branch, Jared Owen): bright, clean, saturated mid-tones, background a
  simple gradient or soft environment. Darks are for mood scenes only, and then with one lit subject (teardown §3).
  Rule (ours): no large area of the frame, other than a deliberate vignette, below about 15 % luminance; the brightest
  object in the frame is the one the line is about.
- **Avoid muddy darks.** Raise ambient/hemisphere fill and AO strength before raising the key; check the 168x94 downsample:
  if two neighbouring parts merge, change their value (lightness) first, hue second.
- **Materials.** Few, readable, distinct: metal (roughness 0.25-0.4 with an environment), concrete (0.8-0.9), glass or
  water (low roughness, transparent, with an edge). Neighbouring parts differ in value by about 20 % or more. Wet
  surfaces: low roughness (STYLE.md).
- **Depth of field only for macro and reveals**, a light blur, never on explanation shots where the viewer reads a
  label. Motion blur on fast objects only.
- **Consistent grade.** One look per series: same exposure, same tone map, same background family, same colour
  language across all shots of the video; a scene that looks different is read as a different video. Change the grade
  only for a story reason (the disaster shot is warmer and a stop darker, one time).

## 4. Story and pacing

Documentary structure, adapted (sources: Robert McKee's *Story*, Kurzgesagt/Branch scripting interviews, the
`docs/engagement-research.md` rules already in AGENTS.md):

| Beat | Short (90-150 s) | Long (12-15 min) | Picture job |
|---|---|---|---|
| Hook | 0-4 s, mid-action | 0-30 s | the most dramatic true moment, subject 30 %+ of frame |
| Inciting question | by 10 s | by 60 s, answered in last 30 % | the viewer can state what they are waiting for |
| Context (little) | by 15 s | by 90 s | the establishing shot, once |
| Rising stakes | each link bigger than the last | each chapter | scale grows, risk grows, the protagonist loses something |
| Rehook | "but/so" every 22 s | every 90 s | a whip move, a failure, a new question |
| Payoff | last 20 % | last 30 % | the longest, cleanest shot of the video; the question answered by the picture |
| Ending | last line flows to line 0 | chapter + next-video question | pull-back to the whole; no outro |

- **Show, don't tell.** If the line says "it cracked", the crack is in the frame at that word. If the picture already
  shows it, shorten the line. Never describe over a picture that is doing something else.
- **Visual payoff timing.** The reveal lands on the stressed word, not a second before or after: hold the previous
  shot until the word, cut or finish the move on it. A 0.2 s early reveal spoils it; 0.5 s late looks broken.
- **Rising stakes by scale.** Order consequences small to large; each new stake gets a bigger or closer shot than the last.
- **Breathing.** After the biggest moment a 1-2 s hold (silence plus a held wide) is the only deliberate rest in a Short.
- **Ending.** End on a pull-back that shows the whole finished thing, or a cut that continues into line 0 for the loop.

### Suspense spine for long explainers (owner, 2026-12-18: "don't you think that user will get bored?")
A long explainer is a thriller with the explanation inside it, not a lesson with a story at the end:
1. **Cold open in the real story's worst moment** (0-60 s): the bang, the alarm, the people at risk, then a freeze and two
   questions: the mechanism ("how does this survive every day?") and the mystery ("so why did it fail that day?").
2. **Clues, not chapters.** Every explanation chapter plants a part of the mystery ("remember this disc"), so learning how
   the machine works is how the viewer solves the case.
3. **Cut back to the story every 2-3 minutes**, each time with the clock running and the stakes higher (alerts, fuel,
   minutes left), and leave it on a cliffhanger.
4. **Every chapter ends on an open question or a "but"**, never on a summary.
5. **The reveal is held to the last 20 %**: the cause, shown slowly, then the outcome (the landing), then the answer to the
   mechanism question in one line.
6. **The next video is teased as a new mystery** with its day, never as a topic list.
7. Dramatised, never fabricated: only sourced facts; reconstructions labelled.

### Hindi Shorts: a thriller told to a friend (owner, 2026-12-19: "the way you speak in Hindi, the sentence formation... the pace, that don't suits... make it interesting, highly suspense")
Measured with `study.py` against FACT RADAR's hits (4.6 M and 1.25 M views, 149 s): they speak 3.2-3.4 words a second with
1-5 pauses over 0.3 s in 2.5 minutes and a lively voice (pitch spread 5.7-6.1 semitones); our Hindi Shorts spoke 2.66 words
a second with 30 such pauses and a flat voice (2.0 semitones), because every line was chopped by commas and translated
from English word order. The Hindi narration is written in Hindi, never translated, and follows this spine:
1. **Line 1 is one vivid "अगर... तो..." danger sentence** or the paradox itself, spoken in one breath ("अगर पायलट सीट समेत
   ऊपर उछले, तो सिर के ऊपर घूमता पंखा उसे एक सेकंड में टुकड़े-टुकड़े कर देगा।"). Then the turn: "पर... फिर भी... कैसे?"
2. **Stack a second mystery** before explaining anything: "ऊपर से...", "इतना ही नहीं...".
3. **Bust the common belief**: "बहुत से लोग सोचते हैं कि... पर यक़ीन मानिए..."
4. **Name the villain** (the force or limit that should win): "यहाँ असली विलन है..."
5. **The engineers' move**: "इस मुसीबत से निपटने के लिए इंजीनियरों ने..."
6. **Every mechanism gets an everyday comparison, asked first**: "ये कैसे काम करता है, जानते हैं? जैसे... ठीक वैसे ही..."
7. **A shock fact in the middle**: "आप सुनकर चौंक जाएँगे..."
8. **A late twist before the payoff**: "पर असली ट्विस्ट तो अब है..." / "पर यहीं छुपा है सबसे ख़तरनाक मोड़..."
9. **The climax is one chain of "जैसे ही... पलक झपकते ही... होते ही..."** with no full stops, so the voice runs.
10. **The end ask names the feeling**: "ऐसी रोमांचक इंजीनियरिंग देखनी हो, तो..." then the next Short by name and day.

Sentence rules: Hindi word order (verb at the end), whole thoughts of 8-20 words, a comma only where a friend would take a
breath (engage.py fails Hindi scripts made from 2026-12-19 that average fewer than 7 words per comma-or-stop phrase; FACT RADAR averages 8.5-9.4), each
connective device used once per Short, and no stock phrase reused across a week ("आप ही सोचिए" had been in every Short).

## 5. Sound and music

Principles (sound design guides: Walter Murch, "Dense Clarity - Clear Density"
https://transom.org/2005/walter-murch/ ; Ben Burtt's practice of building sounds from real recordings; Epidemic Sound and
Soundly blog guides to layering). Murch: no more than about 2-3 sound "streams" at once, otherwise nothing is heard.

**Music arc**
- Bed from the first second at low level (the hook has sound, never dead air); a light build as stakes rise; a riser into
  the turn; **drop the music out one beat before the reveal** (silence or sub-drop on the biggest moment); then a
  resolving, fuller bar under the payoff; tail under the last line. One music mood per video, changes only on the
  drop and the resolve.
- Music never plays a melody over narration; a pad and pulse under, melody only in gaps between lines.
- Narrator is the lead: peaks around -6 dBFS before mastering, music about -24 dB under it while the voice speaks, rising
  to about -14 dB in gaps. (Today mix.py uses a fixed -24 dB bed with up to -55 % duck: see below.)

**Effects**
- Diegetic only, on real actions: a sound for every visible physical event (a snap, a splash, a latch), tied to
  the frame the event shows; sound arrives 0 to 2 frames before the visual peak (never after).
- 5-10 effects per 10 s in a Short, 2-5 per 10 s in a long video; an ambience layer under every scene (wind, water,
  room tone, engine) that crossfades at scene cuts.
- UI-style sounds (whoosh, pop) only on labels and moves, soft; the whoosh length matches the camera move length.
- Silence is emphasis: use `"silence"` cues at the climax (0.4-1.0 s) and before a reveal; do not use it more than
  twice in a video or it stops meaning anything.
- Avoid fatigue: no constant sub-bass drone longer than 8 s, no identical effect more than 3 times in 20 s (vary pitch or
  sample), no high-frequency content above about 8 kHz in loops, vary density.

**Loudness targets (measure, don't guess)**
- Integrated -14 LUFS, true peak at or below -1 dBTP (mix.py normalises this). Short-term loudness at the climax may
  rise to about -10 LUFS, in quiet passages about -20; loudness range (LRA) 4-10 LU for stories.
- Voice intelligibility: music plus effects energy in 1-4 kHz at least 6 dB below the voice during speech.
- Guidance: YouTube's loudness behaviour https://support.google.com/youtube/answer/7050546 ; EBU R128
  https://tech.ebu.ch/docs/r/r128.pdf .

**What `tools/mix.py` supports today**: procedural effects (100+ named cues with `gain`, `dur`, `lp`, `pan`), ambience
beds, a `"silence"` cue, procedural music beds (`cinematic`, `frost`, `workshop`, `bed`), your own track
(`"music": "audio/x.mp3"`), a fixed bed level (-24 dB with voice, -20 without), a one-pole voice-envelope duck
(up to -55 %), two-pass loudnorm to -14 LUFS / -1 dBTP.

**What to add (ranked, in this order)**
1. **Music arc markers**: script.json `"music_arc": [{"t":..,"level":..},...]` or per-line `"music": "drop"|"build"|"resolve"`,
   so the bed can drop out before the reveal and swell at the payoff (today the level is flat except the duck).
2. **Real duck curve**: sidechain-style duck of about -12 dB with 80 ms attack, 400 ms release (today about -7 dB,
   slower), plus a gentle EQ cut of the music at 1-4 kHz under speech.
3. **Stem files**: write `data/stems/{voice,music,sfx,ambience}.wav` and report each stem's LUFS and peak, so the balance is
   measurable per stem.
4. **Ambience crossfades** at scene cuts and a room-tone floor, so cuts never reveal dead air.
5. **Sync check**: a report that lists every cue's offset from the frame of its visual event (target 0 to -2 frames).
6. **Library tracks** (AGENTS.md: YouTube Audio Library, Sonniss GDC) where synthesis sounds fake: layer, don't replace.

## 6. Frame-by-frame review checklist (run before every "done")

Run on the contact sheet (`node SKILL/tools/capture.mjs sheet`, a frame every 0.5 s), on the key full-size frames
(`frames`), and on the phone-size downsample (168x94 for 16:9, about 216x384 for 9:16). Mark each check pass / fix. Fix, re-render
the affected lines, re-check. A flagship video ships only with every item passed or deliberately waived in writing.

**Picture (contact sheet, every 0.5 s frame)**
1. Frame 0 is the hook: mid-action, the subject at least 30 % of frame height, the threat visible, nothing but caption
   and watermark.
2. At phone size, the subject of each shot is identifiable in under half a second (silhouette, value contrast, saturation).
3. Every shot shows what its line says at the spoken word (read the line, look at the frame at that word).
4. No frame repeats the previous shot's framing, subject and angle; no shot longer than its budget (§1 table) without
   visible motion; no near-still run over 1.5 s except one deliberate hold at the climax.
5. The shot-size sequence has variety: at least three different sizes in any 10 s, a wide after every 3-4 close-ups.
6. Camera movement is visible on the sheet as a change in framing between consecutive 0.5 s frames, except on declared statics.
7. Camera is never inside or behind geometry: no flat colour fills, no back-faces, no clipped near plane, no
   see-through walls, no object cut by the camera frustum edge by accident.
8. The horizon and verticals are level (no accidental roll; walls and shafts vertical) except in a declared handheld or
   disaster shot.
9. Screen direction is consistent across each cut: flow, travel and protagonist face the same way (left to right =
   forward) unless the line announces a turn.
10. Composition: subject on a third, lead room in front of moving subjects, foreground / midground / background present
    in every wide, nothing important in the outer 5 % (safe margin).
11. FOV in the sequence stays in one family (§1 table); no stretched, close-camera wide-angle faces or edges.
12. No cut-off text, no label overlapping another label or part, labels on the right part (the leader dot touches the part
    named), at most one part label and one readout, text at least 5 % of frame height (Shorts).
13. Labels appear on the spoken word, no later than 0.2 s after it, and are gone before the next cut.
14. Captions do not cover the subject or a label; they sit in the caption band (about y 1430 in 9:16); the highlighted word
    matches the audio.
15. Lighting: key, fill and rim readable; no region (other than a planned vignette) near black; no blown-out highlights
    losing a part's edge; the lit subject is the one the line names.
16. Colour language matches the storyboard header on every frame; no colour means two things; the protagonist's
    signature colour appears nowhere else.
17. Scale reference present the first time a size is stated, and kept for the pull-back.
18. Material read: metal looks metal, water looks water; no z-fighting, flicker or shimmering edges on adjacent frames.
19. Depth of field and motion blur only where declared; nothing important blurred.
20. Consistent grade across the video: exposure, tone, background family unchanged except at a planned story beat.
21. Continuity at each scene change: a shared shape, colour or direction, or a deliberate hard cut for a "but".
22. The payoff shot is the cleanest and longest in the video, and lands on its word.
23. The last frame flows back to frame 0 (Shorts, `"loop": true`), or ends on a pull-back of the whole.
24. Measured: `qa_render.py` RENDER OK, picture-change median at least 10, near-still steps at most 3 % (Shorts); no black
    or frozen run; 168x94 thumbnails of the first frame and the payoff both read.

**Audio (use measurements, not ears alone)**
A1. Integrated loudness -14 LUFS (plus or minus 1), true peak at or below -1 dBTP (`ffmpeg -i x -af ebur128=peak=true -f null -`).
A2. LRA 4-10 LU; short-term loudness peaks no more than 4 LU above the integrated figure except the climax.
A3. Voice at least 6 dB above music plus effects in the 1-4 kHz band during every spoken line (compare stems when
    available); every word intelligible with the music on, at phone speaker level.
A4. Music ducks under every line and recovers in gaps within 0.5 s; no pumping audible on sustained notes.
A5. Music has an arc: at least one drop-out (or sub-drop) before the biggest moment, and a resolve at the payoff; the
    waveform shows a visible level shape over the video, not a flat block.
A6. Every effect has a visible cause within 2 frames; no effect without an on-screen event; no visible event with no sound
    (except by choice); sync offset 0 to -2 frames.
A7. Effect density is within §5 (5-10 per 10 s in Shorts); no same effect three times within 20 s without variation.
A8. An ambience layer runs under every scene and crossfades at cuts; no dead-silent gaps except a declared silence.
A9. Silence cues used at most twice, each 0.4-1.0 s, each at a reveal or climax.
A10. No clicks at cuts or edit points (inspect the waveform at each cut), no clipping, no DC offset, no hiss above -60 dBFS
     in quiet passages.
A11. First second has sound (music or ambience under the hook); last line is not cut off; the loop point does not pop.
A12. Listen once with the music alone and once with the effects alone to check each stem is clean; listen once on
     phone speaker and once on headphones.

## 7. Storyboard template (fill in before building shots)

Required by `build.py`'s lock step for videos made from 2026-12-02: save as `storyboard.md` in the video folder, one row per script line (`| 0 |`, `| 1 |`, ...), and finish with `LOCKED: <date> preview review/preview.jpg` once a preview contact sheet of every scene at the estimated timing has been reviewed against §6.

Header (one per video):
```
Title / series:            Format (9:16 or 16:9):
World (one place?):        Protagonist + signature colour:
Screen direction:          (e.g. flow and travel left to right = forward)
Colour language:           hot= / cold= / pressure= / electric= / hero=
Lens family (FOV):         Key light direction:     Grade:
Music mood + arc:          (bed in, build at line __, DROP before line __, resolve at line __)
Hook line (frame 0 = ...):                          Payoff line (starts in last 20 %):
Loop (by picture: the last frame matches frame 0; the last line is a complete sentence):
```

One row per line (copy the table; it feeds script.json `"act"` and `"cam"`):

| # | Line (words) | Shot size | Cam move | Subject (in frame at the word) | Act (what moves) | Label / readout (on word __) | Scale ref | Sound cue (type, on frame) | Music | Purpose (hook / context / stake / but / payoff / loop) | Time budget |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | | close / medium | push | | | none | | riser | bed in | hook | 1.5 s |
| 1 | | | | | | | | | | | |

Row rules: the Subject cell names the exact object and its screen position (third and side); two adjacent rows may not
share shot size and cam move; at least one row in four is a wide; at most one label and one readout per row; if
Purpose is "but" the cam is a whip or fast push and the sound is a hit or a drop; if Purpose is "payoff" the row has the
longest budget and the music state is "resolve". Review the table against checks 3-5, 9 and A5-A7 before writing any
shot code.
