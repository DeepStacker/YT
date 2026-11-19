"""Regression tests for the pipeline's checkers (no voice, no browser; a few seconds).

  SKILL/scripts/py -m unittest discover -s SKILL/tests -v

Each test pins a bug that reached a real video (dates in the names' docstrings). Run after changing voice.py,
qa_voice.py, engage.py, estimate.py, clean.py or cut_short.py.
"""
import copy, json, subprocess, sys, tempfile, unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SKILL / 'scripts'))
import numpy as np   # noqa: E402
import voice          # noqa: E402
from qa_voice import tokens   # noqa: E402

PY = [sys.executable, '-I']


def heard(text_with_times):
    return [[w, i * 0.3, i * 0.3 + 0.25] for i, w in enumerate(text_with_times.split())]


class TakeChecker(unittest.TestCase):
    x = np.zeros(int(voice.SR * 8))

    def ok(self, script, whisper):
        return voice.clean_take(self.x, script, heard(whisper)) is not None

    def test_number_with_and(self):
        """2026-11-20: 'two hundred AND ninety seven billion' vs '$297 billion' was retaken 4 times"""
        self.assertTrue(self.ok("Last year, Costco's sales were about two hundred and ninety seven billion dollars.", "Last year, Costco's sales were about $297 billion."))

    def test_decimal_point(self):
        """2026-11-20: 'eleven POINT seven' vs '11.7'"""
        self.assertTrue(self.ok('Its operating profit was about eleven point seven billion.', 'Its operating profit was about 11.7 billion.'))

    def test_million_dollars(self):
        """2026-11-18: '$25 million' vs 'twenty five million dollars'"""
        self.assertTrue(self.ok('It sent twenty five million dollars.', 'It sent $25 million.'))

    def test_missing_last_words_is_retaken(self):
        self.assertFalse(self.ok('Then he posts ninety clips of the game.', 'Then he posts ninety clips'))

    def test_wrong_first_word_is_retaken(self):
        self.assertFalse(self.ok('Studies found prices rise faster.', 'Rabbits found prices rise faster.'))


class VoiceQA(unittest.TestCase):
    def test_percent_and_cents_match(self):
        """2026-11-20: '65%' and '$0.59' flagged as missing 'percent' / 'cents'"""
        self.assertEqual(tokens('about sixty five percent of sales'), tokens('about 65% of sales'))
        self.assertEqual(tokens('about fifty nine cents of each dollar'), tokens('about $0.59 of each dollar'))

    def test_wrong_word_is_visible(self):
        """2026-11-20: 'Studies' was spoken as 'Companies' and nothing flagged it"""
        self.assertNotEqual(tokens('Several studies found'), tokens('Several companies found'))


def short_script(**over):
    S = {"style": "inside-out", "look": "bold", "engine": "emotion", "lead": 0.2, "gap": 0.2,
         "strategy": {k: 'x' for k in ('audience', 'search', 'hook_number', 'why_views', 'earning', 'next')},
         "lines": [
             {"text": "You spend fifty dollars on gas.", "hook": True, "beat": "surprise", "scene": {"type": "punch", "lines": ["$50"]}},
             {"text": "The station keeps about two of it for you.", "beat": "shock", "scene": {"type": "pump", "total": 50, "gallons": 15}},
             {"text": "Would you have guessed that? Tell me in the comments.", "cta": "mid", "scene": {"type": "grid100", "n": 4}},
             {"text": "The rest goes to oil, trucks and taxes, not to them.", "beat": "awe", "scene": {"type": "split", "items": [{"label": "Oil"}]}},
             {"text": "Subscribe for more.", "cta": "end", "scene": {"type": "store", "items": [{"icon": "coffee", "label": "Coffee"}]}}]}
    S.update(over); return S


def engage(S):
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / 'script.json').write_text(json.dumps(S))
        p = subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), d, '--estimate'], capture_output=True, text=True, cwd=SKILL / 'scripts')
        return p.stdout


class EngageGates(unittest.TestCase):
    def test_good_short_passes(self):
        self.assertIn('ENGAGE OK', engage(short_script()))

    def test_missing_strategy_fails(self):
        """2026-11-19 owner's rule: every video plans for views and earnings"""
        out = engage(short_script(strategy={}))
        self.assertIn('FAIL strategy', out)

    def test_text_only_run_fails(self):
        S = short_script();
        for ln in S['lines'][1:4]: ln['scene'] = {"type": "card", "title": "x"}
        self.assertIn('text-only scenes in a row', engage(S).split('ENGAGE')[0].split('FAIL')[-1])

    def test_short_wide_video_fails(self):
        """2026-11-20 owner's rule: long videos run 8+ minutes"""
        out = engage(short_script(format='wide', chapters=[{"title": "a", "line": 0}]))
        self.assertIn('FAIL long video length', out)
        self.assertIn('FAIL story', out)


class Uniqueness(unittest.TestCase):
    def test_near_copy_hook_fails(self):
        """2026-11-20: the Costco Short reused the long video's opening sentence (repetitive-content risk)"""
        with tempfile.TemporaryDirectory() as d:
            for n, hook in (('a', 'About half of Costco profit is not from what it sells.'), ('b', 'Half of Costco profit is not from what it sells.')):
                S = short_script(title=f'Video {n} title one'); S['lines'][0]['text'] = hook
                (Path(d) / n).mkdir(); (Path(d) / n / 'script.json').write_text(json.dumps(S))
            out = subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), str(Path(d) / 'b'), '--estimate'], capture_output=True, text=True).stdout
            self.assertIn('FAIL unique', out)


class CutShort(unittest.TestCase):
    def test_cut_writes_a_standalone_short(self):
        with tempfile.TemporaryDirectory() as d:
            L = Path(d) / 'long'; (L / 'src').mkdir(parents=True); (L / 'src/shots.js').write_text('//')
            S = short_script(format='wide', title='Long one'); S['lines'][1]['short'] = 'a'; S['lines'][3]['short'] = 'a'; S['lines'][3]['short_order'] = -1
            (L / 'script.json').write_text(json.dumps(S))
            subprocess.run(PY + [str(SKILL / 'scripts/cut_short.py'), str(L), 'a', str(Path(d) / 'short')], check=True, capture_output=True)
            T = json.loads((Path(d) / 'short/script.json').read_text())
            self.assertTrue(T['lines'][0]['hook']); self.assertTrue(T['lines'][0]['text'].startswith('The rest'))   # short_order put first
            self.assertNotIn('format', T); self.assertEqual(sum(1 for l in T['lines'] if l.get('cta')), 2)
            r = subprocess.run(PY + [str(SKILL / 'scripts/cut_short.py'), str(L), 'a', str(Path(d) / 'short')], capture_output=True, text=True)
            self.assertNotEqual(r.returncode, 0)   # never overwrites a project


class Clean(unittest.TestCase):
    def test_dry_run_touches_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            v = Path(d) / 'vid'; (v / 'data/voice-cache').mkdir(parents=True); (v / 'script.json').write_text('{}')
            (v / 'data/narration.wav').write_bytes(b'x' * 1000)
            subprocess.run(PY + [str(SKILL / 'scripts/clean.py'), str(v)], check=True, capture_output=True)
            self.assertTrue((v / 'data/narration.wav').exists())
            subprocess.run(PY + [str(SKILL / 'scripts/clean.py'), str(v), '--apply'], check=True, capture_output=True)
            self.assertFalse((v / 'data/narration.wav').exists()); self.assertTrue((v / 'script.json').exists())


if __name__ == '__main__':
    unittest.main()
