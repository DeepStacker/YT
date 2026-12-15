"""Tests for the dashboard: board columns, path validation, upload arguments and slots, request security. Run:
python3 -m unittest discover channel/dashboard/tests   (offline; no YouTube, no subprocess to youtube.py)"""
import datetime as dt
import json
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import actions, files, server, state  # noqa: E402

UTC = dt.timezone.utc
NOW = dt.datetime(2026, 11, 30, 12, 0, tzinfo=UTC)


class Classify(unittest.TestCase):
    ready = {'has_mp4': True, 'has_thumb': True, 'has_desc': True, 'qa': 'ok'}

    def test_ready_needs_render_thumb_description(self):
        self.assertEqual(state.classify(dict(self.ready), NOW), 'Ready')
        for k in ('has_mp4', 'has_thumb', 'has_desc'):
            self.assertEqual(state.classify({**self.ready, k: False}, NOW), 'Building', k)

    def test_failed_qa_blocks_ready_but_unrecorded_qa_does_not(self):
        self.assertEqual(state.classify({**self.ready, 'qa': 'failed'}, NOW), 'Building')
        self.assertEqual(state.classify({**self.ready, 'qa': None}, NOW), 'Ready')

    def test_recorded_upload_scheduled_then_published(self):
        future = {'publish_at': NOW + dt.timedelta(hours=3), 'private': False}
        past = {'publish_at': NOW - dt.timedelta(hours=3), 'private': False}
        self.assertEqual(state.classify({**self.ready, 'record': future}, NOW), 'Scheduled')
        self.assertEqual(state.classify({**self.ready, 'record': past}, NOW), 'Published')
        self.assertEqual(state.classify({'record': {'publish_at': None, 'private': True}}, NOW), 'Scheduled')
        self.assertEqual(state.classify({'record': {'publish_at': None, 'private': False}}, NOW), 'Published')

    def test_held_beats_everything(self):
        self.assertEqual(state.classify({**self.ready, 'held': True, 'record': {'publish_at': None, 'private': False}}, NOW), 'Held')

    def test_held_stem_matching(self):
        self.assertTrue(state.is_held('short-inside-11kv-hi', {'11kv-hi'}, False))
        self.assertTrue(state.is_held('undersea-cables', {'undersea-cables'}, False))
        self.assertFalse(state.is_held('short-gta-stock-real', {'gta-stock'}, False))
        self.assertTrue(state.is_held('x', set(), True))


def make_root():
    root = Path(tempfile.mkdtemp())
    (root / 'docs').mkdir()
    (root / 'docs/video-metrics.csv').write_text(
        'video,platform,upload_date,length_s,views,viewed_vs_swiped_pct,avg_pct_viewed,likes,comments,shares,subscribers_gained,notes\n'
        '"sched (A title)",YouTube Short https://youtube.com/shorts/AAAAAAAAAAA,2026-11-30,60,,,,,,,,"SCHEDULED public 2026-12-02T23:00:00Z UTC via youtube.py"\n')
    (root / 'docs/build-times.csv').write_text('when_utc,video,style,format,video_s,step,seconds,load1,ok\n2026-11-30 10:00,rdy,s,wide,1,qa_render,1,1,yes\n')
    for name, fmt, lang, full in (('rdy', 'wide', 'en-us', True), ('hindi', 'vertical', 'hi', True), ('build', 'vertical', 'en-us', False), ('sched', 'vertical', 'en-us', True)):
        v = root / 'videos' / name
        (v / 'renders').mkdir(parents=True)
        (v / 'review').mkdir()
        (v / 'script.json').write_text(json.dumps({'title': name.title(), 'format': fmt, 'lang': lang, 'series': 'inside'}))
        (v / 'renders' / f'{name}.mp4').write_bytes(b'0' * 100)
        if full:
            (v / 'renders' / f'{name}.thumb.jpg').write_bytes(b'x')
            (v / 'renders' / f'{name}.description.txt').write_text('desc')
    (root / 'videos/secret.txt').write_text('no')
    (root / 'youtube-stats.json').write_text(json.dumps([
        {'id': 'AAAAAAAAAAA', 'title': 'Short one #shorts', 'views': 10, 'avg_viewed': 50, 'subs': 1, 'high_pay_share': 1.0},
        {'id': 'BBBBBBBBBBB', 'title': 'Long one', 'views': 90, 'avg_viewed': 10, 'subs': 0, 'high_pay_share': None}]))
    jobs = Path(tempfile.mkdtemp())
    (jobs / 'held-x').mkdir()
    (jobs / 'held-x/hindi-2026-11-29.sh').write_text('')
    return root, jobs


class Board(unittest.TestCase):
    def test_board_from_filesystem(self):
        root, jobs = make_root()
        cols = {c['name']: c['column'] for c in state.board(root, NOW, jobs)['cards']}
        self.assertEqual(cols, {'rdy': 'Ready', 'hindi': 'Held', 'build': 'Building', 'sched': 'Scheduled'})

    def test_ready_card_has_slots_in_ist(self):
        root, jobs = make_root()
        card = next(c for c in state.board(root, NOW, jobs)['cards'] if c['name'] == 'rdy')
        self.assertTrue(card['slots'] and all(s['value'].endswith('T20:00:00Z') for s in card['slots']))
        self.assertIn('01:30 IST', card['slots'][0]['ist'])

    def test_overview_never_invents_watch_hours(self):
        root, _ = make_root()
        o = state.overview(root, NOW)
        self.assertIsNone(o['watch_hours'])
        self.assertEqual((o['total_views'], o['shorts_views'], o['long_views']), (100, 10, 90))


class Paths(unittest.TestCase):
    def setUp(self):
        self.root, _ = make_root()
        self.v = self.root / 'videos'

    def test_allows_renders_and_review(self):
        self.assertIsNotNone(files.resolve_public_file(self.v, '/files/rdy/renders/rdy.mp4'))
        (self.v / 'rdy/review/all.jpg').write_bytes(b'j')
        self.assertIsNotNone(files.resolve_public_file(self.v, '/files/rdy/review/all.jpg'))

    def test_rejects_traversal_and_other_dirs(self):
        for bad in ('/files/rdy/renders/../script.json', '/files/rdy/renders/%2e%2e/script.json', '/files/rdy/script.json',
                    '/files/../secret.txt', '/files/rdy/renders/', '/files/rdy/data/x', '/files/rdy/renders/..', '/files/rdy/renders/a/../../script.json',
                    '/files/rdy/renders/rdy.mp4/', '/other/rdy/renders/rdy.mp4'):
            self.assertIsNone(files.resolve_public_file(self.v, bad), bad)

    def test_rejects_symlink_escape_and_bad_extension(self):
        (self.v / 'rdy/renders/link.mp4').symlink_to(self.v / 'secret.txt')
        self.assertIsNone(files.resolve_public_file(self.v, '/files/rdy/renders/link.mp4'))
        (self.v / 'rdy/renders/x.py').write_text('')
        self.assertIsNone(files.resolve_public_file(self.v, '/files/rdy/renders/x.py'))


class UploadArgs(unittest.TestCase):
    def test_english_args_are_a_list(self):
        a = actions.build_upload_args('rdy', '2026-12-01T20:00:00Z', 'en-us')
        self.assertEqual(a[2:], ['upload', 'videos/rdy', '--at', '2026-12-01T20:00:00Z'])
        self.assertNotIn('--channel', a)

    def test_hindi_channel_and_dry_run(self):
        a = actions.build_upload_args('hindi', '2026-12-01T14:00:00Z', 'hi', dry_run=True)
        self.assertEqual(a[2:5], ['--channel', 'hi', 'upload'])
        self.assertEqual(a[-1], '--dry-run')

    def test_name_validation(self):
        self.assertEqual(actions.validate_name('rdy', {'rdy'}), 'rdy')
        for bad in ('../x', 'rdy; rm -rf', 'nope', '', None, 'rdy\n'):
            with self.assertRaises(actions.ValidationError):
                actions.validate_name(bad, {'rdy'})

    def test_slot_validation(self):
        ok = actions.validate_slot('2026-12-01T20:00:00Z', 'wide', 'en', NOW)
        self.assertEqual(ok.hour, 20)
        for slot, fmt in (('2026-12-01T20:00:00Z', 'vertical'), ('2026-12-01T21:00:00Z', 'wide'), ('2026-11-30T20:00:00Z', 'wide') if False else ('2026-11-29T20:00:00Z', 'wide'),
                          ('2027-02-01T20:00:00Z', 'wide'), ('2026-12-01 20:00', 'wide'), ('2026-12-01T20:00:00+00:00', 'wide'), ('--private', 'wide'), (None, 'wide'), ('2026-13-01T20:00:00Z', 'wide')):
            with self.assertRaises(actions.ValidationError, msg=slot):
                actions.validate_slot(slot, fmt, 'en', NOW)

    def test_next_slots_skip_past(self):
        s = actions.next_slots('vertical', 'en', NOW, days=1)
        self.assertEqual([actions.iso(x) for x in s], ['2026-11-30T18:30:00Z', '2026-11-30T23:00:00Z', '2026-12-01T01:00:00Z', '2026-12-01T18:30:00Z', '2026-12-01T23:00:00Z'][:len(s)])
        self.assertTrue(all(x >= NOW + dt.timedelta(minutes=5) for x in s))


class Runner(unittest.TestCase):
    def test_one_at_a_time_and_output_capture(self):
        r = actions.UploadRunner(cwd='.')
        code = 'import time;print("  uploaded: https://youtu.be/abcdefghijk");print("    youtube.py finish videos/x abcdefghijk");time.sleep(0.6)'
        self.assertTrue(r.start([sys.executable, '-c', code], 'x', 's', True))
        self.assertFalse(r.start([sys.executable, '-c', 'pass'], 'y', 's', True))
        for _ in range(50):
            if r.snapshot()['status'] != 'running':
                break
            time.sleep(0.1)
        s = r.snapshot()
        self.assertEqual((s['status'], s['video_id']), ('done', 'abcdefghijk'))
        self.assertIn('youtube.py finish', s['finish_hint'])

    def test_failure_and_secret_redaction(self):
        r = actions.UploadRunner(cwd='.')
        r.start([sys.executable, '-c', 'import sys;print("tok ya29.SECRETVALUE");sys.exit(3)'], 'x', 's', True)
        for _ in range(50):
            if r.snapshot()['status'] != 'running':
                break
            time.sleep(0.1)
        s = r.snapshot()
        self.assertEqual((s['status'], s['exit_code']), ('failed', 3))
        self.assertNotIn('SECRETVALUE', ' '.join(s['lines']))


class Http(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root, jobs = make_root()
        cls.app = server.App(0, token='tok', root=cls.root, jobs_dir=jobs, force_dry_run=True)
        cls.httpd = ThreadingHTTPServer(('127.0.0.1', 0), server.make_handler(cls.app))
        cls.port = cls.httpd.server_address[1]
        cls.app.allowed_hosts = {f'127.0.0.1:{cls.port}', f'localhost:{cls.port}'}
        cls.app.allowed_origins = {f'http://{h}' for h in cls.app.allowed_hosts}
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown(); cls.httpd.server_close()

    def req(self, path, method='GET', headers=None, body=None):
        h = {'Host': f'127.0.0.1:{self.port}', **(headers or {})}
        r = urllib.request.Request(f'http://127.0.0.1:{self.port}{path}', method=method, headers=h, data=body)
        try:
            with urllib.request.urlopen(r) as resp:
                return resp.status, resp.read(), resp.headers
        except urllib.error.HTTPError as e:
            return e.code, e.read(), e.headers

    def post(self, body, **hdr):
        h = {'Origin': f'http://127.0.0.1:{self.port}', 'X-Dashboard-Token': 'tok', 'Content-Type': 'application/json', **hdr}
        return self.req('/api/upload', 'POST', h, json.dumps(body).encode())

    def test_page_carries_token_and_state_loads(self):
        code, body, _ = self.req('/')
        self.assertEqual(code, 200)
        self.assertIn(b'content="tok"', body)
        self.assertEqual(self.req('/api/state')[0], 200)

    def test_rebinding_host_blocked(self):
        self.assertEqual(self.req('/api/state', headers={'Host': 'evil.example'})[0], 403)

    def test_post_needs_origin_and_token(self):
        self.assertEqual(self.post({}, Origin='http://evil.example')[0], 403)
        self.assertEqual(self.post({}, **{'X-Dashboard-Token': 'wrong'})[0], 403)
        self.assertEqual(self.req('/api/upload')[0], 404)   # GET never acts

    def test_upload_validation_and_dry_run(self):
        slot = actions.next_slots('wide', 'en', dt.datetime.now(UTC))[0]
        self.assertEqual(self.post({'video': '../x', 'slot': actions.iso(slot)})[0], 400)
        self.assertEqual(self.post({'video': 'build', 'slot': actions.iso(slot)})[0], 400)   # not Ready
        self.assertEqual(self.post({'video': 'rdy', 'slot': '2026-12-01T21:00:00Z'})[0], 400)

    def test_file_serving_and_range(self):
        code, body, _ = self.req('/files/rdy/renders/rdy.mp4', headers={'Range': 'bytes=0-9'})
        self.assertEqual((code, len(body)), (206, 10))
        self.assertEqual(self.req('/files/rdy/script.json')[0], 404)

    def test_release_held_and_reposts(self):
        # Set up a held video and a reposts.json entry in the test root
        held_dir = self.root / 'videos/held_one'
        held_dir.mkdir(parents=True, exist_ok=True)
        (held_dir / 'script.json').write_text(json.dumps({'title': 'Held One', 'format': 'vertical'}))
        (held_dir / 'held.txt').write_text('hold')
        (self.root / 'channel').mkdir(exist_ok=True)
        (self.root / 'channel/reposts.json').write_text(json.dumps([
            {'name': 'held_one', 'platform': 'facebook', 'id': '123'},
            {'name': 'held_one', 'platform': 'instagram', 'id': '456'},
        ]))
        b = state.board(self.root, dt.datetime.now(UTC), self.app.jobs_dir)
        card = next(c for c in b['cards'] if c['name'] == 'held_one')
        self.assertEqual(card['column'], 'Held')
        self.assertTrue(card['held_file'])
        self.assertEqual(card['reposts'], ['facebook', 'instagram'])

        h = {'Origin': f'http://127.0.0.1:{self.port}', 'X-Dashboard-Token': 'tok', 'Content-Type': 'application/json'}
        code, _, _ = self.req('/api/release', 'POST', h, json.dumps({'video': 'held_one'}).encode())
        self.assertEqual(code, 200)
        self.assertFalse((held_dir / 'held.txt').exists())
        # Releasing again when not held fails with 400
        code2, _, _ = self.req('/api/release', 'POST', h, json.dumps({'video': 'held_one'}).encode())
        self.assertEqual(code2, 400)


if __name__ == '__main__':
    unittest.main()
