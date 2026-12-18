# Presentation study: how the big Shorts sound and look, measured against ours

**Date:** 2026-12-14. **Why:** the owner: "you were just reading their script, you had to listen their audio also, their way
of presentation... we are not growing" (`docs/decisions.md` 2026-12-14). **Method:** `scripts/study.py` on each video:
faster-whisper word timings, ffmpeg loudness (EBU R128) and scene cuts, an autocorrelation pitch track, and contact sheets
(first 3 s at 0.5 s steps, then one frame a second). Copies were deleted after measuring; the numbers and sheets are in
`~/.faceless-shorts/study/` (outside the repo). Re-run the same tool on any new link and on each of our new Shorts.

## The numbers

| Video | Views | Length | Words/s | Voice share | Pauses >0.3 s | Sound under the voice (dB below it) | Loudness swing (dB) | Voice pitch (Hz) | Mean shot (s) |
|---|---|---|---|---|---|---|---|---|---|
| How SAFE is Indian house Cylinder? (Professor Of How, Hindi 3D) | 61.7 M | 58 s | 4.0 | 1.0 | 0 | no gaps at all | 2.5 | 200 | 5.3 |
| How To Survive FALLING LIFT? (Curious Guru Brar, Hindi 3D) | 95.7 M | 60 s | 2.9 | 1.0 | 1 | 1.8 | 2.5 | 170 | 3.0 |
| Lauh stambh (A2 Motivation, Hindi presenter) | 14.3 M | 51 s | 3.0 | 0.9 | 2 | 15 | 4.5 | 182 | 10.2 |
| Gas safety valve (Vigyan Recharge, Hindi real demo) | 40.6 M | 19 s | 4.1 | 1.0 | 0 | no gaps at all | 1.8 | 179 | 9.3 |
| A wasp flew into a parked airplane (Zack D. Films) | 32.0 M | 38 s | 2.8 | 0.9 | 7 | 2.4 | 2.4 | 174 | 3.8 |
| If Earth had one man left (Zack D. Films) | 47.8 M | 43 s | 2.4 | 0.8 | 10 | 5.3 | 2.3 | 174 | 14.5* |
| The man who grew ice in the desert (Mustafa Najm) | 1.9 M | 67 s | 3.7 | 0.8 | 4 | 3.1 | 1.3 | 143 | 2.7 |
| **Ours:** plane window (EN, best) | 384 | 37 s | 3.3 | 0.7 | 14 | 10.8 | 5.9 | 134 | 3.3 |
| **Ours:** snow car (HI, best) | 1.4 K | 82 s | 2.5 | 0.9 | 8 | 12.1 | 5.6 | 137 | 4.8 |
| **Ours:** pressure cooker (HI, worst) | 187 | 78 s | 2.6 | 0.8 | 20 | 13.5 | 5.0 | 139 | 4.9 |
| **Ours:** basement flood (HI, 13 Dec) | new | 55 s | 2.5 | 0.8 | 10 | 11.5 | 4.4 | 140 | 5.0 |

\* Continuous 3D camera moves stay under the cut detector; Zack's shots change more often than this says.
The iron pillar Short we just built is left out: Whisper placed only 101 of its 145 words, so its pace numbers are wrong.

## What is different (most important first)

1. **Their voice never stops.** The Hindi hits fill 90-100 % of the runtime with voice and pause over 0.3 s at most twice;
   ours pause 8-20 times and leave 20-30 % of the Short without a voice. Each pause is a moment to swipe.
2. **Their sound is a wall, ours breathes.** Under their voice runs music or effects almost as loud as the voice (2-5 dB
   below it), and their loudness barely moves (1.3-2.5 dB swing). Ours drops 11-13 dB in every gap and swings 4.4-5.9 dB:
   it sounds calm, like a documentary, and the quiet gaps feel slow on a phone speaker.
3. **Their voice is a person talking, fast and up.** Hindi hits speak at 3-4 words a second in a higher, energetic register
   (170-200 Hz) and sound like someone telling a friend. Our IISc narrator speaks at 2.5 words a second, lower (about 138 Hz)
   and composed. The owner (14 Dec): these channels use AI voices too, tuned better: fast, energetic, no pauses. So the
   gap is our voice settings, not AI versus human. Two of the hits also show a human (a presenter, a demonstrator's hands).
4. **They show the whole danger at once.** The lift Short (95.7 M) keeps cutting back to one wide "dollhouse" view: the lift
   car inside the shaft inside the building, the man small inside it. The cylinder Short opens on a house cut open, and the
   explosion happens by 2.5 s. You understand the situation from one frame. Ours open closer on a character and explain
   with several close shots.
5. **Small or no captions.** The Hindi 3D hits show no captions; Zack and Najm use one small line low in the frame. Ours put
   two big bold words over the lower third, which hides the action they describe.
6. **What is the same:** hook in the first line, "aap" addressed directly, threat first, one character, 40-60 s, a
   subscribe ask at the end. Our scripts already follow the right rules; the gap is in how they sound and look.

**Caution:** the three Hindi 3D hits come from channels with 7-20 M subscribers and are 1-4 years old, so part of their
reach is channel size. The differences above hold across all of them, small channels (Najm) included, and are what we
can change.

## What we change (test on the next Hindi builds, measured with study.py)

| # | Change | How (engine setting) | Target (measured) |
|---|---|---|---|
| 1 | Voice almost wall to wall | script.json `"gap": 0.08` and no `"gap"` mid-thought; one thought per line, no commas that make the voice stop; `"max_pause": 0.22` (voice.py, 19 Dec) shortens the breaks Kokoro and IndicF5 leave inside a take | voice share ≥ 0.9, ≤ 4 pauses over 0.3 s |
| 2 | Faster, livelier read | Hindi `"speed"` tuned per video for 3.0-3.4 words/s; emotion engine exaggeration up a step on hook and threat lines | 3.0-3.4 words/s, pitch spread ≥ 4.5 st |
| 3 | Sound bed close under the voice | `"music": {"file": "tension", "gain": 2.0}` (+6 dB) and effects on every action | sound under the voice ≤ 8 dB below it, loudness swing ≤ 3.5 dB |
| 4 | One wide "dollhouse" shot that shows the whole danger | open on it (danger moving by 1.5 s) and return to it at each turn | the line-1 frame alone tells the situation |
| 5 | Small captions | `"caption": {"size": 84, "y": 1180}` (film grammar §0 already says so; the 12-13 Dec Hindi Shorts still used big ones) | captions never cover the action |

Judge at the 20 Dec Sunday review: the first two builds with all five against flood, gasleak2, brakefail, closedoor and
liftstuck (the old sound), on 48-hour views, average view duration and swipe-away rate.

**Voice tuning first (owner, 14 Dec: "nobody have used the real voice. They have used the AI... in a better way"):** before
the next Hindi build, render its hook and threat lines in 3-4 settings of our emotion engine (speed, exaggeration, cfg) and
pick the one that measures closest to the hits (3.0-3.4 words/s, few pauses, pitch spread ≥ 4.5 st) and that Whisper still
hears word for word.

## First build with the changes (14 Dec): short-invented-baoli-hi

Voice takes (hook + threat line, emotion engine, IISc narrator): exaggeration 0.6 / speed 1.2 → 3.36 w/s, 4.32 st;
0.85 / 1.2 → 2.99, 4.34; **0.85 / 1.3 → 3.24, 4.60 (chosen)**; 1.1 / 1.25 → 3.44, 4.81. All passed the Whisper check.
At normal speed every exaggeration stayed near 2.5 w/s: speed sets the pace, exaggeration the liveliness.
Final master: 3.18 w/s, voice share 0.91, 2 pauses, pitch spread 4.75 st, sound 2.8 dB under the voice, swing 3.1 dB:
all targets met with per-video settings (`"gap": 0.08`, exaggeration 0.85, speed 1.3, music gain 2.0, small captions).
Still different: voice pitch 139 Hz against the hits' 170-200 Hz; that comes from the reference clip in
`~/.faceless-shorts/voices/hi-narrator`, so a brighter reference clip is the next voice test.

## 3D mechanism explainers: the jet engine study (18 Dec)

**Why:** the owner on our first jet engine Short: "worst... no animation at all, there is no real looking thing... just you're
showing one part at a time. So show the entire engine how it's working." Measured with `study.py`, sheets in
`~/.faceless-shorts/study/jet-*`:

| Video | Views | Length | Words/s | Mean shot (s) | Cuts |
|---|---|---|---|---|---|
| Jet Engine, How it works? (JAES / Sabin) | 41.7 M | 5:21 | 2.1 | 160 | 1 |
| Safran, How does a jet engine work? | 8.4 M | 3:57 | 2.5 | 15.8 | 14 |
| Animagraffs, How Jet Engines Work | 5.3 M | 5:01 | 2.1 | 150 | 1 |
| Exploded Works, How a Jet Engine Works | 42 K (new) | 12:00 | 2.8 | 5.6 | 128 |
| **Ours:** short-inside-jet-engine v1 | not shipped | 1:25 | ~3.2 | ~2 | ~40 |

What the hits do that we did not:
1. **One continuous camera on the whole machine.** The two biggest have one cut in five minutes: the camera glides along
   the engine and pushes in; a part is explained where it sits, never cut out and floated on its own.
2. **The whole machine always runs.** Fan, spools and turbines keep turning in every frame, so the viewer always sees how
   each part drives the next.
3. **The air is the story.** A continuous colour-coded stream (cold blue at the fan, warming through the compressor,
   orange-white after the combustor) flows through the engine all the time; the viewer follows the air.
4. **Reveal by peeling, not cutting.** Outside first (on the wing, then the nacelle), then the casing turns glassy or a
   section slides away to show the core in place; an exploded view slides parts apart along the axis and back.
5. **Colour codes the system.** Each spool (fan + LP turbine, IP, HP) has its own colour across its compressor, shaft and
   turbine, so "this turbine drives that fan" is seen, not said.
6. **Bright, clean studio light.** Light grey or sky backgrounds, crisp metal; ours was dark, orange-lit and muddy.
7. **Small, few labels** in place on the part, one or two words.

For our Shorts: keep the fast voice targets above, but direct a 3D mechanism Short as a few long, continuous camera moves
over the whole running machine (a cut only at a chapter turn, about every 10-20 s), with the air or energy flow visible
throughout. Close-ups push in from the whole and pull back out to it.
