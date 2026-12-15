"""The reel's music bed, synthesised here with numpy (no samples, no library tracks): data/music.wav.

  python3 music.py            (from this folder; run after voice.py, reads data/lines.json for the length)

A 120 BPM promo groove in C major (C-G-Am-F, one chord per 2 s bar), built on the reel's beat grid so the picture cuts
(src/main.js, all on 0.5 s beats) land on kicks:
  0-4 s      intro: a pad swelling under the logo build, a filtered arpeggio opening up
  4-21.5 s   groove: four-on-the-floor kick, soft clap on 2 and 4, pumping bass, arpeggio, shaker, pad
  21.5-36.5  "how it works": half-time kick, no clap, lighter bass, so the narration sits on top
  36.5-41.5  groove again for the finale
  41.5-end   end card: one big chord that rings out, a slow arpeggio tail, faded over the last 1.5 s
Sounds follow mix.py's rules: soft, rounded, nothing above ~6 kHz. script.json "music" points tools/mix.py at the file.
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile

SKILL = Path(__file__).resolve().parents[3] / '.agents/skills/faceless-shorts'
sys.path.insert(0, str(SKILL / 'tools'))
import mix as M  # noqa: E402  (the shared synthesis helpers: lp, hp, bp, env, tt, noise)

SR = M.SR
BPM = 120; BEAT = 60 / BPM; BAR = 4 * BEAT
DROP, CALM, FINALE, END = 4.0, 21.5, 36.5, 41.5
CHORDS = [(130.81, [261.63, 329.63, 392.00]), (98.00, [246.94, 293.66, 392.00]),
          (110.00, [261.63, 329.63, 440.00]), (87.31, [261.63, 349.23, 440.00])]   # C, G, Am, F (bass root, triad)


def main():
    dur = json.loads(Path('data/lines.json').read_text())['duration']
    n = int(dur * SR) + SR // 10; t = np.arange(n) / SR
    x = np.zeros(n)
    def add(sig, at, g=1.0):
        i = int(at * SR); m = min(len(sig), n - i)
        if m > 0 and i >= 0: x[i:i + m] += sig[:m] * g
    section = lambda s: 'intro' if s < DROP else 'groove' if s < CALM else 'calm' if s < FINALE else 'groove' if s < END else 'outro'

    # kicks, and the sidechain they drive (pad and bass duck on every kick: the "pump" of a modern promo bed)
    kicks = [k * BEAT for k in range(int(dur / BEAT) + 1)
             if section(k * BEAT) == 'groove' or (section(k * BEAT) == 'calm' and k % 2 == 0)]
    side = np.ones(n)
    for k in kicks:
        i = int(k * SR); m = min(int(0.35 * SR), n - i)
        if m > 0: side[i:i + m] = np.minimum(side[i:i + m], 1 - 0.6 * np.exp(-np.arange(m) / SR / 0.11))
    kick_len = 0.32; kt = M.tt(kick_len)
    kick = np.sin(2 * np.pi * np.cumsum(45 + 95 * np.exp(-kt * 28)) / SR) * M.env(len(kt), 0.002, 6)
    for k in kicks: add(kick, k, 0.9)

    # clap on beats 2 and 4 of the groove: band-passed noise in three quick layers
    for k in range(int(dur / BEAT) + 1):
        s = k * BEAT
        if section(s) == 'groove' and k % 2 == 1:
            for d in (0, 0.008, 0.017): add(M.bp(M.noise(0.16), 900, 4200) * M.env(int(0.16 * SR), 0.001, 9), s + d, 0.09)

    # shaker on the off-beats (soft, band-limited)
    for k in range(int(dur / (BEAT / 2)) + 1):
        s = k * BEAT / 2
        if section(s) in ('groove', 'calm'):
            add(M.bp(M.noise(0.07), 3000, 6000) * M.env(int(0.07 * SR), 0.004, 7), s, 0.05 if k % 2 else 0.025)

    # bass: eighth notes (octave jumps) in the groove, held notes in the calm part, one long note at the end
    def bass_note(f, d, g):
        bt = M.tt(d); w = sum(np.sin(2 * np.pi * f * h * bt) / h for h in (1, 2, 3, 4)) * M.env(len(bt), 0.004, 3)
        return M.lp(w, 900) * g
    for b in range(int(dur / BAR) + 1):
        root, _ = CHORDS[b % 4]; s0 = b * BAR
        for e in range(8):
            s = s0 + e * BEAT / 2; sec = section(s)
            if sec == 'groove': add(bass_note(root * (2 if e % 2 else 1), BEAT / 2, 0.32), s)
            elif sec == 'calm' and e % 4 == 0: add(bass_note(root, BEAT * 2, 0.26), s)
    add(bass_note(CHORDS[0][0] / 2, 4.0, 0.45), END)

    # pad: the chord, detuned and low-passed; it swells in the intro and blooms on the end card
    pad = np.zeros(n)
    for b in range(int(dur / BAR) + 1):
        _, ch = CHORDS[b % 4] if b * BAR < END else CHORDS[0]; s0 = b * BAR; i = int(s0 * SR); m = min(int(BAR * SR), n - i)
        if m <= 0: break
        pt = M.tt(BAR)[:m]; e = np.minimum(1, pt / 0.25) * np.minimum(1, (BAR - pt) / 0.25)
        pad[i:i + m] += sum(np.sin(2 * np.pi * f * pt) + np.sin(2 * np.pi * f * 1.004 * pt) + 0.4 * np.sin(2 * np.pi * f / 2 * pt) for f in ch) * e
    pad = M.lp(pad, 1800) * 0.05
    swell = np.where(t < DROP, 0.35 + 0.65 * np.clip(t / DROP, 0, 1) ** 2, 1.0)
    swell = np.where(t >= END, 1.6 * np.exp(-(t - END) / 3.5) + 0.35, swell)
    x += pad * swell * side

    # arpeggio: plucked triad notes, eighths (sixteenths in the finale); filtered closed in the intro
    order = [0, 1, 2, 1, 2, 0, 1, 2]
    def pluck(f, d=0.35):
        pt = M.tt(d); return (np.sin(2 * np.pi * f * pt) + 0.35 * np.sin(4 * np.pi * f * pt) + 0.12 * np.sin(6 * np.pi * f * pt)) * M.env(len(pt), 0.002, 9)
    step = BEAT / 2
    for k in range(int(dur / (step / 2)) + 1):
        s = k * step / 2; sec = section(s)
        if k % 2 and not (FINALE <= s < END): continue   # sixteenths only in the finale
        if sec == 'outro' and (s > END + 3.0 or k % 4): continue
        b = int(s / BAR); _, ch = CHORDS[b % 4] if s < END else CHORDS[0]
        f = ch[order[(k // (1 if FINALE <= s < END else 2)) % 8]] * 2
        add(pluck(f), s, 0.10 if sec != 'calm' else 0.075)
    intro_open = np.where(t < DROP, np.clip(t / DROP, 0, 1), 1.0)

    # tame the very top and fade out; normalised to peak 1 (mix.py sets the level and ducks it under the voice)
    x = M.lp(x, 6000)
    i0 = int(DROP * SR); x[:i0] = M.lp(x[:i0], 700) * 0.6 + x[:i0] * 0.4 * intro_open[:i0]   # the intro opens up into the drop
    fo = int(1.5 * SR); x[-fo:] *= np.linspace(1, 0, fo)
    x /= np.abs(x).max() + 1e-9
    Path('data').mkdir(exist_ok=True)
    wavfile.write('data/music.wav', SR, (np.stack([x, x], 1) * 32767 * 0.95).astype(np.int16))
    print(f'data/music.wav: {dur:.2f} s, {BPM} BPM, drop at {DROP} s, calm {CALM}-{FINALE} s, end card from {END} s')


if __name__ == '__main__':
    main()
