"""Inside Out soundtrack: narration + sound effects (real library recordings where tools/sound_library.json has one, else
soft procedural ones made here with numpy) + a quiet music bed. No AI audio. The final mix is loudness-normalised to YouTube's -14 LUFS (true peak -1 dB).

  python3 tools/mix.py [project=.]          → data/mix.wav (48 kHz stereo)

Reads data/cues.json (node tools/capture.mjs cues), data/narration.wav if it exists (voice.py or words.py --audio),
and script.json "music": "bed" (the procedural score, default) · "none" · "audio/your-track.mp3" (your own royalty-free
track, any format ffmpeg reads). The music ducks under the voice.

Sound rules (STYLE.md): every effect is soft and rounded, nothing above ~5 kHz, no ticks / hats / glitches / beeps.
Cue types: whoosh slide pop plop gulp boing bubbles sizzle sparkle thud slam tock zip alarm  (+ gain, dur)
Product/3D cues (Studio 3D): clink tick glassring hum impact riser; music "cinematic" is the product-film score.
Foley and ambience (one-world Shorts, 2026-11-29; synthesised stand-ins for the diegetic sounds of a scene): wind (an
ambience bed, dur) gust crunch crawl snowthud puff stab saw crack collapse creak dig teeth cloth rumble strike ignite
flame (dur) drip subdrop icecrack (dur); music "frost" is a light plucked bed (a placeholder until a library track is set).
Water and machines (2026-11-30, the tunnel Short): river water (ambience beds, dur) gush (dur) splash swim gasp shovel rewind
(dur, the peel-back rewind) grind hydraulic spray squelch conveyor (dur) clank wrench squeak knock scrape car cough; music
"workshop" is a light build-montage bed (walking bass, marimba plucks, shaker, 108 BPM).
Cars (2026-11-30, the trunk Short): idle (dur, an engine heard from inside the car) breath latch thump cable lidup cicada (dur, a
summer insect bed).
Metal and harbor (2026-11-30, the Statue of Liberty Short): metalcreak (dur, a big sheet-metal structure groaning) rivet
tear flap (dur, a loose sheet flapping away) harbor (dur, an ambience bed: laps, breeze, a far horn) ping zap (dur, current
crackling between metals) crumble (dur) storm (dur: wind, rain, a far thunder roll).
House fire (2026-11-30, the close-the-door Short): smokealarm (dur, the temporal-three pattern of a home smoke alarm, its
3.1 kHz tone rounded and kept low: the one deliberate exception to the no-beeps rule, because it is the sound of the story)
roar (dur, a room on fire: deep roar with dense crackle).
Zipper (2026-11-30, the zipper Short): zipper (dur, a metal zipper running: a train of tiny brass clicks, one per tooth,
over a cloth rasp; "rate" = clicks per second, default 20) snick (one tooth snapping into place) rip (dur, woven cloth tearing).
Kitchen (2026-12-06, the pressure-cooker Short): steam (dur, a steady jet of steam hissing from a vent), whistle (dur, a
pressure-cooker whistle: steam forced under the bouncing weight, a breathy shriek that wavers in pitch, rounded and below
5 kHz) rattle (dur, the whistle weight jiggling on its pipe: quick soft metal taps).
Any cue takes "lp" (a low-pass in Hz: a sound heard through a wall) and "pan".

Library sound (owner's decision, 2026-11-29, AGENTS.md Core Principle 1: Sonniss GameAudioGDC effects, YouTube Audio
Library music), read from ~/.faceless-shorts/sfx/ (FACELESS_SFX overrides; never inside the repo):
  { "type": "file", "file": "sonniss/<pack>/<name>.wav", "kind": "foley" | "ambience", "dur", "start", "loop", "fade",
    "level" (dB, default foley -16 / ambience -26), "fallback": "<a synth cue type>" }
  a recording, trimmed (or looped with a crossfade) to dur, faded in and out; a missing file prints a warning and plays the
  fallback synth instead, so a video still mixes before its packs are downloaded.
  script.json "music": "sfx:youtube/<track>.mp3", or { "file": "sfx:...", "fallback": "frost" } (a missing track is
  reported as a PLACEHOLDER and the fallback bed is used).
Real sound by default (owner, 2026-12-06: the synth effects sounded like toys): tools/sound_library.json maps 28 cue types
(latch tick snick thud impact clank slam creak metalcreak drip whoosh gust slide rip scrape wrench steam riser icecrack
sizzle grind wind river water harbor bubbles hum car) to cut takes of Sonniss recordings; successive cues of a type rotate
through the takes, beds loop. A cue with "synth": true, a video with script.json "sound": "synth", or a missing file plays
the synth instead. The other types (pop ding sparkle boing...) stay synth: prefer the mapped ones.
  { "type": "silence", "dur", "fade" }: music and effects drop out (the voice stays) for the climax; an effect with
  "keep": true still plays inside it (the one drip in the silence).
"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
rng = np.random.default_rng(11)
P = Path('.'); DUR = 0.0; N = 0   # set by main() for the project being mixed (the music beds read them)


def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    """attack a seconds then exponential release over the rest"""
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    rest = n - na; e[na:] = np.exp(-np.linspace(0, r or 5, rest)) if rest > 0 else 1; return e
def sweep(f0, f1, d, shape='exp'):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))


# ---------- the effects ----------
def whoosh(d=0.38, **_):
    n = noise(d); lo, hi = lp(n, 500), lp(n, 2200)
    k = np.sin(np.pi * np.linspace(0, 1, len(n))); x = (lo * (1 - k) + hi * k) * k ** 1.5
    return x / (np.abs(x).max() + 1e-9) * 0.5
def slide(d=1.0, **_):
    n = lp(noise(d), 700); e = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    return n / (np.abs(n).max() + 1e-9) * e * 0.35 + sweep(260, 120, d) * e * 0.08
def pop(**_): x = sweep(560, 240, 0.11) * env(int(0.11 * SR), 0.002, 6); return lp(x, 3000) * 0.7
def plop(**_): x = sweep(700, 180, 0.14) * env(int(0.14 * SR), 0.002, 5); return lp(x, 2500) * 0.6
def gulp(**_):
    a = sweep(320, 140, 0.16) * env(int(0.16 * SR), 0.01, 4); b = sweep(240, 90, 0.2) * env(int(0.2 * SR), 0.01, 4)
    x = np.concatenate([a, np.zeros(int(0.04 * SR)), b]); return lp(x, 1800) * 0.8
def boing(**_):
    d = 0.42; t = tt(d); f = 200 * (1 + 0.6 * t / d) * (1 + 0.08 * np.sin(2 * np.pi * 18 * t))
    return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.004, 4), 2000) * 0.55
def bubbles(d=2.0, **_):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 7)):
        st = rng.integers(0, max(1, len(x) - int(0.08 * SR))); f = rng.uniform(380, 900); b = sweep(f, f * 1.6, 0.06) * env(int(0.06 * SR), 0.003, 5)
        x[st:st + len(b)] += b * rng.uniform(0.2, 0.5)
    return lp(x, 2500) * 0.5
def sizzle(d=1.0, **_):
    n = bp(noise(d), 1800, 4500); crack = (rng.random(len(n)) < 0.002).astype(float); crack = lp(crack, 300) * 40
    e = np.minimum(1, np.linspace(0, 6, len(n))) * np.linspace(1, 0.2, len(n)); return n * (0.4 + crack) * e * 0.12
def sparkle(d=1.2, **_):
    notes = [784, 880, 1047, 1175, 1319, 1568]; x = np.zeros(int(d * SR) + SR // 2)
    for k, f in enumerate(notes):
        st = int(k * d / len(notes) * SR); n = int(0.4 * SR); t = tt(0.4)
        x[st:st + n] += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.004, 6) * 0.22
    return lp(x, 4500)
def thud(**_):
    d = 0.35; t = tt(d); x = np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 7)
    return x * 0.9 + lp(noise(d), 220) * env(len(t), 0.001, 12) * 0.3
def slam(**_):
    d = 0.5; t = tt(d); x = np.sin(2 * np.pi * (60 + 60 * np.exp(-t * 25)) * t) * env(len(t), 0.002, 6)
    return np.tanh(1.6 * (x + lp(noise(d), 1200) * env(len(t), 0.001, 10) * 0.6)) * 0.9
def tock(**_): d = 0.09; t = tt(d); return (np.sin(2 * np.pi * 420 * t) + 0.3 * np.sin(2 * np.pi * 840 * t)) * env(len(t), 0.001, 9) * 0.35
def zip_(**_):
    d = 0.32; n = bp(noise(d), 400, 3000); k = np.linspace(0, 1, len(n))
    return (n / (np.abs(n).max() + 1e-9) * 0.35 + sweep(300, 1100, d) * 0.12) * np.sin(np.pi * k) ** 1.2
def alarm(d=2.0, **_):
    x = np.zeros(int(d * SR)); one = np.sin(2 * np.pi * 150 * tt(0.22)) * env(int(0.22 * SR), 0.02, 5)
    for st in np.arange(0, d - 0.25, 0.5): i = int(st * SR); x[i:i + len(one)] += one
    return lp(x, 900) * 0.55

def inhale(d=1.0, **_):
    n = bp(noise(d), 300, 2600); k = np.linspace(0, 1, len(n)); e = np.sin(np.pi * np.minimum(1, k * 1.15)) ** 1.5 * (0.6 + 0.4 * k)
    return n / (np.abs(n).max() + 1e-9) * e * 0.5
def heartbeat(**_):
    one = lambda d, f: np.sin(2 * np.pi * f * tt(d)) * env(int(d * SR), 0.004, 7)
    x = np.concatenate([one(0.16, 58), np.zeros(int(0.09 * SR)), one(0.2, 52) * 0.75]); return lp(x, 300) * 1.0

def ding(**_):
    t = tt(1.4); x = sum(np.sin(2 * np.pi * f * t) * g for f, g in [(1318, 1), (2637, 0.35), (3951, 0.12)]) * env(len(t), 0.002, 4); return x * 0.5
def chirp(d=1.0, **_):
    x = np.zeros(int(d * SR))
    for k, st in enumerate(np.arange(0, d - 0.12, 0.17)):
        i = int(st * SR); c = sweep(3200 + (k % 3) * 300, 4400, 0.08) * env(int(0.08 * SR), 0.004, 6); x[i:i + len(c)] += c[:len(x) - i] * (0.6 + 0.4 * rng.random())
    return x * 0.4
def chug(d=2.0, **_):
    x = np.zeros(int(d * SR)); one = bp(noise(0.14), 200, 1600) * env(int(0.14 * SR), 0.005, 6)
    for k, st in enumerate(np.arange(0, d - 0.15, 0.22)): i = int(st * SR); x[i:i + len(one)] += one * (1 if k % 2 == 0 else 0.6)
    return x * 0.7
def stampit(**_):
    t = tt(0.18); x = np.sin(2 * np.pi * 95 * t) * env(len(t), 0.001, 10) + bp(noise(0.18), 1500, 5000) * env(len(t), 0.001, 14) * 0.6; return x * 0.9

# ---------- product / 3D sounds (Studio 3D, 2026-11-21): physical, still soft-edged, under 5 kHz ----------
def clink(**_):   # a coin landing: a few inharmonic metal partials that ring briefly
    d = 0.45; t = tt(d); fr = [1180, 2310, 3170, 4020]
    x = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (9 + 5 * i)) / (1 + i) for i, f in enumerate(fr)) * env(len(t), 0.001, 1)
    return x + lp(noise(d), 4000) * env(len(t), 0.0005, 40) * 0.15
def tick(**_): d = 0.05; t = tt(d); return (np.sin(2 * np.pi * 1900 * t) + 0.5 * np.sin(2 * np.pi * 3300 * t)) * env(len(t), 0.0005, 14) * 0.4
def glassring(**_):   # a fingertip on a glass rim
    d = 1.4; t = tt(d); return (np.sin(2 * np.pi * 1320 * t) + 0.4 * np.sin(2 * np.pi * 2650 * t) + 0.2 * np.sin(2 * np.pi * 3960 * t)) * env(len(t), 0.002, 4) * 0.5
def hum(d=3.0, **_):   # fans spinning: filtered air noise with a soft motor tone, faded in and out
    n = bp(noise(d), 150, 900); t = tt(d); e = np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.6
    return (n / (np.abs(n).max() + 1e-9) * 0.5 + np.sin(2 * np.pi * 118 * t) * 0.15) * e
def impact(**_):   # a heavy gold bar set down
    d = 0.8; t = tt(d); x = np.sin(2 * np.pi * (48 + 50 * np.exp(-t * 18)) * t) * env(len(t), 0.002, 5)
    return np.tanh(1.4 * (x + lp(noise(d), 900) * env(len(t), 0.001, 14) * 0.5)) + sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 6) * 0.08 for f in (660, 990))
def riser(d=1.5, **_):   # tension building into a reveal
    t = tt(d); k = t / d; n = noise(d); air = lp(n, 700) * (1 - k) + lp(n, 3600) * k   # the noise brightens as it rises (crossfade: lp takes one cutoff)
    x = sweep(180, 900, d) * k ** 2 * 0.4 + air * k ** 2 * 0.5
    return x
def keys(d=2.0, **_):   # an office of keyboards: short plastic clicks at an uneven typing rhythm (people.js "type")
    x = np.zeros(int(d * SR)); click = hp(noise(0.012), 1800) * env(int(0.012 * SR), 0.0003, 30)
    t = 0.0
    while t < d - 0.02:
        i = int(t * SR); x[i:i + len(click)] += click * (0.5 + 0.5 * rng.random()); t += 0.05 + 0.13 * rng.random()
    return x / (np.abs(x).max() + 1e-9) * 0.5 * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 0.3
def applause(d=2.5, **_):   # a room clapping or cheering (people.js "clap" / "cheer"): many hand claps, swelling then fading
    x = np.zeros(int(d * SR)); clap = bp(noise(0.02), 700, 5000) * env(int(0.02 * SR), 0.0005, 25)
    for _ in range(int(d * 90)):
        i = int(rng.random() * (len(x) - len(clap))); x[i:i + len(clap)] += clap * (0.3 + 0.7 * rng.random())
    k = np.linspace(0, 1, len(x)); return x / (np.abs(x).max() + 1e-9) * 0.6 * np.minimum(1, k * 6) * (1 - k) ** 0.5
# ---------- foley and ambience (one-world Shorts, 2026-11-29): the sounds of what is on screen ----------
def wind(d=4.0, **_):   # a ground blizzard: broadband air that swells in slow gusts, with a faint whistle on the peaks
    t = tt(d); n = noise(d); g = 0.55 + 0.45 * np.sin(2 * np.pi * t / 5.3 + 1.1) * np.sin(2 * np.pi * t / 2.9 + 0.3)
    body = lp(n, 900) * (0.6 + 0.4 * g) + bp(n, 900, 2400) * 0.35 * g ** 2
    whistle = np.sin(2 * np.pi * np.cumsum(620 + 90 * np.sin(2 * np.pi * t / 3.7)) / SR) * 0.05 * np.clip(g - 0.6, 0, 1) * 3
    e = np.minimum(1, np.minimum(t / 0.6, (d - t) / 0.6)); return (body / (np.abs(body).max() + 1e-9) + whistle) * e
def gust(**_):   # one hard blast of wind: rises and falls over about 1.6 s
    d = 1.6; t = tt(d); n = noise(d); k = np.sin(np.pi * t / d) ** 1.5; return (lp(n, 1500) * k + bp(n, 1500, 3500) * k ** 3 * 0.4)
def crunch(**_):   # a boot in dry snow: a short packed squeak-crunch of many tiny grains
    d = 0.22; x = np.zeros(int(d * SR))
    for _ in range(60):
        i = int(rng.random() ** 1.6 * (len(x) - 200)); g = bp(noise(0.004), 900, 4200) * env(int(0.004 * SR), 0.0002, 8); x[i:i + len(g)] += g * rng.uniform(0.3, 1)
    return lp(x, 4500) * env(len(x), 0.004, 3) + lp(noise(d), 300) * env(len(x), 0.002, 9) * 0.4
def crawl(**_):   # knees and mittens shuffling over snow: a soft drag with a little crunch
    d = 0.4; n = bp(noise(d), 300, 2500) * np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** 2; return n * 0.6 + np.concatenate([crunch() * 0.4, np.zeros(int(d * SR) - int(0.22 * SR))])
def snowthud(**_):   # a block of snow set down on another: a dull low thump and a dusting of grains
    d = 0.4; t = tt(d); x = np.sin(2 * np.pi * (85 + 45 * np.exp(-t * 28)) * t) * env(len(t), 0.002, 9)
    x = x * 0.9 + lp(noise(d), 1800) * env(len(t), 0.001, 16) * 0.45; c = crunch() * 0.3; i = int(0.03 * SR); x[i:i + len(c)] += c[:len(x) - i]; return x
def puff(**_):   # snow bursting into the air: a short breathy whoosh
    d = 0.6; n = bp(noise(d), 500, 3500); k = np.linspace(0, 1, len(n)); return n * np.minimum(1, k * 25) * (1 - k) ** 2
def stab(**_):   # a blade pushed into hard snow: a short scrape and a dull stop
    d = 0.3; t = tt(d); scrape = bp(noise(d), 1200, 4200) * np.minimum(1, t / 0.02) * np.exp(-t * 14)
    return scrape * 0.7 + np.sin(2 * np.pi * 140 * t) * env(len(t), 0.002, 12) * 0.5
def saw(**_):   # one stroke of a knife sawing through a snow block: a rasp that swells and fades
    d = 0.3; n = bp(noise(d), 700, 3800); k = np.sin(np.pi * np.linspace(0, 1, len(n))); return n * k * (0.7 + 0.3 * np.sin(2 * np.pi * 37 * tt(d)))
def crack(**_):   # a block breaking in two: a sharp dry snap and a crumble
    d = 0.5; t = tt(d); return bp(noise(d), 800, 4500) * env(len(t), 0.0005, 18) + lp(noise(d), 700) * env(len(t), 0.002, 6) * 0.5
def collapse(**_):   # a wall of blocks caving in: thumps tumbling over 1.2 s and a rumble
    d = 1.4; x = np.zeros(int(d * SR))
    for k, st in enumerate([0, 0.11, 0.2, 0.34, 0.41, 0.55, 0.7, 0.84, 1.0]):
        i = int(st * SR); th = snowthud() * (1 - st * 0.5) * rng.uniform(0.6, 1); x[i:i + len(th)] += th[:len(x) - i]
    return x + lp(noise(d), 160) * env(len(x), 0.01, 3) * 0.6
def creak(d=1.0, **_):   # snow grinding on snow as a block is pushed into place: a slow uneven squeal
    t = tt(d); f = 380 + 120 * np.sin(2 * np.pi * t * 2.3)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * t * 7))) * np.sin(np.pi * t / d) + bp(noise(d), 600, 2400) * 0.3 * np.sin(np.pi * t / d)
    return lp(x, 3000)
def dig(**_):   # a scoop of snow cut and thrown: a crunch, then a soft landing
    d = 0.55; x = np.zeros(int(d * SR)); a = crunch(); x[:len(a)] += a; b = puff() * 0.4; i = int(0.18 * SR); x[i:i + len(b)] += b[:len(x) - i]; return x
def teeth(d=1.2, **_):   # someone shivering: fast irregular teeth chatter, soft
    x = np.zeros(int(d * SR)); t = 0.0; click = bp(noise(0.006), 1500, 4000) * env(int(0.006 * SR), 0.0003, 10)
    while t < d - 0.01: i = int(t * SR); x[i:i + len(click)] += click * rng.uniform(0.4, 1); t += rng.uniform(0.045, 0.09)
    return x * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 0.5
def cloth(**_):   # a parka moving: a quick nylon rustle
    d = 0.45; n = bp(noise(d), 1200, 4500); k = np.linspace(0, 1, len(n)); return n * np.sin(np.pi * k) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * k))
def rumble(d=1.0, **_):   # snow shifting underfoot: a low settling rumble
    t = tt(d); return lp(noise(d), 120) * np.sin(np.pi * t / d) + np.sin(2 * np.pi * 45 * t) * np.sin(np.pi * t / d) * 0.3
def strike(**_):   # a spark struck for the lamp's wick: a bright scrape
    d = 0.18; t = tt(d); return bp(noise(d), 2000, 4800) * env(len(t), 0.001, 10)
def ignite(**_):   # a flame catching: a soft whump
    d = 0.7; t = tt(d); return lp(noise(d), 900) * np.minimum(1, t / 0.05) * np.exp(-t * 5) + np.sin(2 * np.pi * 70 * t) * env(len(t), 0.01, 6) * 0.4
def flame(d=3.0, **_):   # an oil flame burning: a low hiss with small crackles
    t = tt(d); x = lp(noise(d), 700) * 0.5 * (0.85 + 0.15 * np.sin(2 * np.pi * t * 0.7)); pops = (rng.random(len(t)) < 3 / SR).astype(float)
    x += lp(np.convolve(pops, env(int(0.01 * SR), 0.0005, 12), 'same'), 3500) * 2.5
    return x * np.minimum(1, np.minimum(t / 0.3, (d - t) / 0.3))
def drip(**_):   # a drop of meltwater landing: a small round plink
    d = 0.35; t = tt(d); f = 900 + 700 * np.exp(-t * 60); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.001, 14)
def subdrop(**_):   # the floor drops out before the silence: a deep falling sine
    d = 1.6; t = tt(d); return np.sin(2 * np.pi * np.cumsum(60 * np.exp(-t * 1.6) + 28) / SR) * env(len(t), 0.004, 3)
def icecrack(d=2.0, **_):   # water freezing to a glaze: a scatter of tiny crisp ticks and creaks
    x = np.zeros(int(d * SR)); t = 0.0
    while t < d - 0.05:
        i = int(t * SR); c = bp(noise(0.012), 1500, 4500) * env(int(0.012 * SR), 0.0003, 9); x[i:i + len(c)] += c * rng.uniform(0.2, 1); t += rng.exponential(0.07)
    return x * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 0.4
# ---------- water and machines (2026-11-30, the tunnel Short): rivers, floods, tools, a tunnel boring machine, traffic ----------
def river(d=6.0, **_):   # a river flowing past: a steady low wash with slow surges and a little babble
    t = tt(d); n = noise(d); s = 0.75 + 0.25 * np.sin(2 * np.pi * t / 4.1) * np.sin(2 * np.pi * t / 2.3 + 1)
    x = lp(n, 700) * s + bp(n, 700, 2200) * 0.25 * s ** 2
    b = np.zeros(len(t)); k = 0.0
    while k < d - 0.1:
        i = int(k * SR); f = rng.uniform(300, 700); bl = sweep(f, f * 1.5, 0.05) * env(int(0.05 * SR), 0.004, 6); b[i:i + len(bl)] += bl * rng.uniform(0.05, 0.15); k += rng.exponential(0.12)
    return (x / (np.abs(x).max() + 1e-9) + lp(b, 1800)) * np.minimum(1, np.minimum(t / 0.5, (d - t) / 0.5))
def water(d=4.0, **_):   # water sloshing in a flooded shaft: slow uneven laps
    t = tt(d); lap = np.sin(np.pi * ((t * 0.9) % 1)) ** 3; return lp(noise(d), 600) * (0.4 + 0.6 * lap) * np.minimum(1, np.minimum(t / 0.4, (d - t) / 0.4))
def gush(d=3.0, **_):   # a river breaking in: a roaring rush that swells hard and keeps pouring
    t = tt(d); n = noise(d); k = np.minimum(1, t / 0.25) * (0.75 + 0.25 * np.sin(2 * np.pi * t * 1.7)) * np.minimum(1, (d - t) / 0.8)
    return (lp(n, 1200) * 0.9 + bp(n, 1200, 3800) * 0.45 + lp(noise(d), 90) * 1.2) * k
def splash(**_):   # a body or a jet hitting water: a slap then a wash of droplets
    d = 0.9; t = tt(d); slap = bp(noise(d), 300, 3000) * env(len(t), 0.001, 14); wash = bp(noise(d), 1500, 4500) * np.exp(-t * 4) * 0.4; return slap + wash + bubbles(d) * 0.3
def swim(**_):   # one swimming stroke: an arm pulled through water
    d = 0.5; t = tt(d); k = np.sin(np.pi * t / d) ** 2; return bp(noise(d), 400, 2600) * k * 0.8 + lp(noise(d), 300) * k * 0.5
def gasp(**_):   # a breath snatched at the surface: a sharp inhaled hiss
    d = 0.45; t = tt(d); return bp(noise(d), 900, 3600) * np.minimum(1, t / 0.06) * np.exp(-t * 6) * (1 + 0.3 * np.sin(2 * np.pi * 9 * t))
def shovel(**_):   # a spade driven into wet clay and the load thrown: a scrape, a thick stop, a soft splat
    d = 0.6; t = tt(d); x = bp(noise(d), 900, 3800) * np.minimum(1, t / 0.01) * np.exp(-t * 22) * 0.8
    x += np.sin(2 * np.pi * 110 * t) * env(len(t), 0.002, 14) * 0.6; i = int(0.32 * SR); sp = lp(noise(0.2), 900) * env(int(0.2 * SR), 0.002, 9) * 0.5; x[i:i + len(sp)] += sp; return x
def rewind(d=1.4, **_):   # our rewind: a sped-up warble of the scene running backwards with a falling-then-rising pitch
    t = tt(d); f = 900 + 600 * np.sin(np.pi * t / d * 1.0 - np.pi / 2) ** 2 + 180 * np.sin(2 * np.pi * 23 * t)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35; chatter = bp(noise(d), 1500, 4500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 17 * t))) * 0.4
    return (tone + chatter) * np.minimum(1, np.minimum(t / 0.08, (d - t) / 0.12))
def grind(d=2.0, **_):   # steel cutting through clay and stone: a rotating crunch over a motor drone
    t = tt(d); motor = sum(np.sin(2 * np.pi * f * t) / k for k, f in enumerate([55, 110, 165, 220], 1)) * 0.25
    x = bp(noise(d), 400, 2500) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 3.2 * t))) + motor + lp(noise(d), 120) * 0.5
    return x * np.minimum(1, np.minimum(t / 0.3, (d - t) / 0.3))
def clank(**_):   # steel set against steel: a heavy struck clank with a short metallic ring
    d = 0.8; t = tt(d); ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dk) for f, dk in [(420, 9), (1130, 14), (1870, 20), (2630, 26)]) * 0.35
    return ring + bp(noise(d), 200, 3000) * env(len(t), 0.0008, 30) + np.sin(2 * np.pi * 70 * t) * env(len(t), 0.002, 16) * 0.6
def hydraulic(d=1.6, **_):   # hydraulic jacks pushing: a pump whine rising with a hiss
    t = tt(d); f = 180 + 70 * t / d; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.1 + bp(noise(d), 2000, 4500) * 0.25
    return x * np.minimum(1, np.minimum(t / 0.15, (d - t) / 0.2))
def wrench(**_):   # an impact wrench driving a bolt: a burst of rapid hammer blows
    d = 0.45; t = tt(d); x = np.zeros(len(t)); k = 0.0
    while k < d - 0.03: i = int(k * SR); c = clank()[:int(0.03 * SR)] * env(int(0.03 * SR), 0.0005, 12); x[i:i + len(c)] += c[:len(x) - i] * 0.6; k += 0.028
    return x + bp(noise(d), 1800, 4200) * 0.15 * np.sin(np.pi * t / d)
def spray(d=2.0, **_):   # water jets forced through joints: a hard hiss that sputters
    t = tt(d); return bp(noise(d), 1800, 4800) * (0.7 + 0.3 * np.abs(np.sin(2 * np.pi * 6.3 * t))) * np.minimum(1, np.minimum(t / 0.1, (d - t) / 0.3))
def squeak(**_):   # wet rubber squeezed into a groove: a short rising squeak
    d = 0.25; t = tt(d); return np.sin(2 * np.pi * np.cumsum(500 + 1300 * t / d) / SR) * np.sin(np.pi * t / d) * (0.7 + 0.3 * np.sin(2 * np.pi * 60 * t))
def squelch(d=1.0, **_):   # wet mud pouring and settling: thick gloops and sucks
    x = np.zeros(int(d * SR)); k = 0.0
    while k < d - 0.12: i = int(k * SR); g = gulp()[:int(0.12 * SR)] * rng.uniform(0.4, 1); x[i:i + len(g)] += g[:len(x) - i]; k += rng.uniform(0.09, 0.22)
    return lp(x, 1400) + lp(noise(d), 250) * 0.3 * np.sin(np.pi * np.linspace(0, 1, len(x)))
def knock(**_):   # a fist or a spade knocking on a steel door: a dull ringing bonk
    d = 0.45; t = tt(d); return (np.sin(2 * np.pi * 190 * t) * np.exp(-t * 18) + np.sin(2 * np.pi * 540 * t) * np.exp(-t * 26) * 0.4 + bp(noise(d), 300, 2000) * env(len(t), 0.0005, 40) * 0.6)
def conveyor(d=3.0, **_):   # a belt running on rollers with a turning screw: a rattle over a hum
    t = tt(d); rattle = bp(noise(d), 700, 3000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * t))) * 0.35
    return (rattle + np.sin(2 * np.pi * 95 * t) * 0.3 + lp(noise(d), 200) * 0.3) * np.minimum(1, np.minimum(t / 0.2, (d - t) / 0.2))
def scrape(**_):   # a heavy tool dragged over concrete
    d = 0.7; t = tt(d); return bp(noise(d), 500, 3200) * np.sin(np.pi * t / d) * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * t))
def car(**_):   # a car passing in a tunnel: an engine tone and tyre roar swelling and falling, the pitch dropping as it passes
    d = 1.8; t = tt(d); k = np.exp(-((t - d / 2) / 0.38) ** 2); f = 95 * (1.12 - 0.24 / (1 + np.exp(-(t - d / 2) * 7)))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.15 + bp(noise(d), 300, 1600) * 0.7) * k
def cough(**_):   # a dry cough in fumes: two short barks
    d = 0.7; t = tt(d); x = np.zeros(len(t))
    for st in (0.0, 0.3): i = int(st * SR); b = bp(noise(0.18), 300, 2400) * env(int(0.18 * SR), 0.004, 7) + np.sin(2 * np.pi * 180 * tt(0.18)) * env(int(0.18 * SR), 0.004, 9) * 0.3; x[i:i + len(b)] += b
    return x
# ---------- cars (2026-11-30, the trunk Short): an engine heard through the body, a latch, a lid, a body in a tight space ----------
def idle(d=4.0, **_):   # an engine idling, heard from inside the car: a low firing pulse (about 13 Hz) over a rumble, slightly uneven
    t = tt(d); fire = 13.0 + 0.4 * np.sin(2 * np.pi * 0.31 * t); ph = 2 * np.pi * np.cumsum(fire) / SR
    pulse = np.maximum(0, np.sin(ph)) ** 6; x = lp(pulse * (0.8 + 0.2 * np.sin(ph * 0.5)), 180) * 2.5 + np.sin(ph * 2) * 0.25 + np.sin(ph * 4) * 0.08 + lp(noise(d), 90) * 0.6
    return x * np.minimum(1, np.minimum(t / 0.4, (d - t) / 0.4))
def breath(**_):   # one nervous breath in a tight space: a short in-breath, a pause, a longer shaky out-breath
    d = 1.3; t = tt(d); n = noise(d); x = np.zeros(len(t))
    i0, i1 = int(0.0 * SR), int(0.42 * SR); k = np.sin(np.pi * np.linspace(0, 1, i1 - i0)) ** 1.5; x[i0:i1] = bp(n, 700, 2600)[i0:i1] * k
    o0, o1 = int(0.55 * SR), int(1.3 * SR); k = np.sin(np.pi * np.linspace(0, 1, o1 - o0)) ** 1.2 * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * np.linspace(0, 0.75, o1 - o0)))
    x[o0:o1] = bp(n, 350, 1600)[o0:o1] * k * 0.8; return x
def latch(**_):   # a car latch letting go: a sharp spring-steel click, a heavier clack as the claw swings, a faint ring
    d = 0.6; t = tt(d); x = bp(noise(d), 1500, 4800) * env(len(t), 0.0003, 60) * 1.2
    i = int(0.055 * SR); c = (bp(noise(0.3), 300, 3000) * env(int(0.3 * SR), 0.0005, 28) + np.sin(2 * np.pi * 820 * tt(0.3)) * np.exp(-tt(0.3) * 30) * 0.5 + np.sin(2 * np.pi * 2150 * tt(0.3)) * np.exp(-tt(0.3) * 45) * 0.25)
    x[i:i + len(c)] += c[:len(x) - i]; return x
def thump(**_):   # a hand or foot hitting sheet metal from inside: a hollow boom with a short panel ring
    d = 0.7; t = tt(d); return (np.sin(2 * np.pi * np.cumsum(95 - 30 * t / d) / SR) * env(len(t), 0.002, 9) + np.sin(2 * np.pi * 310 * t) * np.exp(-t * 22) * 0.35
                               + lp(noise(d), 600) * env(len(t), 0.001, 25) * 0.7)
def cable(**_):   # a steel cable drawn through its sleeve: a short rising rasp
    d = 0.35; t = tt(d); return bp(noise(d), 1200, 4200) * np.sin(np.pi * t / d) * (0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(40 + 90 * t / d) / SR))
def lidup(**_):   # a car lid swinging up on its springs: a soft creak and a damped whoosh
    d = 1.1; t = tt(d); creak_ = np.sin(2 * np.pi * np.cumsum(240 + 90 * np.sin(np.pi * t / d)) / SR) * np.exp(-t * 5) * 0.3
    return creak_ + lp(noise(d), 900) * np.sin(np.pi * np.minimum(1, t / 0.9)) * 0.6
def cicada(d=4.0, **_):   # a summer afternoon: a buzzing insect chorus that swells and fades
    t = tt(d); x = bp(noise(d), 3200, 4800) * (0.55 + 0.45 * np.sin(2 * np.pi * 47 * t) ** 2) * (0.7 + 0.3 * np.sin(2 * np.pi * t / 2.7))
    return x * np.minimum(1, np.minimum(t / 0.8, (d - t) / 0.8))
# ---------- metal and harbor (2026-11-30, the Statue of Liberty Short): thin copper sheets, iron straps, salt air ----------
def metalcreak(d=1.0, **_):   # a big sheet-metal structure straining in the wind: a slow groan with a resonant body and a scrape
    t = tt(d); f = 140 + 55 * np.sin(2 * np.pi * t * 0.9) + 25 * np.sin(2 * np.pi * t * 3.1)
    groan = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h for h in (1, 2.3, 3.7)) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * t * 5.3)))
    return lp(groan * 0.5 + bp(noise(d), 500, 2200) * 0.25, 2600) * np.sin(np.pi * t / d) ** 0.8
def rivet(**_):   # a hammer setting a rivet: a hard metallic strike with a short high ring
    d = 0.35; t = tt(d); ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dk) for f, dk in [(1650, 22), (2900, 30), (3900, 40)]) * 0.3
    return ring + bp(noise(d), 1200, 4800) * env(len(t), 0.0003, 70) + np.sin(2 * np.pi * 240 * t) * env(len(t), 0.001, 30) * 0.5
def tear(**_):   # a copper sheet ripping off its rivets: a fast crackling rasp that rises, with metallic bends
    d = 1.1; t = tt(d); x = np.zeros(len(t)); k = 0.0
    while k < d * 0.75: i = int(k * SR); c = bp(noise(0.02), 900, 4800) * env(int(0.02 * SR), 0.0003, 20); x[i:i + len(c)] += c * rng.uniform(0.3, 1); k += rng.uniform(0.006, 0.03)
    bend = np.sin(2 * np.pi * np.cumsum(300 + 500 * t / d) / SR) * np.exp(-((t - 0.5) / 0.3) ** 2) * 0.3
    return (x + bend) * np.minimum(1, t / 0.05) * np.exp(-np.maximum(0, t - 0.8) * 8)
def flap(d=2.0, **_):   # a loose sheet flapping away in the wind: thin-metal wobbles that slow and fade
    t = tt(d); rate = 9 - 5 * t / d; ph = 2 * np.pi * np.cumsum(rate) / SR
    wob = np.sin(2 * np.pi * np.cumsum(260 + 120 * np.sin(ph)) / SR) * (0.5 + 0.5 * np.sin(ph)) ** 3
    return (wob * 0.5 + bp(noise(d), 600, 3000) * (0.5 + 0.5 * np.sin(ph)) ** 4 * 0.6) * (1 - t / d) ** 1.3
def harbor(d=6.0, **_):   # open water round an island: slow laps on stone, a breeze, a far ship's horn now and then
    t = tt(d); laps = lp(noise(d), 500) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 3.1) ** 2) + bp(noise(d), 700, 2200) * 0.15 * np.sin(2 * np.pi * t / 4.7) ** 2
    horn = np.zeros(len(t))
    for st in np.arange(2.5, d - 3, 23.0): i = int(st * SR); h = (np.sin(2 * np.pi * 98 * tt(2.4)) + 0.5 * np.sin(2 * np.pi * 196 * tt(2.4))) * np.sin(np.pi * np.linspace(0, 1, int(2.4 * SR))) ** 0.6 * 0.12; horn[i:i + len(h)] += h[:len(horn) - i]
    return (laps + horn) * np.minimum(1, np.minimum(t / 1.0, (d - t) / 1.0))
def ping(**_):   # a rivet popping out of a sheet: a bright snap and a tiny ring as it flies
    d = 0.3; t = tt(d); return bp(noise(d), 2000, 4800) * env(len(t), 0.0002, 90) * 0.8 + np.sin(2 * np.pi * 3300 * t) * np.exp(-t * 35) * 0.35
def zap(d=1.5, **_):   # electric current crackling between iron and copper: irregular soft snaps over a low buzz
    t = tt(d); x = np.zeros(len(t)); k = 0.0
    while k < d - 0.02: i = int(k * SR); c = bp(noise(0.012), 1500, 4800) * env(int(0.012 * SR), 0.0002, 40); x[i:i + len(c)] += c * rng.uniform(0.2, 1); k += rng.exponential(0.05)
    buzz = np.sign(np.sin(2 * np.pi * 120 * t)) * 0.05
    return lp(x + buzz, 4800) * np.minimum(1, np.minimum(t / 0.05, (d - t) / 0.15))
def crumble(d=1.4, **_):   # dry insulation crumbling and pattering down: fine grit and small soft knocks
    t = tt(d); grit = bp(noise(d), 1500, 4500) * (0.4 + 0.6 * rng.random(len(t)) ** 8) * 0.5; x = np.zeros(len(t)); k = 0.0
    while k < d - 0.05: i = int(k * SR); c = lp(noise(0.03), 1200) * env(int(0.03 * SR), 0.001, 25); x[i:i + len(c)] += c * rng.uniform(0.2, 0.8); k += rng.uniform(0.04, 0.15)
    return (grit + x) * np.sin(np.pi * t / d) ** 0.5
def storm(d=4.0, **_):   # a harbor storm: hard wind, rain hiss and a far thunder roll
    t = tt(d); w = wind(d) * 0.8; rain = bp(noise(d), 2500, 4800) * 0.35 * (0.8 + 0.2 * np.sin(2 * np.pi * t / 1.7))
    thunder = lp(noise(d), 120) * np.exp(-((t - d * 0.35) / 0.9) ** 2) * 1.6
    return (w + rain + thunder) * np.minimum(1, np.minimum(t / 0.5, (d - t) / 0.6))
# ---------- a house fire (2026-11-30, the close-the-door Short) ----------
def smokealarm(d=4.0, **_):   # a home smoke alarm sounding the temporal-three pattern (beep 0.5 s, gap 0.5 s, three times, then 1.5 s quiet); the
    t = tt(d); x = np.zeros(len(t))    # piercing 3.1 kHz tone is rounded and kept low in level, so it reads as an alarm without hurting
    one = np.sin(2 * np.pi * 3100 * tt(0.5)) + 0.25 * np.sin(2 * np.pi * 3100 * 3 * tt(0.5)); one = lp(one, 4800)
    one *= np.minimum(1, np.minimum(np.arange(len(one)) / (0.01 * SR), (len(one) - np.arange(len(one))) / (0.01 * SR)))
    for cyc in np.arange(0, d, 4.0):
        for k in range(3):
            i = int((cyc + k * 1.0) * SR); n = min(len(one), len(x) - i)
            if n > 0: x[i:i + n] += one[:n]
    return x * 0.6
def roar(d=4.0, **_):   # a room on fire: a deep turbulent roar with dense crackle and pops, swelling in
    t = tt(d); body = lp(noise(d), 260) * (0.8 + 0.2 * np.sin(2 * np.pi * t * 0.45)) + bp(noise(d), 300, 1400) * 0.35
    pops = (rng.random(len(t)) < 9 / SR).astype(float); crackle = lp(np.convolve(pops, env(int(0.012 * SR), 0.0004, 10), 'same'), 3800) * 2.2
    return (body + crackle) * np.minimum(1, np.minimum(t / 0.8, (d - t) / 0.5))
# ---------- a zipper (2026-11-30, the zipper Short) ----------
def zipper(d=1.0, rate=20, **_):   # a metal zipper running: a fast train of tiny brass clicks (one per tooth) over a cloth rasp
    t = tt(d); x = np.zeros(len(t)); k = 0.0; n = int(0.006 * SR)
    while k < d - 0.01:
        i = int(k * SR); c = bp(noise(0.006), 2500, 6500) * env(n, 0.0002, 60); m = min(len(c), len(x) - i); x[i:i + m] += c[:m] * rng.uniform(0.5, 1)
        k += 1.0 / (max(1.0, float(rate)) * rng.uniform(0.85, 1.15))
    return (x + bp(noise(d), 1200, 4000) * 0.12) * np.minimum(1, np.minimum(t / 0.03, (d - t) / 0.06))
def snick(**_):   # one brass tooth snapping into place: a tiny bright click with a short ring
    d = 0.08; t = tt(d); return bp(noise(d), 3000, 7000) * env(len(t), 0.0002, 80) * 0.7 + np.sin(2 * np.pi * 4200 * t) * np.exp(-t * 60) * 0.25
def rip(d=0.6, **_):   # woven cloth tearing: a crackling rasp of threads snapping, quickening, then stopping
    t = tt(d); x = np.zeros(len(t)); k = 0.0; n = int(0.008 * SR)
    while k < d - 0.01:
        i = int(k * SR); c = bp(noise(0.008), 900, 5000) * env(n, 0.0003, 50); m = min(len(c), len(x) - i); x[i:i + m] += c[:m] * rng.uniform(0.3, 1)
        k += rng.exponential(0.006 + 0.01 * (1 - k / d))
    return lp(x + bp(noise(d), 600, 3000) * 0.15, 6000) * np.minimum(1, np.minimum(t / 0.02, (d - t) / 0.05))
def steam(d=2.0, **_):   # a steady jet of steam from a vent: a smooth broadband hiss that swells in, flutters a little and tails off
    t = tt(d); n = bp(noise(d), 1200, 4800) * 0.8 + bp(noise(d), 400, 1200) * 0.25
    return n * (0.85 + 0.15 * np.sin(2 * np.pi * 9.0 * t + np.sin(2 * np.pi * 1.3 * t))) * np.minimum(1, np.minimum(t / 0.12, (d - t) / 0.35))
def whistle(d=2.0, **_):   # a pressure-cooker whistle: steam forced under the bouncing weight, a breathy shriek wavering in pitch, below 5 kHz
    t = tt(d); f = 2400 + 260 * np.sin(2 * np.pi * 5.5 * t) + 180 * np.sin(2 * np.pi * 1.7 * t) + 300 * np.minimum(1, t / 0.4)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.12
    breath = bp(noise(d), 1500, 4600) * 0.7
    e = np.minimum(1, np.minimum(t / 0.25, (d - t) / 0.4)) * (0.8 + 0.2 * np.abs(np.sin(2 * np.pi * 7.0 * t)))
    return lp(tone * 0.6 + breath, 4800) * e
def rattle(d=1.0, **_):   # the whistle weight jiggling on its pipe: quick, uneven, soft metal taps
    t = tt(d); x = np.zeros(len(t)); k = 0.0; n = int(0.025 * SR); tap = (np.sin(2 * np.pi * 2100 * tt(0.025)) + 0.6 * np.sin(2 * np.pi * 3300 * tt(0.025))) * env(n, 0.0005, 14)
    while k < d - 0.03:
        i = int(k * SR); m = min(n, len(x) - i); x[i:i + m] += tap[:m] * rng.uniform(0.3, 1.0); k += rng.uniform(0.035, 0.09)
    return lp(x, 4500) * np.minimum(1, np.minimum(t / 0.03, (d - t) / 0.08))
FOLEY = dict(wind=wind, gust=gust, crunch=crunch, crawl=crawl, snowthud=snowthud, puff=puff, stab=stab, saw=saw, crack=crack, collapse=collapse, creak=creak, dig=dig, teeth=teeth,
             cloth=cloth, rumble=rumble, strike=strike, ignite=ignite, flame=flame, drip=drip, subdrop=subdrop, icecrack=icecrack,
             river=river, water=water, gush=gush, splash=splash, swim=swim, gasp=gasp, shovel=shovel, rewind=rewind, grind=grind, clank=clank, hydraulic=hydraulic,
             wrench=wrench, spray=spray, squeak=squeak, squelch=squelch, knock=knock, conveyor=conveyor, scrape=scrape, car=car, cough=cough,
             idle=idle, breath=breath, latch=latch, thump=thump, cable=cable, lidup=lidup, cicada=cicada,
             metalcreak=metalcreak, rivet=rivet, tear=tear, flap=flap, harbor=harbor, ping=ping, zap=zap, crumble=crumble, storm=storm,
             smokealarm=smokealarm, roar=roar, zipper=zipper, snick=snick, rip=rip, steam=steam, whistle=whistle, rattle=rattle)
FOLEY_LEVEL = dict(wind=-27, gust=-20, crunch=-17, crawl=-19, snowthud=-13, puff=-19, stab=-14, saw=-18, crack=-13, collapse=-9, creak=-18, dig=-16, teeth=-20,
                   cloth=-21, rumble=-17, strike=-17, ignite=-14, flame=-24, drip=-15, subdrop=-8, icecrack=-21,
                   river=-27, water=-24, gush=-10, splash=-13, swim=-19, gasp=-18, shovel=-15, rewind=-14, grind=-17, clank=-13, hydraulic=-19,
                   wrench=-17, spray=-19, squeak=-20, squelch=-16, knock=-13, conveyor=-21, scrape=-18, car=-17, cough=-17,
                   idle=-19, breath=-21, latch=-12, thump=-12, cable=-20, lidup=-18, cicada=-30,
                   metalcreak=-18, rivet=-15, tear=-11, flap=-17, harbor=-28, ping=-17, zap=-19, crumble=-19, storm=-17,
                   smokealarm=-24, roar=-15, zipper=-16, snick=-20, rip=-14, steam=-19, whistle=-20, rattle=-21)
FX = dict(keys=keys, applause=applause, clink=clink, tick=tick, glassring=glassring, hum=hum, impact=impact, riser=riser, ding=ding, chirp=chirp, chug=chug, stamp=stampit, inhale=inhale, heartbeat=heartbeat, whoosh=whoosh, slide=slide, pop=pop, plop=plop, gulp=gulp, boing=boing, bubbles=bubbles, sizzle=sizzle,
          sparkle=sparkle, thud=thud, slam=slam, tock=tock, zip=zip_, alarm=alarm)
LEVEL = dict(keys=-24, applause=-17, clink=-16, tick=-22, glassring=-20, hum=-24, impact=-10, riser=-17, ding=-17, chirp=-19, chug=-20, stamp=-12, inhale=-15, heartbeat=-8, whoosh=-17, slide=-19, pop=-14, plop=-15, gulp=-11, boing=-15, bubbles=-21, sizzle=-18, sparkle=-17,
             thud=-11, slam=-9, tock=-18, zip=-14, alarm=-17)
FX.update(FOLEY); LEVEL.update(FOLEY_LEVEL)


# ---------- the music bed: soft pad + plucked arpeggio, 100 BPM, I–vi–IV–V ----------
def music_bed():
    bpm = 100; beat = 60 / bpm; bar = beat * 4
    chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
    x = np.zeros(N)
    nb = int(np.ceil(DUR / bar)) + 1
    for b in range(nb):
        ch = chords[b % 4]; st = int(b * bar * SR); n = int(bar * SR)
        if st >= N: break
        t = tt(bar); e = np.minimum(1, t / 0.4) * np.minimum(1, (bar - t) / 0.4)
        pad = sum(np.sin(2 * np.pi * f / 2 * t) + 0.25 * np.sin(2 * np.pi * f * t) for f in ch) * e * 0.10
        x[st:st + n] += pad[:max(0, min(n, N - st))]
        for k in range(8):                                                       # eighth-note pluck arpeggio
            f = ch[[0, 1, 2, 1, 2, 0, 1, 2][k]] * (2 if k % 4 == 2 else 1); ps = st + int(k * beat / 2 * SR); pn = int(0.5 * SR)
            if ps + pn >= N: continue
            pt = tt(0.5); pl = (np.sin(2 * np.pi * f * pt) + 0.35 * np.sin(4 * np.pi * f * pt)) * env(pn, 0.003, 7) * 0.12
            x[ps:ps + pn] += pl
    x = lp(x, 3200)
    fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_bounce():
    """light comedy: oom-pah bass + staccato plucked melody, 118 BPM, major (script.json "music": "bounce")"""
    bpm = 118; beat = 60 / bpm; x = np.zeros(N)
    prog = [(130.8, [261.6, 329.6, 392.0]), (174.6, [261.6, 349.2, 440.0]), (196.0, [246.9, 293.7, 392.0]), (130.8, [261.6, 329.6, 392.0])]
    mel = [0, 2, 1, 2, 0, 1, 2, 1]
    pl = lambda f, d, g: (np.sin(2 * np.pi * f * tt(d)) + 0.4 * np.sin(4 * np.pi * f * tt(d)) + 0.15 * np.sin(6 * np.pi * f * tt(d))) * env(int(d * SR), 0.003, 9) * g
    for k in range(int(DUR / beat) + 1):
        bass, ch = prog[(k // 8) % 4]; i = int(k * beat * SR)
        b = pl(bass if k % 2 == 0 else bass * 1.5, 0.3, 0.35) if k % 2 == 0 else pl(ch[0] / 2 * 1.5, 0.22, 0.18)
        if i + len(b) < N: x[i:i + len(b)] += b
        if k % 2 == 1:
            c = sum(pl(f, 0.16, 0.07) for f in ch)
            if i + len(c) < N: x[i:i + len(c)] += c
        f = ch[mel[k % 8]] * 2; m = pl(f, 0.18, 0.09); j = i + int(beat / 2 * SR) if k % 4 == 3 else i
        if j + len(m) < N and k % 8 not in (3, 7): x[j:j + len(m)] += m
    x = lp(x, 4200); fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_tension():
    """low drone + slow minor pulse, for mysterious / tense explainers (script.json "music": "tension")"""
    t = np.arange(N) / SR; x = np.zeros(N)
    for f, g in [(55, 0.5), (82.4, 0.3), (110, 0.2), (130.8, 0.12)]: x += np.sin(2 * np.pi * f * t + np.sin(t * 0.3) * 0.5) * g
    x *= 0.55 + 0.45 * np.sin(2 * np.pi * t / 8) ** 2
    beat = 60 / 84; ping = lambda f: (np.sin(2 * np.pi * f * tt(1.2)) + 0.3 * np.sin(4 * np.pi * f * tt(1.2))) * env(int(1.2 * SR), 0.01, 5)
    seq = [220.0, 261.6, 196.0, 174.6]
    for k in range(int(DUR / (beat * 2))):
        i = int(k * beat * 2 * SR); pg = ping(seq[(k // 2) % 4]) * 0.35
        if i + len(pg) < N: x[i:i + len(pg)] += pg
    x = lp(x, 2200); fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.8 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_cinematic():   # product-film score: a deep pad, a slow heartbeat pulse and a high shimmer, 80 BPM
    t = np.arange(N) / SR; root = [55.0, 49.0, 43.65, 49.0]; bar = 3.0
    idx = np.minimum((t // bar).astype(int) % 4, 3); f = np.array(root)[idx]
    pad = sum(np.sin(2 * np.pi * f * m * t + m) / m for m in (1, 2, 3, 4.01)) * 0.25
    pad = lp(pad, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * t / 6) ** 2)
    beat = 60 / 80; ph = (t % beat) / beat; pulse = np.sin(2 * np.pi * 60 * t) * np.exp(-ph * 14) * 0.5
    # N samples exactly: noise(N / SR) rounded to N - 1 for some lengths and crashed the mix (2026-11-22)
    shimmer = lp(hp(rng.standard_normal(N), 2500), 4500) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 4)) * 0.05
    x = pad + pulse + shimmer; return x / (np.abs(x).max() + 1e-9)


def music_frost():   # a light plucked bed for snow stories: celesta-like arpeggio over a soft string pad, 96 BPM, D major / B minor
    beat = 60 / 96; bar = beat * 4; x = np.zeros(N)
    prog = [[146.8, 185.0, 220.0, 293.7], [123.5, 146.8, 185.0, 246.9], [98.0, 146.8, 196.0, 246.9], [110.0, 138.6, 164.8, 220.0]]
    for b in range(int(DUR / bar) + 1):
        ch = prog[b % 4]; st = int(b * bar * SR); n = min(int(bar * SR), N - st)
        if n <= 0: break
        t = tt(bar)[:n]; e = np.minimum(1, t / 0.8) * np.minimum(1, (bar - t) / 0.8)
        x[st:st + n] += sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * 5 * t) * 0.002 * f) for f in ch) * e * 0.05
        for k in range(8):
            f = ch[[0, 2, 1, 3, 2, 1, 3, 2][k]] * 4; ps = st + int(k * beat / 2 * SR); pn = int(0.9 * SR)
            if ps + pn >= N: continue
            pt = tt(0.9); x[ps:ps + pn] += (np.sin(2 * np.pi * f * pt) + 0.25 * np.sin(4 * np.pi * f * pt)) * env(pn, 0.002, 6) * (0.09 if k % 2 == 0 else 0.06)
    x = lp(x, 4500); fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade
def music_workshop():   # a light build-montage bed for "built wrong first" stories: walking bass, marimba-like plucks, a soft shaker, 108 BPM, G major
    beat = 60 / 108; x = np.zeros(N); prog = [(98.0, [392.0, 493.9, 587.3]), (130.8, [392.0, 523.3, 659.3]), (110.0, [440.0, 523.3, 659.3]), (146.8, [370.0, 440.0, 587.3])]
    mar = lambda f, d, g: (np.sin(2 * np.pi * f * tt(d)) + 0.25 * np.sin(2 * np.pi * 4 * f * tt(d)) * np.exp(-tt(d) * 30)) * env(int(d * SR), 0.002, 8) * g
    for k in range(int(DUR / beat) + 1):
        root, ch = prog[(k // 8) % 4]; i = int(k * beat * SR)
        b = mar(root * (1, 1.5, 2, 1.5)[k % 4] / 2, 0.35, 0.32)
        if i + len(b) < N: x[i:i + len(b)] += b
        for j, off in enumerate((0, 0.5) if k % 2 == 0 else (0.5,)):
            f = ch[(k + j) % 3] * (2 if (k // 4) % 2 else 1); m = mar(f, 0.3, 0.1); a = i + int(off * beat * SR)
            if a + len(m) < N: x[a:a + len(m)] += m
        for h in range(2):
            a = i + int(h * beat / 2 * SR); sh = bp(noise(0.06), 3000, 6000) * env(int(0.06 * SR), 0.003, 6) * (0.05 if h else 0.03)
            if a + len(sh) < N: x[a:a + len(sh)] += sh
    x = lp(x, 5000); fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade
BEDS = dict(bed=lambda: music_bed(), tension=lambda: music_tension(), bounce=lambda: music_bounce(), cinematic=lambda: music_cinematic(), frost=lambda: music_frost(), workshop=lambda: music_workshop())


def load_audio(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64); return a


# ---------- library sound (2026-11-29) ----------
def sfx_root():
    """where downloaded sound packs live: ~/.faceless-shorts/sfx (FACELESS_SFX overrides, e.g. for tests)"""
    return Path(os.environ.get('FACELESS_SFX', '~/.faceless-shorts/sfx')).expanduser().resolve()

def resolve_sfx(name):
    """a library file by its path under sfx_root() ('sonniss/<pack>/x.wav' or 'sfx:...'); None when it is missing.
    Absolute paths and '..' that leave the library are refused (a script.json is data, not a way to read the disk)."""
    name = str(name)
    if name.startswith('sfx:'): name = name[4:]
    root = sfx_root(); f = (root / name).resolve()
    if Path(name).is_absolute() or root not in f.parents: raise ValueError(f'sound file outside the library ({root}): {name}')
    return f if f.is_file() else None

def file_fx(c):
    """a library recording for a "file" cue: from c['start'] s, trimmed to c['dur'] (looped with a 0.5 s crossfade when
    "loop" is set and the file is shorter), faded in and out by c['fade'] (default 0.05 s; ambience 0.6 s); mono. None
    when the file is missing."""
    f = resolve_sfx(c['file'])
    if f is None: return None
    a = load_audio(f).mean(1); st = int(float(c.get('start', 0)) * SR); a = a[st:]
    if not len(a): return None
    want = int(float(c['dur']) * SR) if c.get('dur') else len(a)
    if want > len(a) and c.get('loop'):
        xf = min(int(0.5 * SR), len(a) // 3); out = a.copy()
        while len(out) < want:
            ramp = np.linspace(0, 1, xf); head = out[:-xf] if xf else out; seam = out[-xf:] * (1 - ramp) + a[:xf] * ramp if xf else np.zeros(0)
            out = np.concatenate([head, seam, a[xf:]])
        a = out
    a = a[:want].copy(); fd = int(float(c.get('fade', 0.6 if c.get('kind') == 'ambience' else 0.05)) * SR); fd = min(fd, len(a) // 2)
    fi = min(int(float(c.get('fade_in', fd / SR)) * SR), len(a) // 2)   # a hit keeps its attack: a short fade in, the fade out as set
    if fi > 0: a[:fi] *= np.linspace(0, 1, fi)
    if fd > 0: a[-fd:] *= np.linspace(1, 0, fd)
    return a

LIBRARY = {k: v for k, v in json.loads(Path(__file__).with_name('sound_library.json').read_text()).items() if not k.startswith('_')}
USE_LIBRARY = True   # main() turns it off for script.json "sound": "synth"
_TAKE = {}           # cue type -> how many of its cues have played (successive cues rotate through the takes)
USED = {'library': 0, 'synth': 0}

def library_fx(c):
    """a real recording for a synth cue type (sound_library.json): the next take, cut to the cue's "dur" (beds loop to it),
    or None when the type has no take, the cue or video asks for the synth, or the file is not downloaded"""
    e = LIBRARY.get(c['type'])
    if not e or not USE_LIBRARY or c.get('synth'): return None
    k = _TAKE.get(c['type'], 0); _TAKE[c['type']] = k + 1; take = e['takes'][k % len(e['takes'])]
    if e.get('loop'): spec = {'dur': float(c.get('dur', 4.0)), 'loop': True, 'kind': 'ambience'}
    else: spec = {'dur': min(float(c['dur']), e['len']) if c.get('dur') else e['len'], 'fade_in': 0.004, 'fade': min(0.15, e['len'] / 3)}
    try: return file_fx({**spec, 'file': take['file'], 'start': take['start']})
    except (ValueError, subprocess.CalledProcessError) as err: print(f"library sound unusable for '{c['type']}' ({err}); playing the synth"); return None

def silence_mask(cues, n):
    """1 everywhere except inside "silence" cues (0, with "fade" ramps, default 0.08 s); music and effects are multiplied by it"""
    m = np.ones(n)
    for c in cues:
        if c.get('type') != 'silence': continue
        a, b = int(c['t'] * SR), int((c['t'] + float(c.get('dur', 1.0))) * SR); fd = max(1, int(float(c.get('fade', 0.08)) * SR))
        a = max(0, min(n, a)); b = max(a, min(n, b)); m[a:b] = 0
        lo = max(0, a - fd); m[lo:a] = np.minimum(m[lo:a], np.linspace(1, 0, a - lo)); hi = min(n, b + fd); m[b:hi] = np.minimum(m[b:hi], np.linspace(0, 1, hi - b))
    return m

def cue_sound(c):
    """(samples, level dB) for one cue, or None to skip it: synth types, "file" library recordings (with a synth fallback)"""
    if c['type'] == 'file':
        x = file_fx(c)
        if x is None:
            fb = c.get('fallback')
            print(f"sound file missing: {c['file']} (library {sfx_root()})" + (f"; playing the synth '{fb}' instead" if fb else '; skipped'))
            if not fb or fb not in FX: return None
            x = FX[fb](**({'d': c['dur']} if c.get('dur') else {})); return lp(x, 5000), LEVEL[fb]
        return x, float(c.get('level', -26 if c.get('kind') == 'ambience' else -16))
    fn = FX.get(c['type'])
    if not fn: print('unknown cue type, skipped:', c['type']); return None
    x = library_fx(c)
    if x is not None: USED['library'] += 1; return x, float(LIBRARY[c['type']].get('level', LEVEL[c['type']]))
    USED['synth'] += 1
    kw = {'d': c['dur']} if c.get('dur') else {}
    if c.get('rate'): kw['rate'] = c['rate']   # the zipper's clicks per second
    return lp(fn(**kw), 5000), LEVEL[c['type']]

def music_track(mus):
    """the music bed for script.json "music": a built-in bed name, a project file, "sfx:<library path>", or
    { "file": ..., "fallback": <bed> }; a missing library track falls back to its bed and says it is a placeholder"""
    spec = mus if isinstance(mus, dict) else {'file': mus}
    name, fb = spec.get('file'), spec.get('fallback')
    if name in BEDS: return BEDS[name](), name
    f = resolve_sfx(name) if str(name).startswith('sfx:') else (P / name if (P / name).is_file() else None)
    if f is None:
        if not fb: raise SystemExit(f'music file not found: {name}')
        print(f'MUSIC PLACEHOLDER: {name} is not in the library ({sfx_root()}); mixing the "{fb}" bed instead'); return BEDS[fb](), f'{fb} (placeholder for {name})'
    a = load_audio(f)[:N]; m = np.zeros(N); m[:len(a)] = a.mean(1); return m / (np.abs(m).max() + 1e-9), str(name)


def main(argv):
    global P, DUR, N, USE_LIBRARY
    P = Path(argv[1] if len(argv) > 1 else '.')
    cj = json.loads((P / 'data/cues.json').read_text()); script = json.loads((P / 'script.json').read_text())
    USE_LIBRARY = script.get('sound') != 'synth'
    DUR = float(cj['duration']); N = int(DUR * SR) + SR // 10
    mix = np.zeros((N, 2)); cues = cj['cues']; quiet = silence_mask(cues, N)
    # voice
    vf = P / 'data/narration.wav'; voice = None
    if vf.exists():
        v = load_audio(vf)[:N]; voice = np.zeros((N, 2)); voice[:len(v)] = v
        rms = np.sqrt(np.mean(voice ** 2) + 1e-12); voice *= db(-19) / rms
        mix += voice
    # music
    mus = script.get('music', 'bed'); label = mus
    if mus and mus != 'none':
        m, label = music_track(mus)
        m = np.stack([m, m], 1) * db(-24 if voice is not None else -20) * float(mus.get('gain', 1) if isinstance(mus, dict) else 1)
        if voice is not None:                                                        # duck under the voice
            lev = np.abs(voice.mean(1)); lev = signal.lfilter([1 - 0.9995], [1, -0.9995], lev); lev /= lev.max() + 1e-9
            m *= (1 - 0.55 * np.clip(lev * 3, 0, 1))[:, None]
        mix += m * quiet[:, None]
    # effects
    for c in cues:
        if c['type'] == 'silence': continue
        got = cue_sound(c)
        if got is None: continue
        x, level = got
        if c.get('lp'): x = lp(x, float(c['lp']))
        x = x * db(level) * c.get('gain', 1.0) / (np.abs(x).max() + 1e-9) * 0.9
        i = int(c['t'] * SR); n = min(len(x), N - i)
        if n > 0 and i >= 0:
            if not c.get('keep'): x = x[:n] * quiet[i:i + n]
            pan = c.get('pan', 0.0); mix[i:i + n, 0] += x[:n] * (1 - max(0, pan)); mix[i:i + n, 1] += x[:n] * (1 + min(0, pan))
    # master: gentle soft-clip, peak -1 dBFS
    mix = np.tanh(mix * 1.2) / 1.2
    mix *= db(-1) / (np.abs(mix).max() + 1e-9)
    wavfile.write(P / 'data/mix.wav', SR, (mix * 32767).astype(np.int16))
    # loudness: YouTube plays everything at about -14 LUFS and only turns LOUDER uploads down, so a quieter mix just plays
    # quieter than the next video (ours measured -15.4 LUFS, 2026-11-22). Two-pass ffmpeg loudnorm to -14 LUFS, true peak -1 dB.
    TARGET = 'I=-14:TP=-1.0:LRA=11'
    meas = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(P / 'data/mix.wav'), '-af', f'loudnorm={TARGET}:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex('{'):meas.rindex('}') + 1])
    tmp = P / 'data/mix.norm.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(P / 'data/mix.wav'), '-af', f"loudnorm={TARGET}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true",
                    '-ar', str(SR), '-c:a', 'pcm_s16le', str(tmp)], check=True)
    tmp.replace(P / 'data/mix.wav')
    print(f"data/mix.wav: {DUR:.2f} s · voice: {'yes' if voice is not None else 'NO (captions-only)'} · music: {label} · {len(cues)} cues ({USED['library']} real recordings, {USED['synth']} synth) · loudness {float(m['input_i']):.1f} -> -14 LUFS")


if __name__ == '__main__':
    main(sys.argv)
