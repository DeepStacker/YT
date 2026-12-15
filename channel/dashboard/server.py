"""Local operations dashboard for Peel the Stack.  Start:  python3 channel/dashboard/server.py  (then open the printed address).

Binds to 127.0.0.1 only. The page and its data are read-only; the one action (Upload) is a POST that needs the per-run
token embedded in the page, a same-origin Host/Origin, and runs `youtube.py upload` as a subprocess. Nothing publishes
unless the owner presses the button and confirms.
"""
import argparse
import datetime as dt
import hmac
import json
import re
import secrets
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import actions  # noqa: E402
import files  # noqa: E402
import state  # noqa: E402

STATIC = {'/static/app.js': ('app.js', 'text/javascript'), '/static/style.css': ('style.css', 'text/css')}
MAX_BODY = 4096
CSP = "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"


class App:
    def __init__(self, port, token=None, root=state.ROOT, jobs_dir=state.JOBS, force_dry_run=False):
        self.port, self.root, self.jobs_dir = port, root, jobs_dir
        self.token = token or secrets.token_urlsafe(32)
        self.force_dry_run = force_dry_run
        self.runner = actions.UploadRunner(cwd=root)
        self.allowed_hosts = {f'127.0.0.1:{port}', f'localhost:{port}'}
        self.allowed_origins = {f'http://{h}' for h in self.allowed_hosts}

    def video_names(self):
        vroot = self.root / 'videos'
        return {p.name for p in vroot.iterdir() if (p / 'script.json').exists()} if vroot.is_dir() else set()


def make_handler(app):
    class Handler(BaseHTTPRequestHandler):
        server_version = 'PtsDashboard'
        sys_version = ''

        def log_message(self, fmt, *args):   # request lines only; never headers or bodies (the token travels in one)
            sys.stderr.write('%s %s\n' % (self.command, self.path.split('?')[0]))

        # ---- helpers
        def send(self, code, body, ctype, extra=None):
            if isinstance(body, str):
                body = body.encode()
            self.send_response(code)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('Content-Security-Policy', CSP)
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(body)

        def json(self, code, obj):
            self.send(code, json.dumps(obj, ensure_ascii=False), 'application/json; charset=utf-8')

        def host_ok(self):
            return self.headers.get('Host', '') in app.allowed_hosts   # blocks DNS rebinding

        # ---- GET
        def do_GET(self):
            if not self.host_ok():
                return self.json(HTTPStatus.FORBIDDEN, {'error': 'bad host'})
            path = self.path.split('?')[0]
            if path == '/':
                page = (HERE / 'static/index.html').read_text().replace('__TOKEN__', app.token)
                return self.send(HTTPStatus.OK, page, 'text/html; charset=utf-8')
            if path in STATIC:
                name, ctype = STATIC[path]
                return self.send(HTTPStatus.OK, (HERE / 'static' / name).read_bytes(), ctype + '; charset=utf-8')
            if path == '/api/state':
                data = state.full_state(app.root, jobs_dir=app.jobs_dir)
                data['upload'] = app.runner.snapshot()
                data['dry_run_only'] = app.force_dry_run
                return self.json(HTTPStatus.OK, data)
            if path == '/api/job':
                return self.json(HTTPStatus.OK, app.runner.snapshot())
            if path.startswith('/files/'):
                return self.serve_file(path)
            self.json(HTTPStatus.NOT_FOUND, {'error': 'not found'})

        do_HEAD = do_GET

        def serve_file(self, path):
            from urllib.parse import unquote
            target = files.resolve_public_file(app.root / 'videos', unquote(path))
            if not target:
                return self.json(HTTPStatus.NOT_FOUND, {'error': 'not found'})
            size = target.stat().st_size
            start, end, code = 0, size - 1, HTTPStatus.OK
            m = re.match(r'bytes=(\d*)-(\d*)$', self.headers.get('Range', ''))
            if m and (m.group(1) or m.group(2)):   # browsers need ranges to play and seek MP4
                if m.group(1):
                    start = int(m.group(1))
                    end = min(int(m.group(2)), size - 1) if m.group(2) else size - 1
                else:
                    start = max(size - int(m.group(2)), 0)
                if start > end or start >= size:
                    return self.send(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE, b'', 'text/plain', {'Content-Range': f'bytes */{size}'})
                code = HTTPStatus.PARTIAL_CONTENT
            with target.open('rb') as fh:
                fh.seek(start)
                body = fh.read(end - start + 1)
            extra = {'Accept-Ranges': 'bytes'}
            if code == HTTPStatus.PARTIAL_CONTENT:
                extra['Content-Range'] = f'bytes {start}-{end}/{size}'
            self.send(code, body, files.content_type(target), extra)

        # ---- POST (the only way anything happens)
        def do_POST(self):
            if not self.host_ok() or self.headers.get('Origin') not in app.allowed_origins:
                return self.json(HTTPStatus.FORBIDDEN, {'error': 'bad origin'})
            if not hmac.compare_digest(self.headers.get('X-Dashboard-Token', ''), app.token):
                return self.json(HTTPStatus.FORBIDDEN, {'error': 'bad token: reload the page'})
            path = self.path.split('?')[0]
            if path not in ('/api/upload', '/api/release'):
                return self.json(HTTPStatus.NOT_FOUND, {'error': 'not found'})
            try:
                length = int(self.headers.get('Content-Length', '0'))
                if not 0 < length <= MAX_BODY:
                    raise ValueError
                req = json.loads(self.rfile.read(length))
                if not isinstance(req, dict):
                    raise ValueError
            except ValueError:
                return self.json(HTTPStatus.BAD_REQUEST, {'error': 'bad request'})
            if path == '/api/release':
                code, out = release_held(app, req)
            else:
                code, out = start_upload(app, req, dt.datetime.now(dt.timezone.utc))
            self.json(code, out)

    return Handler


def release_held(app, req):
    """remove videos/<name>/held.txt so a Held video returns to Ready/Building"""
    try:
        name = actions.validate_name(req.get('video'), app.video_names())
    except actions.ValidationError as e:
        return HTTPStatus.BAD_REQUEST, {'error': str(e)}
    held = app.root / 'videos' / name / 'held.txt'
    if not held.exists():
        return HTTPStatus.BAD_REQUEST, {'error': 'video does not have a held.txt marker'}
    held.unlink()
    return HTTPStatus.OK, {'released': True, 'video': name}


def start_upload(app, req, now):
    """validate, then run. The video must exist, be in the Ready column, and the slot must be one of its channel's slots."""
    try:
        name = actions.validate_name(req.get('video'), app.video_names())
        card = next((c for c in state.board(app.root, now, app.jobs_dir)['cards'] if c['name'] == name), None)
        if not card or card['column'] != 'Ready':
            raise actions.ValidationError('only videos in the Ready column can be uploaded')
        fmt = 'wide' if card['format'] == 'long' else 'vertical'
        actions.validate_slot(req.get('slot'), fmt, card['lang'], now)
    except actions.ValidationError as e:
        return HTTPStatus.BAD_REQUEST, {'error': str(e)}
    dry = app.force_dry_run or req.get('dry_run') is True
    argv = actions.build_upload_args(name, req['slot'], card['lang'], dry)
    if not app.runner.start(argv, name, req['slot'], dry):
        return HTTPStatus.CONFLICT, {'error': 'an upload is already running'}
    return HTTPStatus.ACCEPTED, {'started': True, 'dry_run': dry}


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--port', type=int, default=8765)
    ap.add_argument('--dry-run-uploads', action='store_true', help='every Upload runs youtube.py with --dry-run (nothing is sent to YouTube)')
    a = ap.parse_args()
    app = App(a.port, force_dry_run=a.dry_run_uploads)
    httpd = ThreadingHTTPServer(('127.0.0.1', a.port), make_handler(app))
    print(f'Dashboard: http://127.0.0.1:{a.port}/   (Ctrl+C to stop)')
    print(f'Upload token for this run (the page already carries it; it dies with the server): {app.token}')
    if a.dry_run_uploads:
        print('DRY RUN: uploads will not send anything to YouTube.')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == '__main__':
    main()
