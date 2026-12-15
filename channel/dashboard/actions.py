"""Upload action: slot rules, strict validation and the argument list for `youtube.py upload`.

Pure functions plus a one-at-a-time subprocess runner. Nothing here runs unless the owner presses Upload in the page
(server.py checks the per-run token first). Arguments are always a list, never a shell string.
"""
import datetime as dt
import re
import subprocess
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKILL_SCRIPTS = ROOT / '.agents/skills/faceless-shorts/scripts'
PY = SKILL_SCRIPTS / 'py'
YOUTUBE = SKILL_SCRIPTS / 'youtube.py'

# UTC publish slots (AGENTS.md "Publishing": US/UK prime time; Hindi channel: Indian prime time 19:00-22:00 IST).
SLOTS = {
    ('en', 'short'): ['18:30', '23:00', '01:00'],
    ('en', 'long'): ['20:00'],
    ('hi', 'short'): ['14:00', '14:30', '16:00'],
    ('hi', 'long'): ['14:30'],
}
NAME_RE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$')
SLOT_RE = re.compile(r'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$')
MAX_DAYS_AHEAD = 30
MIN_MINUTES_AHEAD = 5
IST = dt.timedelta(hours=5, minutes=30)


class ValidationError(ValueError):
    pass


def kind_of(fmt):
    return 'long' if fmt == 'wide' else 'short'


def channel_of(lang):
    return 'hi' if str(lang or 'en').lower().startswith('hi') else 'en'


def ist_label(utc):
    return (utc + IST).strftime('%a %d %b %H:%M') + ' IST'


def next_slots(fmt, lang, now, days=7):
    """upcoming slot times (aware UTC datetimes) for this video, soonest first"""
    times = SLOTS[(channel_of(lang), kind_of(fmt))]
    out = []
    for d in range(days + 1):
        day = (now + dt.timedelta(days=d)).date()
        for t in times:
            h, m = map(int, t.split(':'))
            when = dt.datetime(day.year, day.month, day.day, h, m, tzinfo=dt.timezone.utc)
            if when >= now + dt.timedelta(minutes=MIN_MINUTES_AHEAD):
                out.append(when)
    return sorted(out)


def iso(when):
    return when.strftime('%Y-%m-%dT%H:%M:00Z')


def validate_name(name, existing):
    if not isinstance(name, str) or not NAME_RE.match(name) or name not in existing:
        raise ValidationError('unknown video')
    return name


def validate_slot(slot, fmt, lang, now):
    """only a slot from the channel's own list, in the future, within MAX_DAYS_AHEAD"""
    if not isinstance(slot, str) or not SLOT_RE.match(slot):
        raise ValidationError('slot must look like 2026-12-01T20:00:00Z')
    try:
        when = dt.datetime.strptime(slot, '%Y-%m-%dT%H:%M:00Z').replace(tzinfo=dt.timezone.utc)
    except ValueError:
        raise ValidationError('slot is not a real date')
    if when.strftime('%H:%M') not in SLOTS[(channel_of(lang), kind_of(fmt))]:
        raise ValidationError('slot is not one of this channel\'s publish times')
    if when < now + dt.timedelta(minutes=MIN_MINUTES_AHEAD):
        raise ValidationError('slot is in the past')
    if when > now + dt.timedelta(days=MAX_DAYS_AHEAD):
        raise ValidationError(f'slot is more than {MAX_DAYS_AHEAD} days ahead')
    return when


def build_upload_args(name, slot, lang, dry_run=False):
    """argv for youtube.py; the Hindi channel needs the global --channel hi before the subcommand"""
    args = [str(PY), str(YOUTUBE)]
    if channel_of(lang) == 'hi':
        args += ['--channel', 'hi']
    args += ['upload', f'videos/{name}', '--at', slot]
    if dry_run:
        args.append('--dry-run')
    return args


_SECRET_RE = re.compile(r'(ya29\.[\w.-]+|1//[\w.-]+|AIza[\w-]{20,}|refresh_token\S*)')
_ID_RE = re.compile(r'youtu\.be/([\w-]{11})')


class UploadRunner:
    """one upload at a time; output captured line by line for the page to poll"""

    def __init__(self, cwd=ROOT):
        self.cwd = cwd
        self._lock = threading.Lock()
        self._state = self._empty()

    @staticmethod
    def _empty():
        return {'status': 'idle', 'video': None, 'slot': None, 'dry_run': False, 'lines': [], 'video_id': None,
                'finish_hint': None, 'exit_code': None, 'started': None}

    def snapshot(self):
        with self._lock:
            s = dict(self._state)
            s['lines'] = list(s['lines'])
            return s

    def start(self, argv, video, slot, dry_run):
        """returns False when an upload is already running"""
        with self._lock:
            if self._state['status'] == 'running':
                return False
            self._state = self._empty()
            self._state.update(status='running', video=video, slot=slot, dry_run=dry_run,
                               started=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'))
        threading.Thread(target=self._run, args=(argv,), daemon=True).start()
        return True

    def _add(self, line):
        line = _SECRET_RE.sub('[hidden]', line.rstrip('\n'))
        with self._lock:
            if len(self._state['lines']) < 2000:
                self._state['lines'].append(line)
            m = _ID_RE.search(line)
            if m:
                self._state['video_id'] = m.group(1)
            if 'youtube.py' in line and ' finish ' in line:
                self._state['finish_hint'] = line.strip()

    def _run(self, argv):
        code = None
        try:
            p = subprocess.Popen(argv, cwd=self.cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                 stderr=subprocess.STDOUT, text=True, bufsize=1)
            for line in p.stdout:
                self._add(line)
            code = p.wait()
        except OSError as e:
            self._add(f'could not start the upload: {e}')
        with self._lock:
            self._state['exit_code'] = code
            self._state['status'] = 'done' if code == 0 else 'failed'
