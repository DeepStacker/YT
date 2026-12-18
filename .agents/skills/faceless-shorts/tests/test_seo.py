"""Tests for scripts/seo.py (offline: a fixed autocomplete fixture, no network, no deliver run)."""
import contextlib, io, json, sys, tempfile, unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SKILL / 'scripts'))
import seo   # noqa: E402

FIXTURE = {
    'why is my electric bill so high': ['why is my electric bill so high', 'why is my electric bill so high this month', 'why is my phone not charging'],
    'pjm capacity auction': ['pjm capacity market', 'pjm capacity auction'],
    'data centers electricity': ['data centers electricity bills', 'data centers electricity usage'],
}
NARRATION = ('Why is my electric bill so high? A capacity auction run by PJM made the price jump from $28.92 to $269.92. '
             'The auction is a market where power plants are paid to be ready. Data centers electricity demand is why the auction price rose, '
             'and that cost reaches every electric bill. Data centers now ask for more electricity than the grid planned for.')


def project(short=False, upload=None, series='ai-unmasked'):
    root = Path(tempfile.mkdtemp())
    (root / 'channel').mkdir(); (root / 'videos/v/data').mkdir(parents=True)
    (root / 'channel/series.json').write_text(json.dumps({'channel': {'handle': '@PeeltheStack'}, 'series': {
        'ai-unmasked': {'playlist': 'AI, Unmasked: What It Really Does', 'hashtags': '#AI #tech'}}}))
    S = {'title': 'Why Your Electric Bill Is So High' + (' #shorts' if short else ''), 'series': series, 'lang': 'en-us',
         'format': 'vertical' if short else 'wide', 'strategy': {'search': 'why is my electric bill so high; pjm capacity auction; data centers electricity'},
         'lines': [{'text': NARRATION}], 'chapters': [{'title': 'Your bill', 'line': 0}, {'title': 'The auction', 'line': 0}, {'title': 'Data centers', 'line': 0}],
         'upload': upload or {'intro': 'Why is my electric bill so high? One capacity auction explains it.'}}
    p = root / 'videos/v'; (p / 'script.json').write_text(json.dumps(S))
    (p / 'data/seo-cache.json').write_text(json.dumps(FIXTURE))
    return p


def quiet_run(*a, **k):
    with contextlib.redirect_stdout(io.StringIO()): return seo.run(*a, **k)


def no_network(q): raise AssertionError('network used')


class Hashtags(unittest.TestCase):
    def test_cap_at_fifteen_unique_valid(self):
        many = ' '.join(f'#Tag{chr(97 + i)}' for i in range(20)) + ' #taga #bad-tag #123'
        out = seo.cap_hashtags(many)
        self.assertEqual(len(out), 15); self.assertEqual(len(set(h.lower() for h in out)), 15)
        self.assertNotIn('#bad-tag', out); self.assertNotIn('#123', out)

    def test_question_search_drops_its_trailing_verb(self):
        # "how do undersea internet cables work" once gave #CablesWork (2026-11-28)
        ph = 'how do undersea internet cables work'
        out = seo.topic_hashtags([], '#Internet', '#PeelTheStack', ph, [], {'q': [ph]}, seo.stems('undersea internet cables work'))
        self.assertIn('#InternetCables', out); self.assertNotIn('#CablesWork', out)

    def test_run_gives_three_to_five_broad_topic_brand(self):
        p = project(); quiet_run(p, offline=True, fetch=no_network, deliver=False)
        h = json.loads((p / 'script.json').read_text())['upload']['hashtags'].split()
        self.assertTrue(3 <= len(h) <= 5); self.assertEqual(h[0], '#AI'); self.assertEqual(h[2], '#AIUnmasked')

    def test_locked_seo_keeps_the_builders_hashtags(self):
        """2026-12-19: three producers in a row saw seo.py rewrite their hand-set hashtags although upload.seo was locked"""
        up = {'intro': 'Why is my electric bill so high? One capacity auction explains it.', 'hashtags': '#Matka #Science #Hindi',
              'seo': {'locked': True, 'primary': 'why is my electric bill so high', 'secondary': [], 'questions': [], 'faq': [], 'in_video': ''}}
        p = project(upload=up); quiet_run(p, offline=True, fetch=no_network, deliver=False)
        self.assertEqual(json.loads((p / 'script.json').read_text())['upload']['hashtags'], '#Matka #Science #Hindi')

    def test_short_keeps_shorts_tag_somewhere(self):
        p = project(short=True, upload={'intro': 'Why is my electric bill so high? An auction.'}); quiet_run(p, offline=True, fetch=no_network, deliver=False)
        S = json.loads((p / 'script.json').read_text())
        self.assertIn('#shorts', (S['title'] + ' ' + S['upload']['hashtags']).lower())
        self.assertTrue(3 <= len(S['upload']['seo']['reels_hashtags']) <= 5)


class Tags(unittest.TestCase):
    def test_tag_length_within_youtube_limit(self):
        long = [f'a fairly long keyword phrase number {i} for testing' for i in range(30)]
        tags = seo.build_tags('main phrase', long, long, 'Peel the Stack', 'AI, Unmasked', [])
        self.assertLessEqual(len(tags), 15); self.assertLessEqual(seo.tag_chars(tags), 500); self.assertEqual(tags[0], 'main phrase')
        self.assertIn('Peel the Stack', tags)

    def test_run_tags(self):
        p = project(); quiet_run(p, offline=True, fetch=no_network, deliver=False)
        U = json.loads((p / 'script.json').read_text())['upload']
        self.assertEqual(U['tags'][0], U['seo']['primary']); self.assertLessEqual(seo.tag_chars(U['tags']), 500)


class Keywords(unittest.TestCase):
    def test_primary_is_covered_most_suggested_and_offline_works(self):
        p = project(); warns = quiet_run(p, offline=True, fetch=no_network, deliver=False)
        seo_ = json.loads((p / 'script.json').read_text())['upload']['seo']
        self.assertEqual(seo_['primary'], 'why is my electric bill so high')
        self.assertNotIn('why is my phone not charging', seo_['questions'] + seo_['secondary'])   # the video never says it
        self.assertFalse(any('localization' in w for w in warns))   # no translated titles asked for (2026-12-03: wrong-audience leak)

    def test_faq_answers_come_from_the_narration(self):
        p = project(); quiet_run(p, offline=True, fetch=no_network, deliver=False)
        for f in json.loads((p / 'script.json').read_text())['upload']['seo']['faq']: self.assertIn(f['a'].rstrip('.'), NARRATION)

    def test_parse_suggestions(self):
        self.assertEqual(seo.parse_suggestions('["q", ["a b", "c d"]]'), ['a b', 'c d']); self.assertEqual(seo.parse_suggestions('<html>'), [])


class Opening(unittest.TestCase):
    def test_opening_skips_links_and_cuts_to_150(self):
        d = '▶ Full video: x: https://youtu.be/a\n\n' + 'Why is my electric bill so high? ' * 10
        o = seo.description_opening(d); self.assertEqual(len(o), 150); self.assertTrue(o.startswith('Why is my'))

    def test_title_check_warns_and_never_rewrites(self):
        where, w = seo.check_title('A Totally Unrelated Shock Title', 'why is my electric bill so high', 'Unrelated opening')
        self.assertEqual(where, ''); self.assertTrue(w)
        where, w = seo.check_title('Why Your Electric Bill Is So High', 'why is my electric bill so high', '')
        self.assertEqual((where, w), ('title', []))
        self.assertTrue(any('61' in x for x in seo.check_title('x' * 61, 'zzz', '')[1]))

    def test_intro_without_keyword_warns(self):
        p = project(upload={'intro': 'Something else entirely about the weather today.'}); warns = quiet_run(p, offline=True, fetch=no_network, deliver=False)
        self.assertTrue(any('first 150 characters' in w for w in warns))
        self.assertEqual(json.loads((p / 'script.json').read_text())['upload']['intro'], 'Something else entirely about the weather today.')


class Localizations(unittest.TestCase):
    def test_youtube_sends_translations_only_for_heard_languages(self):
        # a translated title over audio the viewer cannot follow brings the wrong audience (owner, 2026-12-03)
        try: import youtube
        except Exception as e: self.skipTest(f'youtube.py needs its API libraries: {e}')
        loc = {'hi': {'title': 'T', 'description': 'D'}, 'en': {'title': 'same'}, 'es': {'title': 'E'}}
        self.assertEqual(youtube.localizations({'lang': 'en-us', 'upload': {'localizations': loc}}), {})
        self.assertEqual(youtube.localizations({'lang': 'en-us', 'upload': {'localizations': loc, 'audio_langs': ['hi']}}), {'hi': {'title': 'T', 'description': 'D'}})

    def test_hindi_video_sends_no_english_title(self):
        # an "en" localization showed Indian viewers (English UI) the English channel's title on a Hindi Short (2026-11-29)
        try: import youtube
        except Exception as e: self.skipTest(f'youtube.py needs its API libraries: {e}')
        S = {'lang': 'hi', 'upload': {'localizations': {'en': {'title': 'Your Car Is Sinking'}, 'es': {'title': 'Tu coche'}}}}
        self.assertEqual(youtube.localizations(S), {})
        self.assertEqual(seo.check_localizations({}, 'hi'), [])

    def test_unheard_and_bad_localizations_warn(self):
        self.assertEqual(seo.check_localizations({}, 'en-us'), [])   # none needed
        self.assertTrue(seo.check_localizations({'localizations': {'hi': {'title': 'a'}}}, 'en-us'))   # no Hindi audio: not sent
        self.assertEqual(seo.check_localizations({'localizations': {'hi': {'title': 'a'}}, 'audio_langs': ['hi']}, 'en-us'), [])
        self.assertTrue(seo.check_localizations({'localizations': {'hi': {'title': 'x' * 101}}, 'audio_langs': ['hi']}, 'en-us'))


if __name__ == '__main__':
    unittest.main()
