"""tools/mix.py: library sound (2026-11-29, AGENTS.md Core Principle 1 "Library sound"): "file" cues read recordings from
~/.faceless-shorts/sfx (FACELESS_SFX here), never from outside it; a missing pack falls back to a synth sound so a video
still mixes; "silence" drops music and effects for the climax; "sfx:" music is a placeholder bed until downloaded.

  SKILL/scripts/py -m unittest discover -s SKILL/tests -v
"""
import importlib.util, json, os, shutil, subprocess, tempfile, unittest
from pathlib import Path

import numpy as np
from scipy.io import wavfile

SKILL = Path(__file__).resolve().parents[1]


def load_mix():
    sp = importlib.util.spec_from_file_location('mix_under_test', SKILL / 'tools/mix.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m


class LibrarySound(unittest.TestCase):
    def setUp(self):
        self.mix = load_mix(); self.tmp = Path(tempfile.mkdtemp()); self.root = self.tmp / 'sfx'; (self.root / 'sonniss/pack').mkdir(parents=True)
        self.old = os.environ.get('FACELESS_SFX'); os.environ['FACELESS_SFX'] = str(self.root)
        t = np.arange(int(0.5 * 48000)) / 48000   # a half-second 440 Hz tone, the "recording"
        wavfile.write(self.root / 'sonniss/pack/tone.wav', 48000, (np.sin(2 * np.pi * 440 * t) * 0.5 * 32767).astype(np.int16))

    def tearDown(self):
        if self.old is None: os.environ.pop('FACELESS_SFX', None)
        else: os.environ['FACELESS_SFX'] = self.old
        shutil.rmtree(self.tmp)

    def test_resolves_inside_the_library_only(self):
        m = self.mix
        self.assertEqual(m.resolve_sfx('sonniss/pack/tone.wav'), (self.root / 'sonniss/pack/tone.wav').resolve())
        self.assertEqual(m.resolve_sfx('sfx:sonniss/pack/tone.wav'), (self.root / 'sonniss/pack/tone.wav').resolve())
        self.assertIsNone(m.resolve_sfx('sonniss/pack/missing.wav'))
        for bad in ('../outside.wav', '/etc/hosts', 'sonniss/../../x.wav'):
            with self.assertRaises(ValueError, msg=bad): m.resolve_sfx(bad)

    def test_trim_loop_and_fade(self):
        m = self.mix
        short = m.file_fx({'file': 'sonniss/pack/tone.wav', 'dur': 0.2}); self.assertEqual(len(short), int(0.2 * m.SR))
        self.assertLess(abs(short[0]), 1e-3, 'faded in'); self.assertLess(abs(short[-1]), 1e-3, 'faded out')
        looped = m.file_fx({'file': 'sonniss/pack/tone.wav', 'dur': 1.6, 'loop': True}); self.assertEqual(len(looped), int(1.6 * m.SR))
        self.assertGreater(np.abs(looped[int(1.2 * m.SR):int(1.3 * m.SR)]).max(), 0.3, 'the loop keeps playing past the file length')
        once = m.file_fx({'file': 'sonniss/pack/tone.wav', 'dur': 1.6}); self.assertEqual(len(once), int(0.5 * m.SR), 'without loop a short file just ends')

    def test_missing_file_plays_the_fallback(self):
        m = self.mix
        x, level = m.cue_sound({'type': 'file', 'file': 'sonniss/none/wind.wav', 'dur': 1.0, 'fallback': 'wind'})
        self.assertEqual(level, m.LEVEL['wind']); self.assertGreater(np.abs(x).max(), 0)
        self.assertIsNone(m.cue_sound({'type': 'file', 'file': 'sonniss/none/x.wav'}))
        x, level = m.cue_sound({'type': 'file', 'file': 'sonniss/pack/tone.wav', 'kind': 'ambience'}); self.assertEqual(level, -26)

    def test_synth_types_play_real_takes_by_default(self):
        """sound_library.json (2026-12-06): a mapped cue type plays a cut take of a recording, the next cue of that type the
        next take; "synth": true, script.json "sound": "synth" or a missing file keep the synth"""
        m = self.mix; tone = 'sonniss/pack/tone.wav'
        m.LIBRARY = {'thud': {'takes': [{'file': tone, 'start': 0.0}, {'file': tone, 'start': 0.3}], 'len': 0.25},
                     'wind': {'takes': [{'file': tone, 'start': 0.0}], 'len': 60, 'loop': True, 'level': -30},
                     'slam': {'takes': [{'file': 'sonniss/none/slam.wav', 'start': 0.0}], 'len': 1.0}}
        a, level = m.cue_sound({'type': 'thud'}); self.assertEqual(len(a), int(0.25 * m.SR)); self.assertEqual(level, m.LEVEL['thud'])
        b, _ = m.cue_sound({'type': 'thud'}); self.assertEqual(len(b), int(0.2 * m.SR), 'the second take starts at 0.3 s of a 0.5 s file')
        w, level = m.cue_sound({'type': 'wind', 'dur': 1.5}); self.assertEqual(len(w), int(1.5 * m.SR), 'a bed loops to the cue'); self.assertEqual(level, -30)
        synth = len(m.FX['thud']())
        self.assertEqual(len(m.cue_sound({'type': 'thud', 'synth': True})[0]), synth)
        self.assertGreater(np.abs(m.cue_sound({'type': 'slam'})[0]).max(), 0, 'a missing file plays the synth')
        m.USE_LIBRARY = False; self.assertEqual(len(m.cue_sound({'type': 'thud'})[0]), synth)

    def test_the_shipped_sound_map_is_valid(self):
        m = load_mix()
        for k, e in m.LIBRARY.items():
            self.assertIn(k, m.FX, f'{k} must be a synth cue type (its fallback)')
            self.assertTrue(e['takes'] and e['len'] > 0, k)
            for t in e['takes']: self.assertTrue(t['file'].startswith('sonniss/') and t['start'] >= 0, k)

    def test_silence_mask(self):
        m = self.mix; n = 3 * m.SR
        q = m.silence_mask([{'t': 1.0, 'type': 'silence', 'dur': 0.5, 'fade': 0.1}, {'t': 0.1, 'type': 'thud'}], n)
        self.assertEqual(q[int(1.2 * m.SR)], 0); self.assertEqual(q[int(0.5 * m.SR)], 1); self.assertEqual(q[int(2.0 * m.SR)], 1)
        self.assertTrue(0 < q[int(0.95 * m.SR)] < 1, 'fades into the silence')

    def test_every_foley_sound_renders(self):
        m = self.mix
        for name, fn in m.FOLEY.items():
            x = fn(**({'d': 1.5} if name in ('wind', 'flame', 'creak', 'teeth', 'rumble', 'icecrack', 'river', 'water', 'gush', 'rewind', 'grind', 'hydraulic', 'spray', 'squelch', 'conveyor', 'steam', 'whistle', 'rattle') else {}))
            self.assertTrue(x.ndim == 1 and len(x) > 0 and np.isfinite(x).all() and np.abs(x).max() > 0, name)
            self.assertIn(name, m.LEVEL)

    def test_metal_and_harbor_beds_take_their_duration(self):
        """2026-11-30 (Statue of Liberty Short): the bed-like metal and harbor cues last exactly as long as asked"""
        m = self.mix
        for name in ('metalcreak', 'flap', 'harbor', 'zap', 'crumble', 'storm'):
            x = m.FOLEY[name](d=2.5)
            self.assertEqual(len(x), int(2.5 * m.SR), name); self.assertTrue(np.isfinite(x).all() and np.abs(x).max() > 0, name)

    def test_house_fire_sounds(self):
        """2026-11-30 (close-the-door Short): the smoke alarm beeps three times then rests (temporal-three), the roar fills its duration"""
        m = self.mix; x = m.FOLEY['smokealarm'](d=4.0); self.assertEqual(len(x), int(4.0 * m.SR))
        on = lambda a, b: np.abs(x[int(a * m.SR):int(b * m.SR)]).max()
        self.assertGreater(on(0.1, 0.4), 0.1); self.assertLess(on(0.6, 0.9), 1e-6); self.assertGreater(on(2.1, 2.4), 0.1); self.assertLess(on(2.6, 3.9), 1e-6)
        r = m.FOLEY['roar'](d=2.0); self.assertEqual(len(r), int(2.0 * m.SR)); self.assertTrue(np.isfinite(r).all() and np.abs(r).max() > 0)

    def test_zipper_sounds(self):
        """2026-11-30 (zipper Short): the zipper lasts its duration and clicks faster at a higher rate; snick and rip render"""
        m = self.mix
        x = m.FOLEY['zipper'](d=1.0, rate=10); y = m.FOLEY['zipper'](d=1.0, rate=40)
        self.assertEqual(len(x), m.SR); self.assertEqual(len(y), m.SR)
        clicks = lambda a: int(((np.abs(a[1:]) > 0.25 * np.abs(a).max()) & (np.abs(a[:-1]) <= 0.25 * np.abs(a).max())).sum())
        self.assertGreater(clicks(y), clicks(x))
        for name, kw in (('snick', {}), ('rip', {'d': 0.6})):
            a = m.FOLEY[name](**kw); self.assertTrue(np.isfinite(a).all() and np.abs(a).max() > 0, name); self.assertIn(name, m.LEVEL)
        a, lvl = m.cue_sound({'type': 'zipper', 'dur': 0.5, 'rate': 30}); self.assertEqual(len(a), int(0.5 * m.SR))

    def test_kitchen_sounds(self):
        """2026-12-06 (pressure-cooker Short): steam, the cooker whistle and the weight's rattle last their duration, stay finite,
        and keep under the 5 kHz rule (the whistle's tone sits near 2.4-3 kHz)"""
        m = self.mix
        for name in ('steam', 'whistle', 'rattle'):
            x = m.FOLEY[name](d=1.2); self.assertEqual(len(x), int(1.2 * m.SR), name)
            self.assertTrue(np.isfinite(x).all() and np.abs(x).max() > 0, name); self.assertIn(name, m.LEVEL)
        w = m.FOLEY['whistle'](d=1.2); spec = np.abs(np.fft.rfft(w)); f = np.fft.rfftfreq(len(w), 1 / m.SR)
        self.assertTrue(2000 < f[spec.argmax()] < 3600)

    def test_every_music_bed_renders(self):
        """each built-in bed (script.json "music") makes the film's length of finite, non-silent audio"""
        m = self.mix; m.DUR = 3.0; m.N = int(m.DUR * m.SR) + m.SR // 10
        for name, fn in m.BEDS.items():
            x = fn(); self.assertEqual(len(x), m.N, name); self.assertTrue(np.isfinite(x).all() and np.abs(x).max() > 0, name)

    @unittest.skipUnless(shutil.which('ffmpeg'), 'needs ffmpeg')
    def test_mix_with_placeholder_music_and_silence(self):
        """a whole mix: a library foley cue, a missing ambience (fallback), "sfx:" music not yet downloaded (placeholder
        bed), a silence that empties the music; it writes data/mix.wav and says the music is a placeholder"""
        P = self.tmp / 'proj'; (P / 'data').mkdir(parents=True)
        (P / 'script.json').write_text(json.dumps({'music': {'file': 'sfx:youtube/not-yet.mp3', 'fallback': 'frost'}}))
        cues = [{'t': 0.1, 'type': 'file', 'file': 'sonniss/pack/tone.wav', 'kind': 'foley'}, {'t': 0.0, 'type': 'file', 'file': 'sonniss/x/wind.wav', 'kind': 'ambience', 'dur': 2.5, 'fallback': 'wind'},
                {'t': 1.2, 'type': 'silence', 'dur': 0.6}, {'t': 1.4, 'type': 'drip', 'keep': True}]
        (P / 'data/cues.json').write_text(json.dumps({'duration': 3.0, 'cues': cues}))
        r = subprocess.run([str(SKILL / 'scripts/py'), str(SKILL / 'tools/mix.py'), str(P)], capture_output=True, text=True, env={**os.environ, 'FACELESS_SFX': str(self.root)})
        self.assertEqual(r.returncode, 0, r.stderr); self.assertIn('MUSIC PLACEHOLDER', r.stdout); self.assertIn('frost (placeholder', r.stdout)
        sr, a = wavfile.read(P / 'data/mix.wav'); self.assertEqual(sr, 48000); self.assertGreater(len(a), int(2.9 * sr))


if __name__ == '__main__':
    unittest.main()
