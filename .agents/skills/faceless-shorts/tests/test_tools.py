"""Regression tests for the pipeline's checkers (no voice, no browser; a few seconds).

  SKILL/scripts/py -m unittest discover -s SKILL/tests -v

Each test pins a bug that reached a real video (dates in the names' docstrings). Run after changing voice.py,
qa_voice.py, engage.py, estimate.py, clean.py, cut_short.py, thumbs.py (or the palettes in shared/src/core/thumbs.js)
or the Studio 3D traffic.js.
"""
import copy, json, shutil, subprocess, sys, tempfile, time, unittest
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
    def test_max_pause_squeezes_long_pauses_only(self):
        """2026-12-19: Kokoro/IndicF5 breaks kept voice share at 0.81-0.88; "max_pause" shortens pauses inside a take"""
        import numpy as np
        sr = voice.SR; tone = lambda s: 0.5 * np.sin(np.arange(int(s * sr)) * 0.05)
        x = np.concatenate([tone(1), np.zeros(int(0.8 * sr)), tone(1), np.zeros(int(0.1 * sr)), tone(1)])
        y = voice.squeeze(x, 0.22)
        self.assertAlmostEqual(len(y) / sr, len(x) / sr - 0.58, delta=0.05)   # the 0.8 s pause becomes ~0.22 s
        self.assertFalse([p for p in voice.silences(y) if p[1] - p[0] > 0.25])

    def test_indic_engine_spells_acronyms_in_hindi(self):
        """2026-12-15: IndicF5 left "AC" silent in 4 takes; acronyms become Hindi letter names, other Latin words stay for "say\""""
        self.assertEqual(voice.indic_letters('बस, यही है मटके का AC!'), 'बस, यही है मटके का एसी!')
        self.assertEqual(voice.indic_letters('UPI और ATM, पर Power नहीं'), 'यूपीआई और एटीएम, पर Power नहीं')

    def test_mood_clip_falls_back_to_calm(self):
        """2026-12-15: the owner's warm.wav has no confirmed words in refs.json, so warm lines use calm"""
        with tempfile.TemporaryDirectory() as d:
            for n in ('calm', 'warm', 'urgent'): (Path(d) / f'{n}.wav').write_bytes(b'')
            self.assertEqual(voice.mood_clip(Path(d), 'warm', {'calm': '', 'urgent': ''}), 'calm')
            self.assertEqual(voice.mood_clip(Path(d), 'intense', {'calm': '', 'urgent': ''}), 'urgent')
            self.assertEqual(voice.mood_clip(Path(d), 'serious'), 'calm')   # no serious.wav
            # 2026-12-19: lines marked "surprise" or "urgent" (the clips' own names) had silently fallen back to calm
            self.assertEqual(voice.mood_clip(Path(d), 'urgent', {'calm': '', 'urgent': ''}), 'urgent')
            # 2026-12-19: the owner's talking clip, chosen by ear for Hindi Shorts
            (Path(d) / 'talk.wav').write_bytes(b''); self.assertEqual(voice.mood_clip(Path(d), 'talk', {'calm': '', 'talk': ''}), 'talk')

    def test_percent_and_cents_match(self):
        """2026-11-20: '65%' and '$0.59' flagged as missing 'percent' / 'cents'"""
        self.assertEqual(tokens('about sixty five percent of sales'), tokens('about 65% of sales'))
        self.assertEqual(tokens('about fifty nine cents of each dollar'), tokens('about $0.59 of each dollar'))
        self.assertEqual(tokens('owed about twenty two and a half billion'), tokens('owed about $22.5 billion'))   # 2026-11-20

    def test_dash_splits_words(self):
        """2026-11-20: Whisper wrote "belief—that" and the line was flagged although every word was spoken"""
        self.assertEqual(tokens('one belief—that it pays'), tokens('one belief, that it pays'))

    def test_wrong_word_is_visible(self):
        """2026-11-20: 'Studies' was spoken as 'Companies' and nothing flagged it"""
        self.assertNotEqual(tokens('Several studies found'), tokens('Several companies found'))

    def test_hindi_spellings_pass_and_garble_fails(self):
        """2026-11-22: a correct Hindi narration failed 11 of 14 lines (matras stripped, Whisper's word splits)"""
        from qa_voice import compare
        self.assertEqual(tokens('सोलह या बत्तीस?'), tokens('16 या 32'))   # Hindi number words collapse like English ones
        self.assertEqual(tokens('in the nineteen eighties, crews'), tokens('in the 1980s, crews'))   # spoken decades collapse like digits
        ok = [('सब्सक्राइब कीजिए, दाम गिरते ही मैं बताऊँगा।', 'सब सक्राइब कीजीए, दाम गिरते ही मैं बताुंगा'),
              ('बताइए, आपके पीसी में कितनी रैम है, सोलह या बत्तीस?', 'बताये आपके पीसी में कितनी रेम है, 16 या 32')]
        for s, h in ok: self.assertGreaterEqual(compare(s, h, 'hi')[0], 0.8, h)
        self.assertLess(compare('अमेरिका में, पिछले साल यही किट सौ से दो सौ डॉलर का था,', 'अमेरीका में पिछले साल यही किट्सों से, तो तो तो डोलर का था', 'hi')[0], 0.8)

    def test_hinglish_alias(self):
        """2026-12-03: Whisper wrote "QR", "UPI PIN" in Latin for a correct Devanagari line (0.75, flagged)"""
        from qa_voice import compare, alias
        s, h = 'आप फ़ोन पर क्यूआर स्कैन करते हैं, और अपना यूपीआई पिन।', 'आप फोन पर QR स्कैन करते हैं और अपना UPI PIN'
        table = {'QR': 'क्यूआर', 'UPI': 'यूपीआई', 'PIN': 'पिन'}
        self.assertLess(compare(s, h, 'hi')[0], 0.8)
        self.assertGreaterEqual(compare(s, alias(h, table), 'hi')[0], 0.9)
        self.assertLess(compare(s, alias('आप फोन पर QR स्कैन, तो तो तो', table), 'hi')[0], 0.8)   # a garble still fails


    def test_hindi_checks_whole_sentences(self):
        """2026-11-27 (11 kV Hindi Short): cut points inside a Hindi sentence come from Whisper word times, so a word
        near a cut fell into the wrong line's window and a correct take failed; Hindi is checked a sentence at a time"""
        from qa_voice import groups
        L = [{'i': 0, 'text': 'क्या ग्यारह हज़ार वोल्ट का करंट,'}, {'i': 1, 'text': 'बिना छुए कूद जाता है?'}, {'i': 2, 'text': 'पर ये सच नहीं है,'},
             {'i': 3, 'text': 'हवा उसे रोकती है।'}, {'i': 4, 'text': 'आखिरी पंक्ति,'}]
        self.assertEqual([[x['i'] for x in g] for g in groups(L, 'hi')], [[0, 1], [2, 3], [4]])
        self.assertEqual([[x['i'] for x in g] for g in groups(L, 'en')], [[0], [1], [2], [3], [4]])   # English: unchanged, per line


    def test_speakers_split_sentences(self):
        """2026-11-30 (Hindi countries-in-conversation Short): a change of "speaker" starts a new sentence in voice.py and in
        the voice check, since each speaker's sentence is spoken in its own voice; one speaker's sentence across two lines stays one"""
        from qa_voice import groups
        L = [{'i': 0, 'text': 'भारत, तुम्हारी सुरंगें', 'speaker': 'china'}, {'i': 1, 'text': 'अब मेरी मर्ज़ी से खुदेंगी।', 'speaker': 'china'},
             {'i': 2, 'text': 'अरे, ऐसा कैसे', 'speaker': None}, {'i': 3, 'text': 'मशीन तो मेरी है', 'speaker': 'china'}, {'i': 4, 'text': 'आखिरी पंक्ति।'}]
        self.assertEqual([[x['i'] for x in g] for g in groups(L, 'hi')], [[0, 1], [2], [3], [4]])
        self.assertEqual(voice.sentence_groups(L), [[0, 1], [2], [3], [4]])
        self.assertEqual(voice.sentence_groups([{'text': 'One, '}, {'text': 'two.'}, {'text': 'Three.'}]), [[0, 1], [2]])   # no speakers: as before
        # flow (2026-12-06): a thought runs across sentences until a line sets its own "gap"
        F = [{'text': 'Click.'}, {'text': 'It stops.', 'gap': 0.4}, {'text': 'Why?'}, {'text': 'A hole.', 'gap': 0.1}, {'text': 'Subscribe.'}]
        self.assertEqual(voice.sentence_groups(F, flow=True), [[0, 1], [2, 3], [4]])
        self.assertEqual(voice.sentence_groups(F), [[0], [1], [2], [3], [4]])


class HeardCuts(unittest.TestCase):
    def test_flow_pass_cut_follows_the_words(self):
        """2026-12-10 (Hindi flood Short): in a "flow" pass, cuts placed by character share put "कंधा लगाइए" (spoken
        3.76-4.58 s) in line 0, which ended at 4.6 s; the cut must fall between "खुलता" (ends 3.52) and "कंधा" (3.76)"""
        words = [['बेस्मेंट', 0.0, 0.66], ['में', 0.66, 0.82], ['पिंडली', 0.82, 1.18], ['भर', 1.18, 1.36], ['पानी', 1.36, 1.76],
                 ['और', 1.76, 2.14], ['आप', 2.14, 2.30], ['से', 2.30, 2.46], ['दर्वाजा', 2.46, 2.90], ['नहीं', 2.90, 3.14],
                 ['खुलता,', 3.14, 3.52], ['कंधा', 3.76, 4.14], ['लगाईए,', 4.14, 4.58], ['पूरा', 4.80, 5.18], ['जोर,', 5.18, 5.48],
                 ['दर्वाजा', 5.66, 6.20], ['तस्से', 6.20, 6.56], ['मस', 6.56, 6.76], ['नहीं', 6.76, 7.10]]
        texts = ['बेसमेंट में पिंडली भर पानी, और आपसे दरवाज़ा नहीं खुलता।', 'कंधा लगाइए, पूरा ज़ोर, दरवाज़ा टस से मस नहीं।']
        self.assertEqual(voice.heard_cuts(texts, words), [(3.52, 3.76)])

    def test_numbers_written_as_digits(self):
        """Whisper writes "चालीस सेंटीमीटर पर, साठ-सत्तर किलो" as "40 cm पर 77 kg": the next line still starts at "तो" """
        words = [['40', 0.0, 0.5], ['cm', 0.5, 1.0], ['पर', 1.0, 1.3], ['77', 1.4, 2.0], ['kg', 2.0, 2.4],
                 ['तो', 2.8, 2.95], ['पानी', 2.95, 3.3], ['आए', 3.3, 3.6]]
        self.assertEqual(voice.heard_cuts(['चालीस सेंटीमीटर पर, साठ-सत्तर किलो।', 'तो पानी आए।'], words), [(2.4, 2.8)])

    def test_unalignable_falls_back(self):
        self.assertIsNone(voice.heard_cuts(['one line.', 'two line.'], []))


class Spoken(unittest.TestCase):
    def test_emotion_engine_is_told_letters_for_ai(self):
        """2026-11-20: the emotion engine said "AI" as "eye" and "ChatGPT" as "Chajpee"; only the speech changes"""
        from voice import spoken
        self.assertEqual(spoken('You asked an AI about ChatGPT and TSMC.', {}), 'You asked an ay eye about Chat G P T and T S M C.')
        self.assertEqual(spoken("CoreWeave's boss", {'say': {'CoreWeave': 'Core Weave'}}), "Core Weave's boss")
        self.assertEqual(spoken('FAIR rules', {}), 'FAIR rules')


def short_script(**over):
    S = {"style": "inside-out", "look": "bold", "engine": "emotion", "lead": 0.2, "gap": 0.2,
         "strategy": {k: 'x' for k in ('audience', 'search', 'hook_number', 'why_views', 'earning', 'next')},
         "upload": {"no_products": "x"},
         "lines": [
             {"text": "You spend fifty dollars on gas.", "hook": True, "beat": "surprise", "scene": {"type": "swipe", "fee": "$50"}},
             {"text": "The station keeps about two of it for you.", "beat": "shock", "open_loop": True, "scene": {"type": "pump", "total": 50, "gallons": 15}},
             {"text": "Would you have guessed that? Tell me in the comments.", "cta": "mid", "scene": {"type": "grid100", "n": 4}},
             {"text": "The rest goes to oil, trucks and taxes, not to them.", "beat": "awe", "payoff": True, "scene": {"type": "who", "commons": "gas station", "name": "A STATION"}},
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

    def test_lookalike_of_a_recent_video_fails(self):
        """2026-11-22: owner, "videos feel repeated: same objects, same way of explanation"; a translation is exempt"""
        with tempfile.TemporaryDirectory() as d:
            for name, S in (('old', short_script(title='Gas station money')), ('new', short_script(title='Airline card money')),
                            ('new-hi', short_script(title='पेट्रोल पंप', lang='hi'))):
                (Path(d) / name).mkdir(); (Path(d) / name / 'script.json').write_text(json.dumps(S))
            run = lambda n: subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), str(Path(d) / n), '--estimate'], capture_output=True, text=True, cwd=SKILL / 'scripts').stdout
            self.assertIn('FAIL fresh look', run('new'))
            self.assertIn('ok   fresh look', run('new-hi'))

    def test_hindi_hooks_compare_by_their_words(self):
        """2026-11-24: the near-copy check stripped every Devanagari letter, so any two Hindi videos looked identical"""
        hi = lambda hook, title: short_script(title=title, lang='hi', lines=[dict(short_script()['lines'][0], text=hook)] + short_script()['lines'][1:])
        with tempfile.TemporaryDirectory() as d:
            for name, S in (('ram-hi', hi('32GB रैम अब पचास हज़ार की!', 'रैम की कीमत')), ('kabadi-hi', hi('आपका एक किलो तांबा, सत्तर किलो अखबार जितना!', 'कबाड़ी की कमाई')),
                            ('ram2-hi', hi('32GB रैम अब पचास हज़ार की!', 'रैम का सच'))):
                (Path(d) / name).mkdir(); (Path(d) / name / 'script.json').write_text(json.dumps(S))
            run = lambda n: subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), str(Path(d) / n), '--estimate'], capture_output=True, text=True, cwd=SKILL / 'scripts').stdout
            self.assertNotIn('hook like ram-hi', run('kabadi-hi'))   # different Hindi hooks are not copies
            self.assertIn('hook like ram-hi', run('ram2-hi'))        # the same Hindi hook still is

    def test_one_timeline_3d_video_needs_a_photo(self):
        """2026-11-21: custom-timeline 3D videos had no per-line scenes, so the real-photo rule never ran on them"""
        S = short_script(style='studio-3d', format='short')
        for ln in S['lines']: del ln['scene']
        self.assertIn('real photos in script.json "photos"', engage(S))
        S['photos'] = [{'commons': 'SK hynix', 'file': 'x.jpg'}]
        self.assertNotIn('FAIL visuals', engage(S))

    def test_missing_income_links_fail(self):
        """2026-11-23 owner's rule: every video carries affiliate links or the reason it has none"""
        self.assertIn('FAIL income links', engage(short_script(upload={})))
        self.assertNotIn('FAIL income links', engage(short_script(upload={"products": [{"name": "x", "asin": "B000000000"}]})))

    def test_long_video_with_products_points_at_the_description(self):
        """2026-11-23 owner's rule: viewers are shown that the product links are in the description"""
        S = short_script(format='wide', upload={"products": [{"name": "x", "asin": "B000000000"}]})
        self.assertIn('FAIL link shown', engage(S))
        S['lines'][2]['link'] = True
        self.assertNotIn('FAIL link shown', engage(S))

    def test_missing_strategy_fails(self):
        """2026-11-19 owner's rule: every video plans for views and earnings"""
        out = engage(short_script(strategy={}))
        self.assertIn('FAIL strategy', out)

    def test_text_only_run_fails(self):
        S = short_script();
        for ln in S['lines'][1:4]: ln['scene'] = {"type": "card", "title": "x"}
        self.assertIn('text-only scenes in a row', engage(S))
        self.assertIn('FAIL visuals: at most', engage(S))

    def test_cue_word_not_in_its_shot_fails(self):
        """2026-11-21: a chart waited for a word spoken in the next shot; caught only after the voice was made"""
        S = short_script(); S['lines'][2]['scene'] = {"type": "grid100", "n": 4, "on": "taxes"}   # "taxes" is spoken in line 3, a later shot
        self.assertIn('FAIL cues: every "on" word', engage(S))
        self.assertIn('ENGAGE OK', engage(short_script()))

    def test_same_shot_twice_in_a_row_fails(self):
        """2026-11-21 owner's rule: never the same visual back to back; no shot kind dominating the video"""
        S = short_script(); S['lines'][2]['scene'] = {"type": "pump", "total": 50, "gallons": 15}   # same as line 1
        self.assertIn('FAIL variety: the same shot never twice in a row', engage(S))
        self.assertIn('ok   variety: the same shot never twice in a row', engage(short_script()))

    def test_short_without_real_photo_fails(self):
        """2026-11-21 owner's rule: show the real people and companies we talk about"""
        S = short_script(); S['lines'][3]['scene'] = {"type": "split", "items": [{"label": "Oil"}]}
        self.assertIn('FAIL visuals: 0 real-photo scenes', engage(S))
        self.assertIn('ENGAGE OK', engage({**S, 'engage': {'photos_ok': 'no photo exists'}}))

    def test_short_without_suspense_fails(self):
        """2026-11-21 owner's rule: Shorts open a question early and answer it late"""
        S = short_script(); S['lines'][1].pop('open_loop')
        self.assertIn('FAIL story: an "open_loop"', engage(S))

    def test_short_wide_video_fails(self):
        """2026-11-20 owner's rule: long videos run 8+ minutes"""
        out = engage(short_script(format='wide', chapters=[{"title": "a", "line": 0}]))
        self.assertIn('FAIL long video length', out)
        self.assertIn('FAIL story', out)


    def test_text_card_first_frame_fails(self):
        """2026-11-20: Shorts opened on text cards and lost viewers in the first second"""
        S = short_script(); S['lines'][0]['scene'] = {"type": "punch", "lines": ["$50"]}
        self.assertIn('FAIL first frame', engage(S))

    def test_series_required_when_workspace_defines_series(self):
        """2026-11-20 owner's rule: every video sits in a series playlist (channel/series.json)"""
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / 'channel').mkdir(); (Path(d) / 'channel/series.json').write_text(json.dumps({"series": {"dark-files": {}}}))
            v = Path(d) / 'videos/v'; v.mkdir(parents=True)
            def run(S):
                (v / 'script.json').write_text(json.dumps(S))
                return subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), str(v), '--estimate'], capture_output=True, text=True).stdout
            self.assertIn('FAIL series', run(short_script()))
            self.assertIn('ENGAGE OK', run(short_script(series='dark-files')))

    def test_retired_series_fails_the_brand_gate(self):
        """2026-11-29 owner's rule: one brand per channel; a new video may only join a series active on its channel"""
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / 'channel').mkdir()
            (Path(d) / 'channel/series.json').write_text(json.dumps({"series": {"dark-files": {}, "inside": {}}, "active": {"en": ["inside"], "hi": []}}))
            v = Path(d) / 'videos/v'; v.mkdir(parents=True)
            def run(S):
                (v / 'script.json').write_text(json.dumps(S))
                return subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), str(v), '--estimate'], capture_output=True, text=True).stdout
            self.assertIn('FAIL brand', run(short_script(series='dark-files')))
            self.assertIn('ENGAGE OK', run(short_script(series='inside')))


def hook_script(**hook_over):
    """a vertical Short made on the hook gate's first day, with a passing "hook" block (2026-11-30)"""
    S = short_script(made='2026-11-30', hook={
        "pattern": "danger-now", "subject": "gas", "frame0": "a gas pump nozzle spraying mid-fill, full screen, no card",
        "demand": {"url": "https://youtu.be/x", "views": 2000000, "checked": time.strftime('%Y-%m-%d')}, "asks": "Is gas really that expensive?"})
    S['hook'].update(hook_over)
    S['lines'][0].update(text="You spend fifty dollars on gas.", scene={"type": "pump", "total": 50, "gallons": 15})
    S['lines'][1]['text'] = "Your car quietly burns a third of it before you move."
    return S


class HookGate(unittest.TestCase):
    """docs/research/hooks-and-viewers.md section 6: HOOK-1..8 for vertical scripts made from 2026-11-30"""
    def test_good_hook_passes(self):
        out = engage(hook_script()); self.assertIn('HOOK OK', out); self.assertNotIn('FAIL HOOK', out)

    def test_old_script_is_exempt(self):
        self.assertNotIn('HOOK', engage(short_script()))

    def test_number_first_fails(self):
        S = hook_script(); S['lines'][0]['text'] = "Fifty dollars of gas leaves your wallet."
        out = engage(S); self.assertIn('FAIL HOOK-3', out); self.assertNotIn('HOOK OK', out)

    def test_missing_pattern_fails(self):
        S = hook_script(); S['hook'].pop('pattern'); self.assertIn('FAIL HOOK-2 PATTERN', engage(S))

    def test_missing_demand_fails(self):
        S = hook_script(); S['hook'].pop('demand'); self.assertIn('FAIL HOOK-8', engage(S))

    def test_hindi_belief_flip(self):   # 2026-12-03: Devanagari has no \b at vowel signs, so Hindi hooks need their own word lists
        S = hook_script(pattern='belief-flip', subject='UPI')
        S['lines'][0]['text'] = 'आप UPI पर पे दबाते हैं, पर बैंकों के बीच एक रुपया भी नहीं चलता।'
        S['lines'][1]['text'] = 'फिर भी दुकानदार के फ़ोन पर, पैसे मिलने की आवाज़ आ जाती है।'
        S['hook']['frame0'] = 'a phone mid-tap on the UPI pay button'
        out = engage(S); self.assertIn('HOOK OK', out); self.assertNotIn('FAIL HOOK', out)
        S['lines'][1]['text'] = 'क्योंकि बैंक बाद में हिसाब करते हैं, आप ये जानते हैं।'
        self.assertIn('answers the hook', engage(S))

    def test_what_if_question_opens_without_you(self):
        """2026-12-26: the what-if chain borrowed danger-now, whose "you, no past tense" test forced "What if you see the
        Moon..."; a what-if opens on its own question, subjunctive "were" included, with "you" in line 1"""
        S = hook_script(pattern='what-if', subject='moon')
        S['lines'][0]['text'] = 'What if the Moon were as close as the space station?'
        S['lines'][1]['text'] = 'Your beach would drain and flood again every hour.'
        out = engage(S); self.assertNotIn('FAIL HOOK-2', out)
        S['lines'][0]['text'] = 'The Moon could sit as close as the space station.'
        self.assertIn('FAIL HOOK-2 PATTERN', engage(S))

    def test_shorts_run_up_to_three_minutes(self):
        """2026-12-21: Shorts default to 2-3 min in every language (the fastest new channels post 2:20-2:55); 180 s is YouTube's cap"""
        words = ' '.join(['word'] * 40)
        S = short_script(lines=[dict(l, text=words) for l in short_script()['lines']] * 2)
        self.assertIn('ok   length', engage(S))
        S['lines'] = S['lines'] * 3
        self.assertIn('FAIL length', engage(S))

    def test_hindi_narration_uses_everyday_words(self):
        """2026-12-15: the owner, "Even the word is not perfectly like how we people speak in Hindi" (textbook Hindi)"""
        S = hook_script(); S.update(lang='hi', made='2026-12-18')
        S['lines'][2]['text'] = 'यदि आप इसका उपयोग करें, तो पानी जल्दी गरम होता है।'
        out = engage(S); self.assertIn('FAIL spoken Hindi', out); self.assertIn('उपयोग → इस्तेमाल', out)
        S['lines'][2]['text'] = 'अगर आप इसका इस्तेमाल करें, तो पानी जल्दी गरम होता है।'
        self.assertIn('ok   spoken Hindi', engage(S))

    def test_hindi_narration_flows_in_whole_thoughts(self):
        """2026-12-19: the owner, "the sentence formation... the pace, that don't suits" (comma-chopped lines)"""
        S = hook_script(); S.update(lang='hi', made='2026-12-19')
        for ln in S['lines']: ln['text'] = 'ये पंखा, तीन मीटर का, फिर भी, नहीं टूटता।'
        self.assertIn('FAIL flowing Hindi', engage(S))
        for ln in S['lines']: ln['text'] = 'तीन मीटर चौड़ा ये पंखा पूरी रफ़्तार में भी टूटता क्यों नहीं है?'
        self.assertIn('ok   flowing Hindi', engage(S))

    def test_beat_two_restating_or_dating_fails(self):
        S = hook_script(); S['lines'][1]['text'] = "You spend fifty dollars on gas, you know."
        self.assertIn('repeats line 0', engage(S))
        S['lines'][1]['text'] = "In 2019 the pump took even more."
        self.assertIn('dates the story', engage(S))


class Uniqueness(unittest.TestCase):
    def test_near_copy_hook_fails(self):
        """2026-11-20: the Costco Short reused the long video's opening sentence (repetitive-content risk)"""
        with tempfile.TemporaryDirectory() as d:
            for n, hook in (('a', 'About half of Costco profit is not from what it sells.'), ('b', 'Half of Costco profit is not from what it sells.')):
                S = short_script(title=f'Video {n} title one'); S['lines'][0]['text'] = hook
                (Path(d) / n).mkdir(); (Path(d) / n / 'script.json').write_text(json.dumps(S))
            out = subprocess.run(PY + [str(SKILL / 'scripts/engage.py'), str(Path(d) / 'b'), '--estimate'], capture_output=True, text=True).stdout
            self.assertIn('FAIL unique', out)


class ThumbVariety(unittest.TestCase):
    """2026-11-23, owner: "you are creating that thumbnail every time in the same way, which feels repeated"."""
    GOOD = {'layout': 'rocket', 'palette': 'orange', 'points': [1, 1, 9], 'big': '9X'}
    VARIANTS = [{'layout': 'number', 'palette': 'yellow', 'big': '$29B', 'sub': 'ADDED'}, {'layout': 'dossier', 'palette': 'black', 'line': '+$29.4B', 'stamp': 'IRREVERSIBLE'}]
    HISTORY = [{'video': f'old{k}', 'channel': 'en', 'date': f'2026-11-2{k}', 'layout': lay, 'palette': pal} for k, (lay, pal) in
               enumerate([('rocket', 'orange'), ('money', 'green'), ('poster', 'red'), ('picture', 'blue')])]   # old0 is the 4th most recent: out of the window

    def check(self, thumb, variants=VARIANTS, history=HISTORY, lang='en-us'):
        with tempfile.TemporaryDirectory() as d:
            v = Path(d) / 'videos/new'; v.mkdir(parents=True); (Path(d) / 'channel').mkdir()
            (Path(d) / 'channel/thumb-history.json').write_text(json.dumps(history))
            (v / 'script.json').write_text(json.dumps({'format': 'wide', 'lang': lang, 'thumb': thumb, 'thumb_variants': variants}))
            r = subprocess.run(PY + [str(SKILL / 'scripts/thumbs.py'), 'check', str(v)], capture_output=True, text=True)
            return r.returncode, r.stdout

    def test_fresh_layout_and_colour_pass(self):
        self.assertEqual(self.check(self.GOOD), (0, 'THUMBS OK\n'))   # rocket/orange was used 4 videos ago: allowed again

    def test_recent_layout_or_colour_fails(self):
        code, out = self.check({**self.GOOD, 'layout': 'money'}); self.assertEqual(code, 1); self.assertIn('layout "money"', out)
        code, out = self.check({**self.GOOD, 'palette': 'red'}); self.assertEqual(code, 1); self.assertIn('colour "red"', out)
        code, out = self.check({'layout': 'poster', 'big': 'HALF', 'bg': '#1D5FB4'}); self.assertIn('colour "blue"', out)   # old layouts: the colour of "bg"
        self.assertEqual(self.check({**self.GOOD, 'palette': 'red'}, lang='hi')[0], 0)   # another channel's history doesn't count

    def test_three_layouts_and_short_text_required(self):
        code, out = self.check(self.GOOD, variants=[{**self.VARIANTS[0], 'layout': 'rocket'}]); self.assertEqual(code, 1); self.assertIn('3 different layouts', out)
        code, out = self.check({**self.GOOD, 'big': 'ONE TWO THREE FOUR FIVE SIX'}); self.assertIn('6 words', out)

    def test_photo_needs_a_credit(self):
        code, out = self.check({**self.GOOD, 'layout': 'photo', 'photo': 'nobody.jpg'}); self.assertIn('no credit', out)

    def test_documented_layouts_exist(self):
        """the layouts STYLE.md §9 documents are the ones thumbs.js draws (the cutaway layout, 2026-12-01, added to both)"""
        import re
        js = (SKILL / 'shared/src/core/thumbs.js').read_text(), (SKILL / 'styles/inside-out/STYLE.md').read_text()
        drawn = set(re.findall(r'^  (\w+)\(S, P(?:, art)?\) \{', js[0], re.M))
        documented = set(re.findall(r'^\| `(\w+)` \|', js[1].split('## 9.')[1], re.M))
        self.assertIn('cutaway', drawn)
        self.assertEqual(documented, drawn)

    def test_record_and_palettes_match_the_engine(self):
        import re, thumbs
        js = (SKILL / 'shared/src/core/thumbs.js').read_text()
        self.assertEqual(tuple(re.findall(r'^  (\w+): \{ bg:', js, re.M)), thumbs.FAMILIES)   # one list of colour names in both languages
        with tempfile.TemporaryDirectory() as d:
            v = Path(d) / 'videos/new'; v.mkdir(parents=True)
            (v / 'script.json').write_text(json.dumps({'format': 'wide', 'thumb': self.GOOD, 'thumb_variants': self.VARIANTS}))
            thumbs.record(v, '2026-11-30'); thumbs.record(v, '2026-12-01')   # recorded once, the latest date wins
            self.assertEqual(json.loads((Path(d) / 'channel/thumb-history.json').read_text()),
                             [{'video': 'new', 'channel': 'en', 'date': '2026-12-01', 'layout': 'rocket', 'palette': 'orange', 'variants': ['number', 'dossier']}])


class DeliverHindi(unittest.TestCase):
    def test_captions_and_transcript_use_written_spellings(self):
        """2026-12-03: the Hindi narrator needs "यूपीआई" to say UPI right, but the closed captions showed it in Devanagari;
        script.json "written" maps whole words only (पिनकोड keeps its पिन)"""
        with tempfile.TemporaryDirectory() as d:
            v = Path(d) / 'x'; (v / 'data').mkdir(parents=True)
            text = 'यूपीआई पिन और एन पी सी आई, पिनकोड नहीं।'
            (v / 'script.json').write_text(json.dumps({'title': 'T', 'lang': 'hi', 'lines': [{'text': text}],
                'written': {'यूपीआई': 'UPI', 'पिन': 'PIN', 'एन पी सी आई': 'NPCI'}}, ensure_ascii=False))
            (v / 'data/lines.json').write_text(json.dumps({'lines': [{'i': 0, 'start': 0, 'end': 2}]}))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(v)], capture_output=True, text=True, check=True)
            for f in ('x.srt', 'x.transcript.txt'):
                self.assertIn('UPI PIN और NPCI, पिनकोड नहीं।', (v / 'renders' / f).read_text())

    def test_written_spelling_before_a_danda(self):
        """2026-12-05 (angithi Short): the danda sits in the Devanagari block, so a sentence's last word ("मोनोऑक्साइड।")
        never matched its written spelling and the caption gate failed a correct Latin caption"""
        sys.path.insert(0, str(SKILL / 'scripts')); from deliver import written
        self.assertEqual(written('और बनती है कार्बन मोनोऑक्साइड।', {'written': {'कार्बन': 'Carbon', 'मोनोऑक्साइड': 'Monoxide'}}),
                         'और बनती है Carbon Monoxide।')

    def test_hindi_video_links_the_hindi_playlist_and_extra_credits(self):
        """2026-11-30: Hindi Shorts linked the English channel's playlist (deliver.py read the series' top-level id; youtube.py
        files them in the series' "hi" playlist); data/credits.json lines (mapdata.py) and "upload.disclaimer" reach the description"""
        with tempfile.TemporaryDirectory() as d:
            ws = Path(d); (ws / 'channel').mkdir(); v = ws / 'videos' / 'x'; (v / 'data').mkdir(parents=True)
            (ws / 'channel/series.json').write_text(json.dumps({'channel': {'handle': '@en'}, 'channels': {'hi': {'handle': '@hi'}},
                'series': {'inside': {'playlist': 'Inside', 'playlist_id': 'PLEN', 'hashtags': '#a #b #c', 'hi': {'playlist': 'अंदर', 'playlist_id': 'PLHI'}}}}))
            (v / 'script.json').write_text(json.dumps({'series': 'inside', 'channel': 'hi', 'lang': 'hi', 'title': 'शीर्षक',
                'upload': {'disclaimer': 'नाटकीय संवाद'}, 'lines': [{'text': 'एक पंक्ति।'}]}, ensure_ascii=False))
            (v / 'data/lines.json').write_text(json.dumps({'duration': 2, 'lines': [{'i': 0, 'text': 'एक पंक्ति।', 'start': 0.2, 'end': 1.5}]}))
            (v / 'data/credits.json').write_text(json.dumps(['Satellite map: NASA Blue Marble']))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(v)], capture_output=True, text=True, cwd=SKILL / 'scripts', check=True)
            desc = (v / 'renders/x.description.txt').read_text()
            self.assertIn('PLHI', desc); self.assertNotIn('PLEN', desc); self.assertIn('@hi', desc)
            self.assertIn('नाटकीय संवाद', desc); self.assertIn('NASA Blue Marble', desc); self.assertIn('#a', desc)


class CutShort(unittest.TestCase):
    def test_cut_writes_a_standalone_short(self):
        with tempfile.TemporaryDirectory() as d:
            L = Path(d) / 'long'; (L / 'src').mkdir(parents=True); (L / 'src/shots.js').write_text('//')
            S = short_script(format='wide', title='Long one'); S['lines'][1]['short'] = 'a'; S['lines'][3]['short'] = 'a'; S['lines'][3]['short_order'] = -1
            (L / 'script.json').write_text(json.dumps(S))
            subprocess.run(PY + [str(SKILL / 'scripts/cut_short.py'), str(L), 'a', str(Path(d) / 'short'), '--title', 'Short one #shorts'], check=True, capture_output=True)
            T = json.loads((Path(d) / 'short/script.json').read_text())
            self.assertTrue(T['lines'][0]['hook']); self.assertTrue(T['lines'][0]['text'].startswith('The rest'))   # short_order put first
            self.assertNotIn('format', T); self.assertEqual(sum(1 for l in T['lines'] if l.get('cta')), 2)
            r = subprocess.run(PY + [str(SKILL / 'scripts/cut_short.py'), str(L), 'a', str(Path(d) / 'short'), '--title', 'Short one #shorts'], capture_output=True, text=True)
            self.assertNotEqual(r.returncode, 0)   # never overwrites a project


class VideoChannel(unittest.TestCase):
    """2026-12-04: the UPI Short (Hindi, "channel": "mirror") was refused by a guard that sent every Hindi video to the
    Hindi channel, and missed its slot"""
    def test_channel_key_wins_over_language(self):
        import youtube
        self.assertEqual(youtube.video_channel({'lang': 'hi', 'channel': 'mirror'}), 'mirror')
        self.assertEqual(youtube.video_channel({'lang': 'hi'}), 'hi')
        self.assertEqual(youtube.video_channel({}), 'en')


class Clean(unittest.TestCase):
    def test_dry_run_touches_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            v = Path(d) / 'vid'; (v / 'data/voice-cache').mkdir(parents=True); (v / 'script.json').write_text('{}')
            (v / 'data/narration.wav').write_bytes(b'x' * 1000)
            subprocess.run(PY + [str(SKILL / 'scripts/clean.py'), str(v)], check=True, capture_output=True)
            self.assertTrue((v / 'data/narration.wav').exists())
            subprocess.run(PY + [str(SKILL / 'scripts/clean.py'), str(v), '--apply'], check=True, capture_output=True)
            self.assertFalse((v / 'data/narration.wav').exists()); self.assertTrue((v / 'script.json').exists())

    def test_remove_keeps_master_and_fingerprint(self):
        """2026-11-22: uploaded folders are deleted for good; the master and the uniqueness fingerprint must survive"""
        with tempfile.TemporaryDirectory() as d:
            v = Path(d) / 'videos/vid'; (v / 'renders').mkdir(parents=True); (v / 'renders/vid.mp4').write_bytes(b'm')
            (v / 'script.json').write_text(json.dumps({'title': 'T', 'lines': [{'text': 'Hook line.'}, {'text': 'Ask?', 'cta': 'mid'}]}))
            r = subprocess.run(PY + [str(SKILL / 'scripts/clean.py'), str(v), '--apply', '--remove'], capture_output=True, text=True)
            self.assertNotEqual(r.returncode, 0); self.assertTrue(v.exists())   # never without somewhere to put the master
            subprocess.run(PY + [str(SKILL / 'scripts/clean.py'), str(v), '--apply', '--remove', '--archive', str(Path(d) / 'masters')], check=True, capture_output=True)
            self.assertFalse(v.exists()); self.assertTrue((Path(d) / 'masters/vid/vid.mp4').exists())
            # 2026-12-03: the source moves with the master, so a Hindi edition or a re-render stays possible
            self.assertEqual(json.loads((Path(d) / 'masters/vid/source/script.json').read_text())['title'], 'T')
            reg = json.loads((Path(d) / 'channel/published.json').read_text())
            self.assertEqual((reg[0]['hook'], reg[0]['ask']), ('Hook line.', 'Ask?'))


class UploadSteps(unittest.TestCase):
    """2026-11-21: the API quota ran out after the file was up; a failed playlist call skipped retiring the old copy and
    two copies stayed scheduled. Every step must run, the old copy is retired first, failures say how to finish."""
    def test_failed_step_does_not_skip_retiring(self):
        import io, contextlib, types, youtube
        calls = []
        class Req:
            def __init__(self, name, fail=False, result=None): self.name, self.fail, self.result = name, fail, result
            def execute(self):
                calls.append(self.name)
                if self.fail: raise RuntimeError('quotaExceeded')
                return self.result or {}
        class Res:
            def __init__(self, **m): self.m = m
            def __getattr__(self, k): return self.m[k]
        yt = types.SimpleNamespace(
            videos=lambda: Res(list=lambda **k: Req('status', result={'items': [{'status': {'privacyStatus': 'private', 'publishAt': 'x'}}]}),
                               update=lambda **k: Req('unschedule')),
            playlists=lambda: Res(list=lambda **k: Req('playlists', fail=True), list_next=lambda *x: None),
            playlistItems=lambda: Res(insert=lambda **k: Req('add'), list=lambda **k: Req('items'), list_next=lambda *x: None),
            thumbnails=lambda: Res(set=lambda **k: Req('thumb')), captions=lambda: Res(insert=lambda **k: Req('subs')))
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); (root / 'docs').mkdir(); (root / 'docs/video-metrics.csv').write_text('h\nOLD row\n')
            v = root / 'vid'; (v / 'renders').mkdir(parents=True); (v / 'renders/vid.thumb.jpg').write_bytes(b'x'); (v / 'renders/vid.srt').write_text('1')
            old_root, youtube.ROOT = youtube.ROOT, root
            try:
                out = io.StringIO()
                with contextlib.redirect_stdout(out):
                    youtube.finish_steps(yt, v, {'title': 'T'}, 'NEW', types.SimpleNamespace(replaces='OLD', playlist='P', at='2026-01-01T00:00:00Z', private=False, skip=''))
            finally: youtube.ROOT = old_root
            self.assertEqual(calls[:2], ['status', 'unschedule'])          # the old copy is unscheduled before anything else
            self.assertIn('thumb', calls); self.assertIn('subs', calls)     # later steps still ran after the playlist lookup failed
            self.assertIn('NOT FINISHED (replace, playlist)', out.getvalue())   # retire's playlist cleanup and the playlist add both need playlists
            self.assertIn('youtube.py finish', out.getvalue())
            self.assertIn('NEW', (root / 'docs/video-metrics.csv').read_text())


class Deliver(unittest.TestCase):
    def test_used_models_are_credited(self):
        """2026-11-21: CC BY Sketchfab models must be credited; only the ones the video's code names"""
        with tempfile.TemporaryDirectory() as d:
            home, P = Path(d) / 'home', Path(d) / 'video'
            for name in ('bus-town', 'cars-generic'):
                (home / 'models' / name).mkdir(parents=True)
                (home / 'models' / name / 'model.json').write_text(json.dumps(
                    {'name': name.upper(), 'author': 'A', 'license': 'CC Attribution', 'url': f'https://x/{name}'}))
            (P / 'src').mkdir(parents=True); (P / 'data').mkdir()
            (P / 'src/shots.js').write_text("await pack('cars-generic');")
            (P / 'script.json').write_text(json.dumps({'title': 'T', 'lines': [{'text': 'One line.'}]}))
            (P / 'data/lines.json').write_text(json.dumps({'lines': [{'i': 0, 'start': 0, 'end': 1}]}))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(P)], check=True, capture_output=True,
                           env={'FACELESS_HOME': str(home), 'PATH': '/usr/bin:/bin'})
            desc = (P / 'renders/video.description.txt').read_text()
            self.assertIn('CARS-GENERIC by A, CC Attribution: https://x/cars-generic', desc)
            self.assertNotIn('BUS-TOWN', desc)

    def test_long_description_keeps_its_end_and_growth_links(self):
        """2026-11-22: a cut at 4990 characters chopped the photo credits and hashtags; the series links must follow the intro"""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); P = root / 'videos/vid'; (P / 'data').mkdir(parents=True); (root / 'channel').mkdir()
            (root / 'channel/series.json').write_text(json.dumps({'channel': {'handle': '@Chan'}, 'series': {'s': {'playlist': 'Shelf', 'playlist_id': 'PL1', 'hashtags': '#a #b #c'}}}))
            src = [f'Source {i}, https://example.com/{"x" * 80}/{i}' for i in range(80)]
            (P / 'script.json').write_text(json.dumps({'title': 'T', 'series': 's', 'sources': src, 'lines': [{'text': 'One line.'}],
                                                       'upload': {'intro': 'Intro.', 'related': {'title': 'Next one', 'url': 'https://youtu.be/N'}}}))
            (P / 'data/lines.json').write_text(json.dumps({'lines': [{'i': 0, 'start': 0, 'end': 1}]}))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(P)], check=True, capture_output=True, env={'FACELESS_HOME': d, 'PATH': '/usr/bin:/bin'})
            desc = (P / 'renders/vid.description.txt').read_text().strip()
            self.assertLessEqual(len(desc), 4990); self.assertTrue(desc.endswith('#a #b #c'))
            self.assertIn('Intro.\n\n▶ Watch next: Next one: https://youtu.be/N\n▶ The series, Shelf: https://www.youtube.com/playlist?list=PL1', desc)
            self.assertIn('https://www.youtube.com/@Chan?sub_confirmation=1', desc)

    def test_affiliate_links_carry_tag_and_disclosure(self):
        """2026-11-22: affiliate links must carry the channel's Amazon tag and the required disclosure"""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); P = root / 'videos/vid'; (P / 'data').mkdir(parents=True); (root / 'channel').mkdir()
            (root / 'channel/series.json').write_text(json.dumps({'channel': {'handle': '@Chan', 'amazon_tag': 'tag-20'}, 'series': {}}))
            (P / 'script.json').write_text(json.dumps({'title': 'T', 'lines': [{'text': 'One line.'}], 'upload': {'intro': 'Intro.', 'products': [{'name': 'A RAM kit', 'asin': 'B0TEST'}]}}))
            (P / 'data/lines.json').write_text(json.dumps({'lines': [{'i': 0, 'start': 0, 'end': 1}]}))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(P)], check=True, capture_output=True, env={'FACELESS_HOME': d, 'PATH': '/usr/bin:/bin'})
            desc = (P / 'renders/vid.description.txt').read_text()
            self.assertIn('A RAM kit: https://www.amazon.com/dp/B0TEST?tag=tag-20', desc)
            self.assertIn('As an Amazon Associate we earn from qualifying purchases.', desc)

    def test_india_affiliate_links(self):
        """2026-11-22: a product's Amazon.in listing ("asin_in") carries the India tag next to the US link"""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); P = root / 'videos/vid'; (P / 'data').mkdir(parents=True); (root / 'channel').mkdir()
            (root / 'channel/series.json').write_text(json.dumps({'channel': {'amazon_tag': 'us-20', 'amazon_tag_in': 'in-21'}, 'series': {}}))
            (P / 'script.json').write_text(json.dumps({'title': 'T', 'lines': [{'text': 'One line.'}], 'upload': {'intro': 'Intro.', 'products': [{'name': 'SSD', 'asin': 'B0US', 'asin_in': 'B0IN'}]}}))
            (P / 'data/lines.json').write_text(json.dumps({'lines': [{'i': 0, 'start': 0, 'end': 1}]}))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(P)], check=True, capture_output=True, env={'FACELESS_HOME': d, 'PATH': '/usr/bin:/bin'})
            desc = (P / 'renders/vid.description.txt').read_text()
            self.assertIn('SSD: https://www.amazon.com/dp/B0US?tag=us-20', desc)
            self.assertIn('SSD (India): https://www.amazon.in/dp/B0IN?tag=in-21', desc)

    def test_shorts_get_reels_captions(self):
        """2026-11-22: Shorts are reposted as Reels; Instagram captions can't link (bio), Facebook's carry the links"""
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); (root / 'channel').mkdir()
            (root / 'channel/series.json').write_text(json.dumps({'channel': {'handle': '@Chan', 'amazon_tag': 'tag-20'}, 'series': {}}))
            for name, fmt in (('short', 'short'), ('long', 'wide')):
                P = root / 'videos' / name; (P / 'data').mkdir(parents=True)
                (P / 'script.json').write_text(json.dumps({'title': 'Big Twist #shorts', 'format': fmt, 'lines': [{'text': 'One line.'}],
                    'upload': {'intro': 'Intro.', 'hashtags': '#a #b #shorts', 'related': {'title': 'Long one', 'url': 'https://youtu.be/L'},
                               'products': [{'name': 'Kit', 'asin': 'B0T'}]}}))
                (P / 'data/lines.json').write_text(json.dumps({'lines': [{'i': 0, 'start': 0, 'end': 1}]}))
                subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(P)], check=True, capture_output=True, env={'FACELESS_HOME': d, 'PATH': '/usr/bin:/bin'})
            self.assertFalse((root / 'videos/long/renders/long.reels.txt').exists())
            ig, fb = (root / 'videos/short/renders/short.reels.txt').read_text().split('FACEBOOK')
            self.assertNotIn('#shorts', ig + fb); self.assertNotIn('http', ig)
            self.assertIn('@Chan (link in bio)', ig); self.assertIn('#a #b #reels', ig)
            self.assertIn('▶ Long one: https://youtu.be/L', fb); self.assertIn('https://www.amazon.com/dp/B0T?tag=tag-20', fb)
            self.assertIn('Follow the Page', fb); self.assertNotIn('Follow the Page', ig)   # 2026-12-06: Facebook follows unlock Stars


class MetaCaptions(unittest.TestCase):
    def test_archived_short_captions(self):
        """2026-11-22: a removed Short's Reel captions come from published.json; spelled letters join, a bad URL is dropped"""
        sys.path.insert(0, str(SKILL / 'scripts')); import meta
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); (root / 'channel').mkdir()
            (root / 'channel/series.json').write_text(json.dumps({'channel': {'handle': '@Chan'}, 'series': {'s': {'hashtags': '#a #b #shorts'}}}))
            (root / 'channel/published.json').write_text(json.dumps([
                {'name': 'x', 'title': 'Big Day #shorts', 'hook': 'The N-S-A went down.', 'series': 's', 'url': 'https://youtu.be/X'},
                {'name': 'y', 'title': 'Other', 'hook': 'Hook.', 'series': 's', 'url': 'Short'}]))
            old = meta.ROOT; meta.ROOT = root
            try:
                ig, fb = meta.captions('x'); _, fb_y = meta.captions('y')
            finally: meta.ROOT = old
            self.assertIn('The NSA went down.', ig); self.assertNotIn('#shorts', ig + fb); self.assertNotIn('http', ig)
            self.assertIn('#a #b #reels', ig); self.assertIn('▶ Watch on YouTube: https://youtu.be/X', fb)
            self.assertNotIn('Watch on YouTube', fb_y)

    def test_upload_in_chunks_retries_a_dropped_chunk(self):
        """2026-12-12: a 400 MB master sent in one request timed out mid-write twice; chunks at offsets, a dropped one retried"""
        import requests
        fail = [True]
        def fake(off):
            if off == 4 and fail[0]: fail[0] = False; raise requests.exceptions.ConnectionError('write timed out')
        self.assertEqual(self.upload(fake), [(0, b'0123'), (4, b'4567'), (8, b'89')])

    def test_upload_resumes_where_meta_says_it_is(self):
        """2026-12-14: Meta dropped acknowledged chunks of a 113 MB master and refused the next with 412 OffsetInvalidError"""
        refused = [True]
        def fake(off):
            if off == 8 and refused[0]:
                refused[0] = False
                return 412, '{"debug_info":{"type":"OffsetInvalidError","message":"Request starting offset is invalid. Maximum accepted offset: 4, offset received: 8"}}'
        self.assertEqual(self.upload(fake), [(0, b'0123'), (4, b'4567'), (4, b'4567'), (8, b'89')])

    def upload(self, fake):
        """chunks Meta accepted, in order, with `fake(offset)` raising, or returning (status, body) to refuse one"""
        sys.path.insert(0, str(SKILL / 'scripts')); import meta, requests
        sent = []
        class Resp:
            def __init__(self, code, text): self.status_code, self.text, self.ok = code, text, code < 400
            def json(self): return json.loads(self.text)
        def post(url, headers=None, data=None, timeout=None):
            off = int(headers['offset']); got = fake(off)
            if got: return Resp(*got)
            sent.append((off, data)); return Resp(200, '{"success": true}')
        with tempfile.TemporaryDirectory() as d:
            mp4 = Path(d) / 'a.mp4'; mp4.write_bytes(b'0123456789')
            old = requests.post, meta.time.sleep; requests.post, meta.time.sleep = post, lambda s: None
            try: meta.upload_bytes('u', 't', mp4, chunk=4)
            finally: requests.post, meta.time.sleep = old
        return sent


class AIClips(unittest.TestCase):
    """2026-11-24: AI illustrations from the local LTX-Video model (aiclip.py): generic, a minority, credited, exact frames"""
    def script(self, n_ai=1, prompt='an aerial view of a container port at night, cranes moving, photorealistic'):
        S = short_script(); S['ai_assets'] = [{'id': 'port', 'kind': 'plate', 'prompt': prompt, 'seed': 3}]
        for i in range(n_ai): S['lines'][i + 1]['scene'] = {'type': 'aiclip', 'prompt': prompt, 'seed': i} if i else {'type': 'phone', 'ai': 'port'}
        return S

    def test_assets_defaults_and_cache_key(self):
        import aiclip
        S = self.script(n_ai=2); A = aiclip.assets(S)
        self.assertEqual(set(A), {'port', 'line2'})   # an inline prompt's asset is named after its line
        self.assertEqual((A['line2']['aspect'], A['line2']['out'], A['line2']['frames']), ('9:16', [1080, 1920], 97))   # a Short's clip fills the portrait frame
        self.assertEqual(A['port']['out'], [1280, 720])   # plates default to 16:9 at 1280 px
        S2 = self.script(n_ai=2); S2['lines'][2]['scene']['prompt'] += ', fog'
        self.assertNotEqual(A['line2']['hash'], aiclip.assets(S2)['line2']['hash'])   # a changed prompt is a new asset
        self.assertEqual(A['port']['hash'], aiclip.assets(S2)['port']['hash'])
        self.assertEqual([i for i, _, _ in aiclip.ai_scenes(S)], [1, 2])

    def test_prompts_name_no_real_entity(self):
        import aiclip
        self.assertEqual(aiclip.named_in_prompts(self.script()), [])
        self.assertTrue(aiclip.named_in_prompts(self.script(prompt='a server hall full of nvidia racks')))
        self.assertTrue(aiclip.named_in_prompts(self.script(prompt='a busy a station forecourt at dusk')))   # the video's own "who" name
        self.assertTrue(aiclip.named_in_prompts(self.script(prompt='a street in Mumbai at dusk')))   # a capital mid-sentence reads as a name

    def test_engage_caps_ai_scenes(self):
        self.assertIn('ok   AI: 1 of 5', engage(self.script(n_ai=1)))
        out = engage(self.script(n_ai=2))
        self.assertIn('FAIL AI: 2 of 5', out); self.assertIn('ENGAGE FAILED', out)
        S = self.script(); S['lines'][1]['scene']['ai'] = 'nope'
        self.assertIn('FAIL AI: every asset a scene uses is defined', engage(S))

    def test_deliver_credits_the_model(self):
        with tempfile.TemporaryDirectory() as d:
            P = Path(d) / 'video'; (P / 'data').mkdir(parents=True); S = self.script()
            (P / 'script.json').write_text(json.dumps(S))
            (P / 'data/lines.json').write_text(json.dumps({'lines': [{'i': i, 'start': i, 'end': i + 1} for i in range(len(S['lines']))]}))
            subprocess.run(PY + [str(SKILL / 'scripts/deliver.py'), str(P)], check=True, capture_output=True, env={'FACELESS_HOME': d, 'PATH': '/usr/bin:/bin'})
            self.assertIn('AI illustrations: LTX-Video (Lightricks), generated locally', (P / 'renders/video.description.txt').read_text())

    def test_frame_for_time_is_exact_and_loops_without_a_jump(self):
        js = """
import { aiFrames } from '%s';
const a = { frames: 120, fps: 30 }, f = (t, o) => aiFrames(a, t, o);
const once = [f(0), f(1), f(10)], slow = f(2, { d: 8 });
// loop: 4 s clip, 0.6 s crossfade, period 3.4 s; just before the seam the blend has fully become frame 17, just after it
// frame 18 plays alone, so the picture never jumps
const seam = [f(3.4 - 0.5 / 30, { mode: 'loop' }), f(3.4 + 0.5 / 30, { mode: 'loop' }), f(2.0, { mode: 'loop' })];
console.log(JSON.stringify({ once, slow, seam }));
""" % (SKILL / 'shared/src/core/aiclip.js').as_uri()
        out = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout)
        self.assertEqual(out['once'], [[[0, 1]], [[30, 1]], [[119, 1]]])   # plays, then holds the last frame
        self.assertEqual(out['slow'], [[30, 1]])   # a 4 s clip in an 8 s shot plays at half speed
        before, after, mid = out['seam']
        self.assertEqual((before[1][0], after), (17, [[18, 1]])); self.assertGreater(before[1][1], 0.95)
        self.assertEqual(mid, [[78, 1]])   # 2 s into the loop: frame 60 + the 18 skipped at the start


class Traffic(unittest.TestCase):
    """2026-11-22: the Maps Short's cars drove through each other and never queued (each car had its own speed curve)."""
    def test_lanes_queue_without_overlap(self):
        js = """
import { traffic } from '%s';
const cars = Array.from({ length: 14 }, (_, i) => ({ lane: 'n', u0: -300 + i * 42, vmax: 11 + (i %% 3), len: i %% 5 ? 4.6 : 12 }));
const slow = (c, u, t) => (t > 5 && u > 0 && u < 140 ? 0.1 : 1), sim = traffic(cars, { dur: 30, limit: slow });
let minGap = Infinity, queued = 0;
for (let t = 0; t <= 30; t += 0.1) {
  const s = cars.map((c, i) => ({ ...sim.at(i, t), len: c.len })).sort((a, b) => a.u - b.u);
  s.forEach((a, k) => { const b = s[(k + 1) %% s.length]; let g = b.u - a.u; if (g <= 0) g += 600; minGap = Math.min(minGap, g - (a.len + b.len) / 2); });
  if (t > 25) queued = Math.max(queued, s.filter((a) => a.u < 0 && a.u > -150 && a.v < 3).length);
}
console.log(JSON.stringify({ minGap, queued }));
""" % (SKILL / 'styles/studio-3d/example/src/core/traffic.js').as_uri()
        r = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True)
        out = json.loads(r.stdout)
        self.assertGreater(out['minGap'], 0.5, 'two vehicles in one lane overlapped')
        self.assertGreaterEqual(out['queued'], 3, 'no queue formed behind the slow zone')


class RadarScore(unittest.TestCase):
    """channel/radar.py ranks a small-channel outlier on a fresh story above a big-channel crowd (2026-11-23)."""
    sys.path.insert(0, str(SKILL.parents[2] / 'channel'))
    US = ['us ', 'prices', 'nvidia']

    def topic(self, name, videos, news=()):
        return {'name': name, 'videos': videos, 'news': list(news), 'trend': False}

    def test_small_channel_outlier_beats_crowded_topic(self):
        import radar
        hot = self.topic('nvidia chip prices', [{'views': 300_000, 'age_days': 5, 'subs': 20_000}], [{'title': 'Nvidia prices jump', 'hours': 6}])
        crowd = self.topic('nvidia chip prices', [{'views': 300_000, 'age_days': 5, 'subs': 3_000_000}] * 3)
        (a, pa), (b, pb) = radar.score_topic(hot, self.US), radar.score_topic(crowd, self.US)
        self.assertEqual((pa['outliers'], pb['outliers'], pb['big']), (1, 0, 3))
        self.assertGreater(a, 2 * b)

    def test_old_videos_unknown_subs_and_empty_are_safe(self):
        import radar
        self.assertEqual(radar.score_topic(self.topic('x', []), [])[0], 0)
        old = self.topic('x', [{'views': 9_000_000, 'age_days': 400, 'subs': 10}, {'views': 5000, 'age_days': 3, 'subs': None}])
        self.assertEqual(radar.score_topic(old, [])[1]['outliers'], 0)

    def test_search_parsing_helpers(self):
        import radar
        self.assertEqual((radar.number('1.2M views'), radar.age_days('3 weeks ago'), radar.subscribers('x 4.5K subscribers')), (1_200_000, 21, 4500))

    def test_wikipedia_most_read_parsing(self):
        """Wikipedia's most-read list (added 2026-12-01) drops site pages and survives bad input."""
        import json, radar
        raw = json.dumps({'items': [{'articles': [{'article': 'Main_Page', 'views': 9}, {'article': 'Special:Search', 'views': 8},
                                                  {'article': 'Hoover_Dam', 'views': 7}, {'article': 'Wikipedia:About', 'views': 6}]}]})
        self.assertEqual(radar.wiki_articles(raw), [{'title': 'Hoover Dam', 'views': 7}])
        self.assertEqual((radar.wiki_articles('not json'), radar.wiki_articles('{}')), ([], []))

    def test_trend_match_adds_news_points(self):
        import radar
        t = self.topic('hoover dam', []); t['trend'] = True
        self.assertEqual(radar.score_topic(t, [])[1]['news'], 0.5)


# Node imports engine modules the way capture.mjs serves them: 'three' from shared/vendor, and a core file the style lacks
# from shared/src/core (people.js and decoder.js import lib.js, host.js... that only exist there)
ENGINE_HOOK = """
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SK = %r;
registerHooks({ resolve(spec, ctx, next) {
  if (spec === 'three') return { url: 'file://' + SK + '/shared/vendor/three.module.js', shortCircuit: true };
  if (spec.startsWith('three/addons/')) return { url: 'file://' + SK + '/shared/vendor/addons/' + spec.slice(13), shortCircuit: true };
  if (spec.startsWith('./') && ctx.parentURL?.includes('/src/core/')) {
    const url = new URL(spec, ctx.parentURL).href;
    if (!existsSync(fileURLToPath(url))) return { url: 'file://' + SK + '/shared/src/core/' + url.split('/src/core/')[1], shortCircuit: true };
  }
  return next(spec, ctx);
} });
""" % str(SKILL)


def node(js):
    r = subprocess.run(['node', '--input-type=module', '-e', ENGINE_HOOK + js], capture_output=True, text=True)
    if r.returncode: raise AssertionError(r.stderr[-2000:])
    return json.loads(r.stdout.strip().splitlines()[-1])


class PhotoCredit(unittest.TestCase):
    def test_hidden_duplicate_artist_is_dropped(self):
        """Commons repeats a creator in a hidden span; the credit read "Unknown artistUnknown artist" (2026-11-30)"""
        import photos
        self.assertEqual(photos.artist_text('Unknown artist<span style="display: none;">Unknown artist</span>'), 'Unknown artist')
        self.assertEqual(photos.artist_text('<a href="x">Jim  Griffin</a>'), 'Jim Griffin'); self.assertEqual(photos.artist_text(''), 'unknown')


class World(unittest.TestCase):
    """2026-11-30 (the tunnel Short): one-world tools (studio-3d core/world.js, core/tunnel.js). A rail's motion blur never
    spans a hard cut (the frame next to one smeared the whole picture); holes carve exactly their flat-ended cylinder;
    the tunnel axis dips to its low point (where the sump sits) and is level beyond the shafts."""
    def test_rail_blur_stops_at_a_hard_cut_and_measures_a_pan(self):
        out = node("""
const W = await import('%s');
const cut = W.rail([[0, { p: [0, 0, 5], l: [0, 0, 0] }], [1, { p: [0, 0, 4.8], l: [0, 0, 0] }], [1.005, { p: [20, 3, 5], l: [20, 3, 0], ease: 'cut' }], [2, { p: [20, 3, 4.8], l: [20, 3, 0] }]]);
const pan = W.rail([[0, { p: [0, 0, 5], l: [0, 0, 0] }], [0.5, { p: [5, 0, 5], l: [5, 0, 0] }]]);
const a = cut.blur(1.0), b = cut.blur(1.006), c = pan.blur(0.25);
console.log(JSON.stringify({ a: Math.abs(a.dx) + Math.abs(a.dy), b: Math.abs(b.dx) + Math.abs(b.dy), c: Math.abs(c.dx) }));
""" % (SKILL / 'styles/studio-3d/example/src/core/world.js').as_uri())
        self.assertLess(out['a'], 0.01, 'the frame before a cut is smeared by the jump'); self.assertLess(out['b'], 0.01, 'the frame after a cut is smeared by the jump')
        self.assertGreater(out['c'], 0.02, 'a fast pan is no longer measured')

    def test_holes_carve_flat_ended_cylinders(self):
        out = node("""
const W = await import('%s');
const cut = W.cutaway({}, { box: { x: [-50, 50], y: [-20, 20], z: [0, 40] }, holes: 2 });
cut.hole(0, [0, 0, 0], [10, 0, 0], 1);
const r = { inside: cut.inHole([5, 0.5, -0.2]), outside: cut.inHole([5, 1.5, 0]), pastEnd: cut.inHole([10.5, 0, 0]) };
cut.hole(0, null); r.cleared = cut.inHole([5, 0, 0]);
let err = ''; try { cut.hole(2, [0, 0, 0], [1, 0, 0], 1); } catch (e) { err = e.message; }
console.log(JSON.stringify({ ...r, err }));
""" % (SKILL / 'styles/studio-3d/example/src/core/world.js').as_uri())
        self.assertEqual((out['inside'], out['outside'], out['pastEnd'], out['cleared']), (True, False, False, False)); self.assertIn('2 holes', out['err'])

    def test_tunnel_axis_dips_to_its_middle_and_the_river_fits_its_banks(self):
        out = node("""
const T = await import('%s');
console.log(JSON.stringify({ mid: T.axisY(0), shaft: T.axisY(T.TUN.SX), beyond: T.axisY(30), sl: [T.slopeAt(-5), T.slopeAt(5), T.slopeAt(20)], bed: T.bedY(0), bank: T.bedY(20), edge: T.waterEdge, TUN: T.TUN }));
""" % (SKILL / 'styles/studio-3d/example/src/core/tunnel.js').as_uri())
        self.assertLess(out['mid'], out['shaft']); self.assertEqual(out['beyond'], out['shaft'])
        self.assertLess(out['sl'][0], 0); self.assertGreater(out['sl'][1], 0); self.assertEqual(out['sl'][2], 0)
        self.assertLess(out['bed'], out['TUN']['WATER']); self.assertEqual(out['bank'], 0)
        self.assertTrue(out['TUN']['TOE'] < out['edge'] < out['TUN']['BANK'])
        self.assertLess(out['shaft'] + out['TUN']['R'], out['TUN']['BED'], 'the bore must stay under the river bed')


class Car(unittest.TestCase):
    """2026-11-30 (the trunk Short): the sedan kit (studio-3d core/car.js). The trunk must hold a curled adult, the latch must
    hold the striker in its claw's slot when closed and turn the slot down the throat when open (the patent's fork bolt),
    and the release handle's cord spans exactly the two points it is given."""
    def test_latch_holds_the_striker_closed_and_releases_it_open(self):
        out = node("""
const THREE = await import('three');
const C = await import('%s');
const L = C.latch(), s = L.slot, d = s.striker.clone().sub(L.pivot), dist = d.length(), toStriker = Math.atan2(d.y, d.x);
L.set({ open: 1 }); const openA = s.angle + L.claw.rotation.z;
const c = C.cord(); c.span(new THREE.Vector3(1, 2, 0), new THREE.Vector3(1, 1.7, 0.4));
console.log(JSON.stringify({ dist, inner: s.R - s.depth, R: s.R, aim: Math.abs(Math.atan2(Math.sin(toStriker - s.angle), Math.cos(toStriker - s.angle))),
  down: Math.abs(Math.atan2(Math.sin(openA + Math.PI / 2), Math.cos(openA + Math.PI / 2))), len: c.scale.y, CAR: C.CAR }));
""" % (SKILL / 'styles/studio-3d/example/src/core/car.js').as_uri())
        self.assertTrue(out['inner'] < out['dist'] < out['R'], 'closed, the striker must sit inside the claw slot')
        self.assertLess(out['aim'], 0.05, 'closed, the slot must point at the striker')
        self.assertLess(out['down'], 0.35, 'open, the slot must face down the throat so the striker can leave')
        self.assertAlmostEqual(out['len'], 0.5, places=4)
        T = out['CAR']; self.assertGreater(T['SILL'] - T['FLOOR'], 0.45, 'the trunk must hold a curled adult'); self.assertGreater(T['LATCH'][1], T['SILL'])
        self.assertGreater(T['X1'] - T['X0'], 1.0)


class People(unittest.TestCase):
    """2026-11-24: animated people (studio-3d core/people.js). Retargeted clips must keep each bone pointing where the source
    bone points, although the two rigs rest in different poses (T-pose against arms down); feet sit on the shin's end."""
    def test_retarget_matches_bone_directions_across_rest_poses(self):
        out = node("""
const THREE = await import('three');
const { retarget } = await import('%s');
const bone = (name, parent, pos) => { const b = new THREE.Bone(); b.name = THREE.PropertyBinding.sanitizeNodeName(name); b.position.set(...pos); if (parent) parent.add(b); return b; };   // as GLTFLoader names them
// source: a T-pose (arm along +x); target: arms down (arm along -y), a different pelvis height, feet on the root
const sRoot = new THREE.Group(), pelvis = bone('pelvis', null, [0, 1, 0]); sRoot.add(pelvis);
const spine = bone('spine_01', pelvis, [0, 0.2, 0]), ua = bone('upperarm_l', spine, [0.2, 0.3, 0]), la = bone('lowerarm_l', ua, [0.3, 0, 0]), hand = bone('hand_l', la, [0.25, 0, 0]);
const th = bone('thigh_l', pelvis, [0.1, 0, 0]), calf = bone('calf_l', th, [0, -0.45, 0]), ft = bone('foot_l', calf, [0, -0.45, 0]);
const dRoot = new THREE.Group(), root = bone('Root', null, [0, 0, 0]); dRoot.add(root);
const body = bone('Body', root, [0, 0.9, 0]), abd = bone('Abdomen', body, [0, 0.2, 0]), UA = bone('UpperArm.L', abd, [0.18, 0.3, 0]), LA = bone('LowerArm.L', UA, [0, -0.28, 0]), WR = bone('Wrist.L', LA, [0, -0.24, 0]);
const UL = bone('UpperLeg.L', body, [0.1, 0, 0]), LL = bone('LowerLeg.L', UL, [0, -0.42, 0]), FOOT = bone('Foot.L', root, [0.1, 0.06, 0]);
// the clip: the source upper arm swings down 60 degrees and forward 30, the knee bends 90 degrees
const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.5, -1.05)), k = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const clip = new THREE.AnimationClip('t', 1, [new THREE.QuaternionKeyframeTrack('upperarm_l.quaternion', [0, 1], [0, 0, 0, 1, ...q.toArray()]),
  new THREE.QuaternionKeyframeTrack('calf_l.quaternion', [0, 1], [0, 0, 0, 1, ...k.toArray()])]);
const map = [['pelvis', 'Body'], ['spine_01', 'Abdomen'], ['upperarm_l', 'UpperArm.L'], ['lowerarm_l', 'LowerArm.L'], ['hand_l', 'Wrist.L'], ['thigh_l', 'UpperLeg.L'], ['calf_l', 'LowerLeg.L'], ['foot_l', 'Foot.L']];
const rt = retarget(clip, sRoot, dRoot, { map, fps: 10 });
const play = (r, c) => { const m = new THREE.AnimationMixer(r), a = m.clipAction(c); a.play(); a.time = 1; m.update(0); r.updateMatrixWorld(true); };
play(sRoot, clip); play(dRoot, rt);
const dir = (a, b) => b.getWorldPosition(new THREE.Vector3()).sub(a.getWorldPosition(new THREE.Vector3())).normalize();
const ankle = LL.localToWorld(new THREE.Vector3(0, -0.42, 0)), foot = FOOT.getWorldPosition(new THREE.Vector3());
console.log(JSON.stringify({ arm: dir(ua, la).dot(dir(UA, LA)), shin: dir(calf, ft).dot(dir(LL, FOOT)), footGap: ankle.distanceTo(foot), tracks: rt.tracks.length }));
""" % (SKILL / 'styles/studio-3d/example/src/core/people.js').as_uri())
        self.assertGreater(out['arm'], 0.999, 'the retargeted upper arm points elsewhere than the source arm')
        self.assertLess(out['footGap'], 0.07, 'the foot left the end of the shin')   # the rest offset of the foot (6 cm) is kept

    def test_motion_capture_clip_walks_in_place_and_loops_without_a_pop(self):
        """2026-11-24 realistic people: a Rocketbox walk travels forward in the capture; made in place, its travel becomes
        its speed (feet stay planted), and a loop whose last pose differs from its first is cross-faded, never popping"""
        out = node("""
const THREE = await import('three');
const { prepareClip } = await import('%s');
const n = 37, T = [...Array(n)].map((_, i) => (i / (n - 1)) * 1.2);
const root = new THREE.VectorKeyframeTrack('Bip01.position', T, T.flatMap((t) => [0.01, 0.9 + 0.02 * Math.sin(t * 10.5), t * 1.0]));   // 1 m/s forward
const q = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a).toArray();
const arm = new THREE.QuaternionKeyframeTrack('Bip01_L_UpperArm.quaternion', T, T.flatMap((t) => q(0.6 * t)));   // ends 0.72 rad away from its start
const still = new THREE.QuaternionKeyframeTrack('Bip01_Head.quaternion', [0], q(0.1));
const src = new THREE.AnimationClip('m_walk', 1.2, [root, arm, still, new THREE.QuaternionKeyframeTrack('Bip01_Tail.quaternion', [0], q(0))]);
const c = prepareClip(src, { ratio: 0.9, move: true, bones: new Set(['Bip01', 'Bip01_L_UpperArm', 'Bip01_Head']) });
const tr = (name) => c.tracks.find((x) => x.name === name), z = tr('Bip01.position').values.filter((_, i) => i %% 3 === 2);
const A = tr('Bip01_L_UpperArm.quaternion').values, first = new THREE.Quaternion().fromArray(A, 0), last = new THREE.Quaternion().fromArray(A, A.length - 4);
const idle = prepareClip(new THREE.AnimationClip('m_idle', 10, [new THREE.QuaternionKeyframeTrack('Bip01_L_UpperArm.quaternion', [0, 10], [...q(0), ...q(0.5)])]));
console.log(JSON.stringify({ speed: c.userData.speed, zRange: Math.max(...z) - Math.min(...z), wrap: first.angleTo(last), names: c.tracks.map((x) => x.name), dur: c.duration, idleDur: idle.duration }));
""" % (SKILL / 'styles/studio-3d/example/src/core/people.js').as_uri())
        self.assertAlmostEqual(out['speed'], 0.9, places=2)   # 1 m/s scaled to the avatar's legs
        self.assertLess(out['zRange'], 0.01, 'the walk still travels forward')
        self.assertLess(out['wrap'], 0.02, 'the loop pops: its last pose is not its first')
        self.assertNotIn('Bip01_Tail.quaternion', out['names']); self.assertIn('Bip01_Head.quaternion', out['names'])
        self.assertAlmostEqual(out['dur'], 1.08, places=3); self.assertAlmostEqual(out['idleDur'], 9.5, places=3)

    def test_acts_resolve_per_rig_and_scenes_load_the_right_library(self):
        out = node("""
const P = await import('%s');
console.log(JSON.stringify({ clapReal: P.spec('clap', 'real'), clapToon: P.spec('clap', 'toon'), carry: P.spec('carry', 'real'), fold: P.spec('fold', 'real'), type: P.spec('type', 'toon').base,
  libsReal: P.libsFor(['fold', 'type'], 'real'), libsToon: P.libsFor(['idle', 'type'], 'toon'), charsReal: P.charsFor(['suit-m', 'business-female-02', 'nobody'], 'real'), charsToon: P.charsFor(['suit-m'], 'toon'),
  pools: Object.values(P.AVATARS).every((l) => l.length > 0), kinds: P.KINDS.every((k) => P.AVATARS[k]), avatars: P.AVATAR_LIST }));
""" % (SKILL / 'styles/studio-3d/example/src/core/people.js').as_uri())
        self.assertEqual(out['clapReal'].get('rb'), 'claphands_01'); self.assertEqual(out['clapToon']['ik'], 'clap')
        self.assertEqual((out['carry']['base'], out['carry']['ik'], out['carry']['move']), ('walk', 'carry', True))
        self.assertEqual(out['fold']['lib'], 'anim-ual2'); self.assertEqual(out['type'], 'sit')
        self.assertEqual(sorted(out['libsReal']), ['anim-rb', 'anim-ual2']); self.assertEqual(out['libsToon'], ['anim-ual1'])
        self.assertEqual(out['charsReal'], ['char-rb-business-male-01', 'char-rb-business-male-05', 'char-rb-business-male-04', 'char-rb-business-female-02'])
        self.assertEqual(out['charsToon'], ['char-suit-m']); self.assertTrue(out['pools'] and out['kinds'])
        # every avatar people.js can pick is converted by rocketbox.py and credited (scripted3d.js LIBRARY)
        import rocketbox
        self.assertEqual(sorted(out['avatars']), sorted(rocketbox.AVATARS))
        lib = (SKILL / 'styles/studio-3d/example/src/core/scripted3d.js').read_text()
        self.assertTrue(all(f"'char-rb-{a}'" in lib for a in out['avatars']) and "'anim-rb'" in lib)

    def test_decoder_window_is_4_3_unless_asked(self):
        out = node("""
const D = await import('%s');
const a = D.decoderFrame({}), h43 = D.DEC.winH, b = D.decoderFrame({ decoder: { window: '16:9' } }), h169 = D.DEC.winH;
let bad = ''; try { D.decoderFrame({ decoder: { window: '1:1' } }); } catch (e) { bad = String(e.message); }
console.log(JSON.stringify({ a, h43, b, h169, bad }));
""" % (SKILL / 'styles/studio-3d/example/src/core/decoder.js').as_uri())
        self.assertEqual((out['a'], out['h43']), ([1440, 1080], 810)); self.assertEqual((out['b'], out['h169']), ([1920, 1080], 608))
        self.assertIn('4:3', out['bad'])

    def test_sheet_highlights_its_row_only_after_the_cue(self):
        """2026-11-24: a comment swallowed the row fill, so the highlighted row never showed"""
        out = node("""
const { sheet } = await import('%s');
const run = (t) => { const fills = []; let fs = ''; const c = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'fillRect' ? () => fills.push(fs) : o[k] ?? (() => {})), set: (o, k, v) => { if (k === 'fillStyle') fs = v; o[k] = v; return true; } });
  sheet({ title: 'Budget', cols: ['Item', 'Pay'], rows: [['Rent', '$1,450'], ['Pay', '+3%%']], hi: { row: 1, at: 2 } })(c, 1600, 1000, t); return fills; };
console.log(JSON.stringify({ before: run(1.9), after: run(2.1) }));
""" % (SKILL / 'styles/studio-3d/example/src/core/models.js').as_uri())
        self.assertNotIn('#F5B800', out['before']); self.assertEqual(out['after'].count('#F5B800'), 1)
        self.assertGreaterEqual(len(out['after']), 6, 'rows were not filled')

    def test_decoder_headline_markup(self):
        out = node("""
const { markWords } = await import('%s');
console.log(JSON.stringify(markWords('Why your *pay* falls *behind*, *fast*!')));
""" % (SKILL / 'styles/studio-3d/example/src/core/decoder.js').as_uri())
        self.assertEqual([w['w'] for w in out], ['Why', 'your', 'pay', 'falls', 'behind,', 'fast!'])
        self.assertEqual([w['c'] for w in out if w['c'] != '#FFFFFF'], ['#FF3B30', '#FFD23F', '#FF3B30'])


class Motion(unittest.TestCase):
    """2026-11-25: the CC0 acting library (Mesh2Motion, anim-m2m, scripts/motions.py) and core/motion.js, which poses a
    person from shot code. Frames must stay pure functions of time (the order probe), a fall's travel must carry into the
    clip that follows, and every act must name a clip the library installs."""
    # a person on a tiny Biped skeleton and a Mesh2Motion-style source skeleton, served to people.js by a stub library.js
    WORLD = r"""
registerHooks({ resolve(spec, ctx, next) {   // registered after ENGINE_HOOK, so asked first
  if (spec === './library.js') return { url: 'data:text/javascript,export const gltfNow = (n) => { const g = globalThis.__LIB[n]; if (!g) throw new Error("not preloaded " + n); return g; };', shortCircuit: true };
  return next(spec, ctx);
} });
const THREE = await import('three');
const node = (name, parent, pos) => { const o = new THREE.Object3D(); o.name = THREE.PropertyBinding.sanitizeNodeName(name); o.position.set(...pos); if (parent) parent.add(o); return o; };
const avatar = new THREE.Group(), bip = node('Bip01', avatar, [0, 0.95, 0]), pel = node('Bip01 Pelvis', bip, [0, 0, 0]);
let sp = node('Bip01 Spine', pel, [0, 0.1, 0]); const s1 = node('Bip01 Spine1', sp, [0, 0.15, 0]), s2 = node('Bip01 Spine2', s1, [0, 0.15, 0]);
const neck = node('Bip01 Neck', s2, [0, 0.15, 0]), head = node('Bip01 Head', neck, [0, 0.1, 0]); node('Bip01 MJaw', head, [0, 0, 0.05]);
for (const [S, x] of [['L', 1], ['R', -1]]) {
  const c = node(`Bip01 ${S} Clavicle`, s2, [0.05 * x, 0.12, 0]), u = node(`Bip01 ${S} UpperArm`, c, [0.15 * x, 0, 0]), f = node(`Bip01 ${S} Forearm`, u, [0, -0.28, 0]);
  const h = node(`Bip01 ${S} Hand`, f, [0, -0.25, 0]); node(`Bip01 ${S} Finger2`, h, [0, -0.08, 0]);
  const th = node(`Bip01 ${S} Thigh`, pel, [0.1 * x, 0, 0]), ca = node(`Bip01 ${S} Calf`, th, [0, -0.45, 0]), ft = node(`Bip01 ${S} Foot`, ca, [0, -0.42, 0]); node(`Bip01 ${S} Toe0`, ft, [0, -0.06, 0.12]);
}
const src = new THREE.Group(), root = node('root', src, [0, 0, 0]), pv = node('pelvis', root, [0, 0.9, 0]);
let prev = pv; for (const n of ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']) prev = node(n, prev, [0, 0.12, 0]);
for (const [S, x] of [['l', 1], ['r', -1]]) {
  const c = node(`clavicle_${S}`, pv.children[0].children[0].children[0], [0.05 * x, 0.1, 0]), u = node(`upperarm_${S}`, c, [0.15 * x, 0, 0]), f = node(`lowerarm_${S}`, u, [0.28 * x, 0, 0]);
  const h = node(`hand_${S}`, f, [0.25 * x, 0, 0]); node(`middle_01_${S}`, h, [0.08 * x, 0, 0]);
  const th = node(`thigh_${S}`, pv, [0.1 * x, 0, 0]), ca = node(`calf_${S}`, th, [0, -0.44, 0]); node(`foot_${S}`, ca, [0, -0.43, 0]);
}
const q = (ax, a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax), a).toArray();
const T = [0, 0.5, 1, 1.5, 2];
const fall = new THREE.AnimationClip('fall_back', 2, [new THREE.VectorKeyframeTrack('pelvis.position', T, T.flatMap((t) => [0, 0.9 - 0.375 * t, -0.3 * t])),
  new THREE.QuaternionKeyframeTrack('upperarm_l.quaternion', T, T.flatMap((t) => q([0, 0, 1], 0.6 * t)))]);
const getup = new THREE.AnimationClip('get_up', 2, [new THREE.VectorKeyframeTrack('pelvis.position', T, T.flatMap((t) => [0, 0.15 + 0.375 * t, 0]))]);
const idle = new THREE.AnimationClip('m_idle_neutral_01', 2, [new THREE.VectorKeyframeTrack('Bip01.position', T, T.flatMap((t) => [0, 0.95 + 0.01 * Math.sin(t * 3), 0])),
  new THREE.QuaternionKeyframeTrack('Bip01_L_UpperArm.quaternion', T, T.flatMap((t) => q([1, 0, 0], 0.2 * Math.sin(t * 2))))]);
globalThis.__LIB = { 'char-rb-male-adult-12': { scene: avatar, animations: [] }, 'anim-rb': { scene: new THREE.Group(), animations: [idle] }, 'anim-m2m': { scene: src, animations: [fall, getup] } };
const P = await import('@PEOPLE@'), M = await import('@MOTION@');
const crowd = P.people(new THREE.Scene()), p = crowd.add('male-adult-12', { at: [0.5, -1], face: 0.7, seed: 3 });
const snap = () => { p.root.updateMatrixWorld(true); const out = []; p.o.traverse((o) => out.push(...o.quaternion.toArray(), ...o.getWorldPosition(new THREE.Vector3()).toArray())); return out; };
const hip = () => p.mover.getWorldPosition(new THREE.Vector3());
"""

    def run_world(self, js):
        core = SKILL / 'styles/studio-3d/example/src/core'
        return node(self.WORLD.replace('@PEOPLE@', (core / 'people.js').as_uri()).replace('@MOTION@', (core / 'motion.js').as_uri()) + js)

    def test_poses_are_pure_functions_of_time(self):
        out = self.run_world("""
const plan = [[0, 'idle'], [0.4, 'fall'], [2.6, 'getup']], times = [0.1, 0.55, 1.3, 2.7, 3.9];
const pose = (t) => { M.act(p, plan, t); M.reachTo(p, 'R', [0.2, 1.4, 0.3]); return snap(); };
const forward = times.map(pose), backward = [...times].reverse().map(pose).reverse();
const mixed = times.map((t) => { pose(7.7); M.act(p, 'fall', 0.3, { from: 0, w: 0.5 }); return pose(t); });
const same = (a, b) => a.every((f, i) => f.every((v, j) => v === b[i][j]));
console.log(JSON.stringify({ backward: same(forward, backward), mixed: same(forward, mixed), moved: forward[0].some((v, j) => v !== forward[3][j]) }));
""")
        self.assertTrue(out['backward'] and out['mixed'], 'a pose depends on the frame drawn before it')
        self.assertTrue(out['moved'])

    def test_a_fall_carries_its_travel_into_the_next_clip(self):
        """without the carry the body slid half a metre back to its starting spot while getting up (2026-11-25 test sheet)"""
        out = self.run_world("""
const plan = [[0, 'idle'], [0.2, 'fall'], [3, 'getup']];
const at = (t) => { M.act(p, plan, t); return hip(); };
const down = at(2.99), mid = at(3.15), up = at(3.6), start = at(0.1);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const none = (t) => { M.act(p, [[0, 'getup']], t, { place: { x: 0.5, z: -1, face: 0.7 } }); return hip(); };
console.log(JSON.stringify({ downFromStart: flat(down, start), jumpMid: flat(down, mid), jumpUp: flat(down, up), withoutCarry: flat(down, none(0.5)), carried: M.carried(p, plan, 3.6) }));
""")
        self.assertGreater(out['downFromStart'], 0.4, 'the fall did not travel')
        self.assertLess(out['jumpMid'], 0.03); self.assertLess(out['jumpUp'], 0.03)
        self.assertGreater(out['withoutCarry'], 0.4)

    def test_timeline_and_mix_weights(self):
        out = node("""
const M = await import('%s');
const w = (L) => L.map(([A, k]) => [A.name, +k.toFixed(3), A.t]);
const tl = [[0, 'walk', { v: 1.2 }], [2, 'fall'], [5, 'getup', { blend: 1 }]];
console.log(JSON.stringify({ one: w(M.layersAt('walk', 3, { from: 1, speed: 2 })), before: w(M.layersAt(tl, 1.9)), half: w(M.layersAt(tl, 2.175)), after: w(M.layersAt(tl, 3)),
  slow: w(M.layersAt(tl, 5.5)), mix: w(M.layersAt([['tread', 3], ['help', 1]], 1)), v: M.layersAt(tl, 1)[0][0].v }));
""" % (SKILL / 'styles/studio-3d/example/src/core/motion.js').as_uri())
        self.assertEqual(out['one'], [['walk', 1, 1]])
        self.assertEqual(out['before'], [['walk', 1, 0]]); self.assertEqual(out['half'], [['walk', 0.5, 0], ['fall', 0.5, 2]])
        self.assertEqual(out['after'], [['walk', 0, 0], ['fall', 1, 2]]); self.assertEqual(out['slow'], [['fall', 0.5, 2], ['getup', 0.5, 5]])
        self.assertEqual(out['mix'], [['tread', 0.75, 0], ['help', 0.25, 0]]); self.assertEqual(out['v'], 1.2)

    def test_every_act_names_an_installed_clip_and_is_credited(self):
        import motions
        out = node("""
const P = await import('%s');
console.log(JSON.stringify({ m2m: Object.entries(P.ACTS).filter(([, a]) => a.lib === 'anim-m2m').map(([n, a]) => [n, a.clip]), raw: P.spec('anim-m2m/walk_back'), rb: P.spec('anim-rb/idle_look_around_01'),
  libs: P.libsFor(['fall', 'idle'], 'real'), bad: (() => { try { P.spec('nope'); return ''; } catch (e) { return String(e.message); } })() }));
""" % (SKILL / 'styles/studio-3d/example/src/core/people.js').as_uri())
        clips = set(motions.CLIPS.values())
        self.assertEqual(len(clips), len(motions.CLIPS), 'two Mesh2Motion files share a clip name')
        self.assertGreater(len(out['m2m']), 40)
        self.assertEqual([n for n, c in out['m2m'] if c not in clips], [], 'acts name clips motions.py does not install')
        self.assertEqual(out['raw'], {'lib': 'anim-m2m', 'clip': 'walk_back'}); self.assertEqual(out['rb'], {'rb': 'idle_look_around_01'})
        self.assertEqual(sorted(out['libs']), ['anim-m2m', 'anim-rb']); self.assertIn('unknown act', out['bad'])
        self.assertIn('CC0', motions.LICENCE); self.assertRegex(motions.COMMIT, r'^[0-9a-f]{40}$')
        self.assertIn("'anim-m2m'", (SKILL / 'styles/studio-3d/example/src/core/scenes3d.js').read_text())   # listed with the CC0 libraries scenes may load

    def test_merged_clips_keep_each_channels_own_key_times(self):
        """2026-11-25: merge_clips shared one time list between channels with the same number of keys; Mesh2Motion's
        channels have their own key times, so bones played at the wrong moments (up to 0.1 off in a quaternion)"""
        import struct
        from models3d import pack_glb, read_gltf
        from rocketbox import merge_clips
        floats = lambda v: struct.pack(f'<{len(v)}f', *v)
        chunks = [floats([0, 1]), floats([0, 0, 0, 1, 0, 0.5, 0, 0.87]), floats([0, 2]), floats([0, 0, 0, 1, 0.5, 0, 0, 0.87]), floats([0, 0.9, 0, 0, 0.5, -0.3])]
        buf, views = b'', []
        for c in chunks: views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(c)}); buf += c
        acc = lambda i, n, t: {'bufferView': i, 'componentType': 5126, 'count': n, 'type': t}
        J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'pelvis', 'children': [1]}, {'name': 'spine_01'}],
             'accessors': [acc(0, 2, 'SCALAR'), acc(1, 2, 'VEC4'), acc(2, 2, 'SCALAR'), acc(3, 2, 'VEC4'), acc(4, 2, 'VEC3')], 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}],
             'animations': [{'name': 'clip', 'samplers': [{'input': 0, 'output': 1}, {'input': 2, 'output': 3}, {'input': 0, 'output': 4}],
                             'channels': [{'sampler': 0, 'target': {'node': 0, 'path': 'rotation'}}, {'sampler': 1, 'target': {'node': 1, 'path': 'rotation'}}, {'sampler': 2, 'target': {'node': 0, 'path': 'translation'}}]}]}
        with tempfile.TemporaryDirectory() as d:
            src, out = Path(d) / 'a.glb', Path(d) / 'm.glb'; src.write_bytes(pack_glb(J, [buf]))
            merge_clips([src], out, move=('pelvis',))
            M, bufs = read_gltf(out)
        A = M['animations'][0]; ends = {M['nodes'][c['target']['node']]['name'] + '.' + c['target']['path']: M['accessors'][A['samplers'][c['sampler']]['input']]['max'][0] for c in A['channels']}
        self.assertEqual(ends, {'pelvis.rotation': 1.0, 'spine_01.rotation': 2.0, 'pelvis.translation': 1.0})


class Presenter(unittest.TestCase):
    """2026-11-24: the realistic channel presenter (shared core/presenter3d.js, planned by core/presenter.js). Frames render
    in any order in parallel browsers, so his whole performance (gestures, blinks, eye movements, mouth shapes, the talking
    clip and its stretch) must be a pure function of film time; "host": "toon" keeps the cartoon."""
    WORDS = [{'w': 'I', 'line': 0, 's': 0.2, 'e': 0.3}, {'w': 'counted', 'line': 0, 's': 0.32, 'e': 0.8}, {'w': 'three', 'line': 0, 's': 0.82, 'e': 1.3},
             {'w': 'things.', 'line': 0, 's': 1.32, 'e': 1.9}, {'w': 'Why', 'line': 1, 's': 3.0, 'e': 3.3}, {'w': 'four', 'line': 1, 's': 3.32, 'e': 3.6},
             {'w': 'billion?', 'line': 1, 's': 3.62, 'e': 4.3}, {'w': 'Look', 'line': 2, 's': 5.5, 'e': 5.8}, {'w': 'here.', 'line': 2, 's': 5.82, 'e': 6.2},
             {'w': 'Never', 'line': 3, 's': 8.0, 'e': 8.5}, {'w': 'again.', 'line': 3, 's': 8.52, 'e': 9.0}]
    LINES = [{'text': 'I counted three things.'}, {'text': 'Why four billion?'}, {'text': 'Look here.'}, {'text': 'Never again.'}]

    def run_js(self, body):
        return node("""
const P = await import('%s'), R = await import('%s');
const words = %s, lines = %s;
%s""" % ((SKILL / 'shared/src/core/presenter.js').as_uri(), (SKILL / 'shared/src/core/presenter3d.js').as_uri(), json.dumps(self.WORDS), json.dumps(self.LINES), body))

    def test_gestures_come_from_the_words(self):
        out = self.run_js("console.log(JSON.stringify(P.speechPlan(words, lines).map((p) => p.g)));")
        # a number word counts on the fingers; "four billion" is no count (a size), so the question shrugs; "look" points
        self.assertEqual(out, [{'kind': 'count', 'n': 3}, {'kind': 'shrug'}, {'kind': 'point'}, {'kind': 'chop'}])

    def test_performance_is_a_pure_function_of_time(self):
        out = self.run_js("""
const ts = [...Array(400)].map((_, i) => (i * 0.0731) % 29), dur = () => 30;
const run = (order) => order.map((t) => JSON.stringify([P.blinkOf(t, 1.7), P.saccadeOf(t, 3), P.visemesAt(t, words), R.talkLayers(t, undefined, dur),
  P.phraseAt(t, P.speechPlan(words, lines)).i, P.nodAt(t, words), P.talkAt(t, P.speechPlan(words, lines))]));
const a = run(ts), b = run([...ts].reverse()).reverse();
// blinks: irregular (not a fixed period), and closed fully at least once in 20 s
const closes = []; for (let t = 0; t < 20; t += 0.01) { if (P.blinkOf(t, 1.7) > 0.98 && (!closes.length || t - closes.at(-1) > 0.3)) closes.push(+t.toFixed(2)); }
const gaps = closes.slice(1).map((t, i) => +(t - closes[i]).toFixed(2));
// the talking base: one clip and stretch per 6.5 s block, cross-faded at block starts, every time inside the clip
const L = [0, 3, 6.6, 6.9, 13.2].map((t) => R.talkLayers(t, ['a', 'b', 'c'], () => 20));
console.log(JSON.stringify({ same: a.every((x, i) => x === b[i]), gaps, L }));""")
        self.assertTrue(out['same'], 'a frame depends on which frame was drawn before it')
        self.assertGreaterEqual(len(out['gaps']), 4); self.assertGreater(len(set(out['gaps'])), 2, 'blinks keep a metronome beat')
        self.assertTrue(all(1.0 < g < 7.5 or abs(g - 0.36) < 0.02 for g in out['gaps']), out['gaps'])   # 0.36 s: a double blink
        L = out['L']
        self.assertEqual(len(L[0]), 1); self.assertEqual(len(L[2]), 2, 'no cross-fade at the block start')
        self.assertAlmostEqual(L[2][0][2] + L[2][1][2], 1, places=6); self.assertEqual(L[1][0][0], L[0][0][0])
        self.assertTrue(all(0 <= x[1] <= 20 for l in L for x in l))

    def test_visemes_follow_the_spelling(self):
        out = self.run_js("""console.log(JSON.stringify({ money: P.visemeSeq('money'), three: P.visemeSeq('three'), chart: P.visemeSeq('chart'),
  mid: P.visemesAt(0.56, words), gap: P.visemesAt(2.5, words) }));""")
        self.assertEqual(out['money'], ['PP', 'O', 'nn', 'E', 'I']); self.assertEqual(out['three'], ['TH', 'RR', 'I']); self.assertEqual(out['chart'], ['CH', 'aa', 'RR', 'DD'])
        self.assertGreater(out['mid']['jaw'], 0, 'the mouth is shut in the middle of a word'); self.assertEqual(out['gap'], {'jaw': 0})

    def test_toon_opt_out_and_bad_values(self):
        out = self.run_js("""let bad = ''; try { R.hostStyle({ host: 'robot' }); } catch (e) { bad = e.message; }
console.log(JSON.stringify({ def: R.hostStyle({}), toon: R.hostStyle({ host: 'toon' }), bad, models: R.HOST_MODELS }));""")
        self.assertEqual((out['def'], out['toon']), ('real', 'toon')); self.assertIn('toon', out['bad'])
        self.assertEqual(out['models'], ['char-host', 'anim-host'])
        # the presenter is never one of the crowd's avatars (he would show up as an extra)
        import rocketbox
        self.assertNotIn(rocketbox.HOST.split('/')[-1].lower().replace('_', '-'), rocketbox.AVATARS)


CHROME = next((c for c in ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
                             'C:/Program Files/Google/Chrome/Application/chrome.exe'] if Path(c).exists()), None)


@unittest.skipUnless(CHROME, 'needs Chrome (capture.mjs)')
class BlankPicture(unittest.TestCase):
    """2026-11-24: four render browsers under heavy GPU load lost their WebGL contexts one by one, and half of a Short
    rendered with an empty 3D window, silently. A lost context must fail check and the render (after redrawing in fresh
    browsers), and a failed render must not leave a half-written film."""
    def test_lost_gpu_context_fails_loudly(self):
        with tempfile.TemporaryDirectory() as d:
            P = Path(d); (P / 'src').mkdir()
            (P / 'script.json').write_text(json.dumps({'style': 'studio-3d', 'duration': 2.5, 'title': 'context loss probe'}))
            (P / 'src/shots.js').write_text("""import * as THREE from 'three';
export async function buildShots(script, E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a7bd5'); const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 10);
  return [{ id: 'S1', at: 0, scene, cam, update(lt) { if (lt > 1.2) E.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext(); return { aperture: 0 }; } }];
}""")
            cap = str(SKILL / 'tools/capture.mjs')
            r = subprocess.run(['node', cap, 'check'], cwd=d, capture_output=True, text=True, timeout=180)
            self.assertIn('CHECK FAILED', r.stdout); self.assertIn('WebGL context lost', r.stdout)
            r = subprocess.run(['node', cap, 'video', 'renders/x.mp4'], cwd=d, capture_output=True, text=True, timeout=300, env={**__import__('os').environ, 'JOBS': '1'})
            self.assertNotEqual(r.returncode, 0); self.assertIn('redrawing in a fresh browser', r.stdout)
            self.assertFalse((P / 'renders/x.mp4').exists(), 'a failed render left a film behind')


class ModelImport(unittest.TestCase):
    """models3d.py import (2026-11-24): a hand-downloaded CC0 character repacked as a compact .glb; --drop leaves a prop out
    (the suit character's pistol) and its buffers go with it; --anims-only keeps just the skeleton and the clips."""
    def gltf(self):
        import base64, struct as st
        pos = st.pack('<9f', 0, 0, 0, 1, 0, 0, 0, 1, 0); gun = st.pack('<9f', 0, 0, 0, 2, 0, 0, 0, 2, 0); times = st.pack('<2f', 0, 1); rot = st.pack('<8f', 0, 0, 0, 1, 0, 0.7071, 0, 0.7071)
        blob = pos + gun + times + rot
        views = [{'buffer': 0, 'byteOffset': 0, 'byteLength': 36}, {'buffer': 0, 'byteOffset': 36, 'byteLength': 36}, {'buffer': 0, 'byteOffset': 72, 'byteLength': 8}, {'buffer': 0, 'byteOffset': 80, 'byteLength': 32}]
        acc = [{'bufferView': 0, 'componentType': 5126, 'count': 3, 'type': 'VEC3'}, {'bufferView': 1, 'componentType': 5126, 'count': 3, 'type': 'VEC3'},
               {'bufferView': 2, 'componentType': 5126, 'count': 2, 'type': 'SCALAR'}, {'bufferView': 3, 'componentType': 5126, 'count': 2, 'type': 'VEC4'}]
        return {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0, 1, 2]}],
                'nodes': [{'name': 'Body', 'mesh': 0}, {'name': 'Pistol', 'mesh': 1}, {'name': 'Hips'}],
                'meshes': [{'primitives': [{'attributes': {'POSITION': 0}}]}, {'primitives': [{'attributes': {'POSITION': 1}}]}],
                'animations': [{'name': 'Wave', 'samplers': [{'input': 2, 'output': 3}], 'channels': [{'sampler': 0, 'target': {'node': 2, 'path': 'rotation'}}]}],
                'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(blob).decode()}]}

    def read(self, f):
        import struct as st
        b = f.read_bytes(); n = st.unpack_from('<I', b, 12)[0]; return json.loads(b[20:20 + n]), len(b)

    def test_drop_and_anims_only(self):
        with tempfile.TemporaryDirectory() as d:
            src = Path(d) / 'Suit.gltf'; src.write_text(json.dumps(self.gltf()))
            env = {'FACELESS_HOME': d, 'PATH': '/usr/bin:/bin'}
            args = ['--title', 'T', '--author', 'Quaternius', '--url', 'https://quaternius.com']
            subprocess.run(PY + [str(SKILL / 'scripts/models3d.py'), 'import', str(src), 'char-x', '--drop', 'Pistol', *args], check=True, capture_output=True, env=env)
            J, size = self.read(Path(d) / 'models/char-x/scene.glb')
            self.assertEqual(len(J['meshes']), 1); self.assertNotIn('mesh', J['nodes'][1]); self.assertEqual(J['buffers'][0]['byteLength'], 36 + 8 + 32)
            credit = json.loads((Path(d) / 'models/char-x/model.json').read_text())
            self.assertEqual((credit['license'], credit['animations']), ('CC0 Public Domain', ['Wave']))
            subprocess.run(PY + [str(SKILL / 'scripts/models3d.py'), 'import', str(src), 'anim-x', '--anims-only', *args], check=True, capture_output=True, env=env)
            J, _ = self.read(Path(d) / 'models/anim-x/scene.glb')
            self.assertNotIn('meshes', J); self.assertEqual(J['buffers'][0]['byteLength'], 40); self.assertEqual(J['animations'][0]['name'], 'Wave')
            r = subprocess.run(PY + [str(SKILL / 'scripts/models3d.py'), 'import', str(src), 'bad', '--license', 'CC BY-NC', *args], capture_output=True, text=True, env=env)
            self.assertNotEqual(r.returncode, 0)   # never a non-commercial licence


class ActionCameraPlan(unittest.TestCase):
    """2026-11-25: Studio 3D Shorts plan what moves ("act") and the camera ("cam") per line; engage.py enforces it for new videos"""
    def plan(self, cams, **over):
        S = short_script(style='studio-3d', format='short', made='2026-11-25', **over)
        S['lines'] = [dict(ln, act='the bar sags and drips', cam=c) for ln, c in zip(S['lines'], cams + ['push'] * (len(S['lines']) - len(cams)))]
        return S

    def test_good_plan_passes(self):
        out = engage(self.plan(['push', 'orbit', 'push', 'static', 'crane']))
        self.assertIn('ok   plan: every line has "act"', out); self.assertNotIn('FAIL plan', out)

    def test_missing_act_or_cam_fails(self):
        S = self.plan(['push', 'orbit', 'pan', 'tilt', 'crane']); del S['lines'][1]['act']; S['lines'][2]['cam'] = 'zoom'
        out = engage(S)
        self.assertIn('FAIL plan: every line has "act"', out); self.assertIn('(missing or unknown on line(s) 2)', out)

    def test_two_static_in_a_row_fails(self):
        self.assertIn('FAIL plan: never "static" on two lines in a row', engage(self.plan(['push', 'static', 'static', 'pan', 'tilt'])))

    def test_third_same_move_in_a_row_fails(self):
        out = engage(self.plan(['orbit', 'push', 'push+tilt', 'push', 'pan']))
        self.assertIn('FAIL plan: the same camera move on at most 2 lines in a row', out)
        self.assertNotIn('FAIL plan', engage(self.plan(['push', 'push', 'orbit', 'push', 'push'])))   # two in a row is fine

    def test_older_videos_and_wide_and_other_styles_are_exempt(self):
        def bare(**over):   # a script without act/cam on its lines
            S = short_script(style='studio-3d', format='short', made='2026-11-25'); S.update(over); return S
        self.assertIn('FAIL plan: every line has "act"', engage(bare()))                    # new video, no plan
        self.assertNotIn('plan:', engage(short_script(style='studio-3d', format='short')))  # no "made": a video from before the rule
        self.assertNotIn('plan:', engage(bare(made='2026-11-24')))
        self.assertNotIn('plan:', engage(bare(format='wide')))
        self.assertNotIn('plan:', engage(bare(style='inside-out')))


class EndCard(unittest.TestCase):
    """2026-12-03 (owner): Shorts "just end unexpectedly"; after the payoff they ask, point to the full video and show the card"""
    def short(self, **over):
        S = short_script(made='2026-12-03'); L = S['lines']
        for ln in L: ln.pop('payoff', None); ln.pop('loop', None); ln.pop('cta', None) if ln.get('cta') == 'end' else None
        L[3]['payoff'] = True
        L[4].update(text='Would you go down there? Tell me below, and subscribe for the next machine.', cta='end', end_card=True)
        S['outro'] = 1.5; S.update(over); return S

    def test_good_end_block_passes(self):
        out = engage(self.short())
        for r in ('1-2 "cta": "end" lines', 'the end lines ask', 'an end line has "end_card"'): self.assertIn('ok   ending: ' + r, out)

    def test_missing_asks_fail(self):
        S = self.short(); S['lines'][4]['text'] = 'That is how the door holds.'
        self.assertIn('FAIL ending: the end lines ask a real question', engage(S))

    def test_no_card_or_short_hold_fails(self):
        S = self.short(outro=0.5); self.assertIn('FAIL ending: an end line has "end_card"', engage(S))
        S = self.short(); S['lines'][4].pop('end_card'); self.assertIn('FAIL ending: an end line has "end_card"', engage(S))

    def test_full_video_needs_a_link_line(self):
        S = self.short(); S.setdefault('upload', {})['related'] = {'title': 'How the dam was built', 'url': 'https://youtu.be/x'}
        self.assertIn('FAIL ending: the full video is pointed to', engage(S))
        S['lines'][4]['link'] = 'FULL VIDEO: LINK BELOW'; self.assertIn('ok   ending: the full video is pointed to', engage(S))

    def test_older_shorts_keep_the_loop_rule(self):
        S = self.short(made='2026-11-25'); S['lines'][4].pop('end_card')
        self.assertIn('ending: the last line has "loop": true', engage(S))


class ShortEnding(unittest.TestCase):
    """2026-11-25 (owner): Shorts keep the answer for the end, turn the story often and loop back into line 0"""
    def short(self, **over):
        S = short_script(made='2026-11-25')
        L = S['lines']
        for ln in L: ln.pop('payoff', None)
        L[4]['payoff'] = True; L[1]['rehook'] = True; L[2]['rehook'] = True; L[4]['loop'] = True; L[4]['text'] = 'So who keeps the rest?'
        S.update(over); return S

    def test_good_ending_passes(self):
        out = engage(self.short()); self.assertNotIn('FAIL ending', out); self.assertIn('ok   ending: the last line', out)

    def test_early_payoff_fails(self):
        S = self.short(); S['lines'][4].pop('payoff'); S['lines'][1]['payoff'] = True
        self.assertIn('FAIL ending: the main "payoff"', engage(S))

    def test_missing_rehook_fails(self):
        S = self.short()
        for ln in S['lines']: ln.pop('rehook', None); ln.pop('open_loop', None); ln['text'] += ' ' + 'and so it goes on and on ' * 3   # about 40 s with no turn
        self.assertIn('FAIL ending: a "rehook"', engage(S))

    def test_outro_or_missing_loop_fails(self):
        S = self.short(); S['lines'][4]['text'] = 'Subscribe for more.'
        self.assertIn('FAIL ending: the last line', engage(S))
        S = self.short(); S['lines'][4].pop('loop'); self.assertIn('FAIL ending: the last line', engage(S))

    def test_unfinished_last_sentence_fails(self):
        """2026-12-01 (owner): endings that stopped mid-sentence to run into line 0 felt cut off"""
        S = self.short(); S['lines'][4]['text'] = 'Send this to the friend who thinks it is just hooks, because'
        self.assertIn('FAIL ending: the last line is a complete sentence', engage(S))
        self.assertIn('ok   ending: the last line is a complete sentence', engage(self.short()))

    def test_captions_must_match_the_spoken_line(self):
        """2026-12-01: a re-written ending kept its old caption words on screen"""
        S = self.short(); S['lines'][4]['caps'] = 'So *who | keeps the *rest | because'
        self.assertIn('FAIL captions: every caption word is spoken', engage(S))
        S['lines'][4]['caps_ok'] = True
        self.assertIn('ok   captions: every caption word is spoken', engage(S))

    def test_written_spellings_count_as_spoken(self):
        """2026-12-03: a Hindi narrator says "यूपीआई" while the caption shows UPI (script.json "written")"""
        S = self.short(); S['lines'][4]['text'] = 'So who pays with यूपीआई?'; S['lines'][4]['caps'] = 'So *who | pays with *UPI'
        self.assertIn('FAIL captions: every caption word is spoken', engage(S))
        S['written'] = {'यूपीआई': 'UPI'}
        self.assertIn('ok   captions: every caption word is spoken', engage(S))

    def test_older_and_wide_videos_are_exempt(self):
        self.assertNotIn('ending:', engage(short_script()))
        self.assertNotIn('ending:', engage(self.short(format='wide')))


def clip(path, vf, seconds=6, vol=2.4, size='1080x1920'):
    """a small test master: moving test pattern, a 1 kHz tone (volume 2.4 is about -14 LUFS), h264 + aac like capture.mjs makes"""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'testsrc2=s={size}:r=30:d={seconds}', '-f', 'lavfi', '-i', f'sine=f=1000:d={seconds},volume={vol},aformat=channel_layouts=stereo',
                    '-vf', vf, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', str(path)], check=True)


class RenderQA(unittest.TestCase):
    """2026-11-25: the post-render self-check (qa_render.py) catches black stretches, stills, a wrong size and a quiet mix before anyone looks"""
    @classmethod
    def setUpClass(cls):
        import qa_render
        cls.qa, cls.dir = qa_render, tempfile.mkdtemp()
        cls.good, cls.bad = Path(cls.dir) / 'good.mp4', Path(cls.dir) / 'bad.mp4'
        clip(cls.good, 'null')
        # a black stretch in the middle, then the picture frozen for 3 s, with a quiet tone
        clip(cls.bad, "drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill:enable='between(t,1.5,3.0)',trim=0:4,tpad=stop_mode=clone:stop_duration=3", seconds=7, vol=0.5)

    @classmethod
    def tearDownClass(cls): shutil.rmtree(cls.dir, ignore_errors=True)

    def check(self, f, fmt='short', lines=None):
        return self.qa.judge(fmt, self.qa.probe(f), self.qa.analyse(f), lines)

    def test_good_master_passes(self):
        res = self.check(self.good)
        self.assertTrue(all(ok for ok, _ in res), res)

    def test_black_still_and_quiet_fail(self):
        failed = [m for ok, m in self.check(self.bad) if not ok]
        for what in ('black', 'frozen', 'loudness: '):
            self.assertTrue(any(m.startswith(what) for m in failed), (what, failed))

    def test_wrong_size_fails(self):
        self.assertEqual([m.split(':')[0] for ok, m in self.check(self.good, 'wide') if not ok], ['format'])   # a Short's file is not a long video

    def judge(self, **over):
        fmt = over.pop('fmt', 'short'); w, h = self.qa.FORMATS[fmt]
        info = {'video': dict(w=w, h=h, fps=30.0, dur=40.0), 'audio': dict(w=None, h=None, fps=0.0, dur=40.0)}
        data = dict(black=[], frozen=[], diff=[(t / 10, 2.0) for t in range(400)], lufs=-14.0, tp=-1.2)
        data.update(over.pop('data', {})); lines = over.pop('lines', [dict(i=0, start=0.2, end=39.0, text='x')])
        return self.qa.judge(fmt, info, data, lines, script_lines=[{'text': 'x'}] * len(lines))

    def failed(self, **over): return [m.split(':')[0] for ok, m in self.judge(**over) if not ok]

    def test_fade_to_black_at_the_very_end_is_fine_but_not_in_the_middle(self):
        self.assertEqual(self.failed(data=dict(black=[(38.8, 40.0)])), [])
        self.assertEqual(self.failed(data=dict(black=[(10.0, 11.0)])), ['black'])

    def test_still_limits_differ_by_format(self):
        self.assertEqual(self.failed(data=dict(frozen=[(5.0, 9.0)])), ['frozen'])                  # 4 s still in a Short
        self.assertEqual(self.failed(data=dict(frozen=[(5.0, 9.0)]), fmt='wide'), [])               # fine in a long video (limit 6 s)
        self.assertEqual(self.failed(data=dict(frozen=[(35.0, None)])), ['frozen'])                # frozen to the end

    def test_loudness_target_is_the_mix_target(self):
        self.assertEqual(self.failed(data=dict(lufs=-17.0)), ['loudness'])
        self.assertEqual(self.failed(data=dict(tp=0.4)), ['loudness'])
        self.assertEqual(self.failed(data=dict(lufs=-14.8, tp=-0.4)), [])                           # AAC overshoot is tolerated

    def test_static_lines_are_reported_and_fail_a_short(self):
        lines = [dict(i=0, start=0.2, end=20.0, text='x'), dict(i=1, start=20.0, end=39.0, text='y')]
        diff = [(t / 10, 2.0 if t < 200 else 0.05) for t in range(400)]                            # the second half does not move
        self.assertEqual(self.failed(data=dict(diff=diff), lines=lines), ['motion'])
        self.assertEqual(self.failed(data=dict(diff=diff), lines=lines, fmt='wide'), [])           # long videos only report it
        m = self.qa.line_motion(diff, lines); self.assertGreater(m[0][3], 1.0); self.assertLess(m[1][3], 0.1)

    def test_captions_must_span_the_film(self):
        self.assertEqual(self.failed(lines=[dict(i=0, start=0.2, end=12.0, text='x')]), ['captions'])


if __name__ == '__main__':
    unittest.main()


class FastFootage(unittest.TestCase):
    """2026-11-29 (owner's new format: a new real picture every 1-2 s): footage.py places several pictures per line on
    their spoken words and fails a fast-format video that holds one picture too long."""

    def project(self, shots, extra=None):
        d = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, d, True); (d / 'data').mkdir()
        S = {'style': 'real-footage', 'lines': [{'text': 'one two three four five six', 'shots': shots}], **(extra or {})}
        (d / 'script.json').write_text(json.dumps(S))
        (d / 'data/lines.json').write_text(json.dumps({'duration': 6.0, 'lines': [{'i': 0, 'text': S['lines'][0]['text'], 'start': 0.1, 'end': 5.9}]}))
        (d / 'data/words.json').write_text(json.dumps([{'w': w, 'line': 0, 's': i + 0.1, 'e': i + 0.9} for i, w in enumerate(['One,', 'two', 'three', 'four', 'five', 'six.'])]))
        return d, S

    def test_pictures_cut_on_their_words(self):
        import footage
        d, S = self.project([{'color': '#000'}, {'color': '#111', 'on': 'three'}, {'color': '#222', 'on': 'five'}])
        p = footage.pictures(d, S)
        self.assertEqual([round(x['t0'], 2) for x in p], [0.0, 2.04, 4.04])
        self.assertEqual(round(p[-1]['t1'], 2), 6.0)

    def test_missing_cue_word_fails(self):
        import footage
        d, S = self.project([{'color': '#000'}, {'color': '#111', 'on': 'seven'}])
        with self.assertRaises(SystemExit): footage.pictures(d, S)

    def test_long_picture_fails_the_fast_cut_gate(self):
        import footage
        d, S = self.project([{'color': '#000'}, {'color': '#111', 'on': 'five'}])   # the first picture holds 4 s
        (d / 'data/footage.json').write_text('[]')
        with self.assertRaises(SystemExit) as e: footage.build(d, S)
        self.assertIn('FAST CUTS FAILED', str(e.exception))
        d, S = self.project([{'color': '#000'}, {'color': '#111', 'on': 'three'}, {'color': '#222', 'on': 'five'}])
        (d / 'data/footage.json').write_text('[]')
        footage.build(d, S)   # every picture 2 s: passes
        self.assertEqual(len(json.loads((d / 'data/broll.json').read_text())['shots']), 3)


class PreproductionLock(unittest.TestCase):
    """2026-12-01 (owner): every scene, shot and line is finalized and previewed before any voice or render"""
    def setUp(self):
        sys.path.insert(0, str(SKILL / 'scripts')); import build; self.build = build
        self.tmp = Path(tempfile.mkdtemp()); self.S = {'made': '2026-12-02', 'lines': [{'text': 'a.'}, {'text': 'b.'}]}

    def tearDown(self): shutil.rmtree(self.tmp)

    def test_older_scripts_are_exempt(self):
        self.assertEqual(self.build.lock_problems(self.tmp, {'made': '2026-11-30', 'lines': [{}]}), [])

    def test_missing_storyboard_rows_and_lock_fail(self):
        self.assertEqual(self.build.lock_problems(self.tmp, self.S), ['no storyboard.md'])
        (self.tmp / 'storyboard.md').write_text('| 0 | a |\n')
        out = self.build.lock_problems(self.tmp, self.S)
        self.assertTrue(any('lines [1]' in o for o in out) and any('LOCKED' in o for o in out), out)

    def test_complete_and_previewed_storyboard_passes(self):
        (self.tmp / 'review').mkdir(); (self.tmp / 'review/preview.jpg').write_bytes(b'x')
        (self.tmp / 'storyboard.md').write_text('| 0 | a |\n| 1 | b |\nLOCKED: 2026-12-02 preview review/preview.jpg\n')
        self.assertEqual(self.build.lock_problems(self.tmp, self.S), [])
