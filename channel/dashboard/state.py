"""Everything the dashboard shows, derived from files that already exist (read-only; nothing here writes).

Sources: videos/*/script.json + renders/ + review/, docs/build-times.csv (render QA result), docs/video-metrics.csv
(recorded YouTube id and publish time of each upload), youtube-stats.json, ~/.faceless-shorts/jobs (held-* folders,
pending-checks.md), channel/store, channel/fiverr, books, channel/series.json (kdp text).
"""
import csv
import datetime as dt
import json
import os
import re
from pathlib import Path

import actions

ROOT = Path(__file__).resolve().parents[2]
JOBS = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts')) / 'jobs'
LONG_FORM_HOURS_GOAL = 4000
COLUMNS = ['Building', 'Ready', 'Scheduled', 'Published', 'Held']
_SCHED_RE = re.compile(r'SCHEDULED public (\S+?)Z? UTC')
_ID_RE = re.compile(r'(?:youtu\.be/|shorts/)([\w-]{11})')


def read_json(path, default=None):
    try:
        return json.loads(Path(path).read_text())
    except (OSError, ValueError):
        return default


def read_text(path):
    try:
        return Path(path).read_text()
    except OSError:
        return ''


def parse_time(text):
    text = (text or '').rstrip('Z')
    try:
        return dt.datetime.fromisoformat(text).replace(tzinfo=dt.timezone.utc)
    except ValueError:
        return None


# ---- recorded facts -------------------------------------------------------

def upload_records(csv_path):
    """name -> {id, link, short, publish_at, note, date}; the last row per video wins"""
    out = {}
    try:
        with Path(csv_path).open(newline='') as f:
            rows = list(csv.DictReader(f))
    except OSError:
        return out
    for r in rows:
        label = r.get('video') or ''
        name = label.split(' (')[0].strip()
        platform = r.get('platform') or ''
        m = _ID_RE.search(platform)
        if not name or not m:
            continue
        note = r.get('notes') or ''
        sm = _SCHED_RE.search(note)
        out[name] = {'name': name, 'title': label[len(name):].strip(' ()') or name, 'id': m.group(1),
                     'link': 'http' + platform.split('http', 1)[1] if 'http' in platform else '',
                     'short': 'Short' in platform, 'date': r.get('upload_date') or '',
                     'length_s': r.get('length_s') or '', 'publish_at': parse_time(sm.group(1)) if sm else None,
                     'private': 'PRIVATE' in note, 'note': note}
    return out


def qa_results(csv_path):
    """video -> 'ok' | 'failed' from the last recorded render-QA step in docs/build-times.csv"""
    out = {}
    try:
        with Path(csv_path).open(newline='') as f:
            for r in csv.DictReader(f):
                if r.get('step') == 'qa_render':
                    out[r['video']] = 'ok' if r.get('ok') == 'yes' else 'failed'
    except OSError:
        pass
    return out


def repost_records(json_path):
    """video -> sorted unique list of repost platforms (e.g. ['facebook', 'instagram']) from channel/reposts.json"""
    out = {}
    rows = read_json(json_path, [])
    if not isinstance(rows, list):
        return out
    for r in rows:
        name = (r or {}).get('name')
        plat = (r or {}).get('platform')
        if name and plat:
            out.setdefault(name, set()).add(str(plat))
    return {k: sorted(v) for k, v in out.items()}


def held_stems(jobs_dir=JOBS):
    """names from ~/.faceless-shorts/jobs/held-*/<stem>-<date>.sh"""
    stems = set()
    for d in Path(jobs_dir).glob('held-*'):
        if d.is_dir():
            for f in d.iterdir():
                stems.add(re.sub(r'-\d{4}-\d{2}-\d{2}$', '', f.stem))
    return stems


# ---- the board ------------------------------------------------------------

def is_held(name, stems, folder_has_marker):
    return folder_has_marker or any(name == s or name.endswith('-' + s) for s in stems)


def classify(facts, now):
    """Board column for one video. facts: held(bool), record(dict|None), has_mp4/has_thumb/has_desc(bool), qa('ok'|'failed'|None).
    Held wins (it is an owner decision); then a recorded upload; then Ready (render + thumbnail + description, QA not failed)."""
    rec = facts.get('record')
    if facts.get('held'):
        return 'Held'
    if rec:
        when = rec.get('publish_at')
        if rec.get('private') or (when and when > now):
            return 'Scheduled'
        return 'Published'
    if facts.get('has_mp4') and facts.get('has_thumb') and facts.get('has_desc') and facts.get('qa') != 'failed':
        return 'Ready'
    return 'Building'


def _rec_view(rec):
    return {'id': rec['id'], 'link': rec['link'], 'publish_at': rec['publish_at'].isoformat() if rec['publish_at'] else None, 'private': rec['private']}


def video_card(vdir, records, qa, stems, now, reposts=None):
    name = vdir.name
    S = read_json(vdir / 'script.json', {}) or {}
    R = vdir / 'renders'
    rec = records.get(name)
    held_file = (vdir / 'held.txt').exists()
    facts = {'held': is_held(name, stems, held_file), 'record': rec, 'has_mp4': (R / f'{name}.mp4').exists(),
             'has_thumb': (R / f'{name}.thumb.jpg').exists(), 'has_desc': (R / f'{name}.description.txt').exists(), 'qa': qa.get(name)}
    col = classify(facts, now)
    fmt = S.get('format') or 'vertical'
    lang = S.get('lang') or 'en'
    length = (read_json(vdir / 'data/lines.json', {}) or {}).get('duration')
    url = lambda sub, fn: f'/files/{name}/{sub}/{fn}' if (vdir / sub / fn).exists() else None
    missing = [k for k, ok in (('render', facts['has_mp4']), ('thumbnail', facts['has_thumb']), ('description', facts['has_desc'])) if not ok]
    notes = []
    if col == 'Building' and missing:
        notes.append('missing: ' + ', '.join(missing))
    if col == 'Building' and facts['qa'] == 'failed':
        notes.append('render QA failed')
    if col == 'Ready' and facts['qa'] is None:
        notes.append('render QA result not recorded')
    card = {'name': name, 'title': S.get('title') or name, 'format': 'long' if fmt == 'wide' else 'Short',
            'lang': lang, 'channel': actions.channel_of(lang), 'series': S.get('series') or '', 'length_s': round(length) if length else None,
            'column': col, 'qa': facts['qa'], 'held_file': held_file, 'reposts': (reposts or {}).get(name, []), 'notes': notes,
            'thumb': url('renders', f'{name}.thumb.jpg'), 'sheet': url('review', 'all.jpg'),
            'video': url('renders', f'{name}.small.mp4') or url('renders', f'{name}.mp4'),
            'description': read_text(R / f'{name}.description.txt')[:1200], 'record': _rec_view(rec) if rec else None, 'slots': []}
    if col == 'Ready':
        card['slots'] = [{'value': actions.iso(w), 'utc': w.strftime('%a %d %b %H:%M') + ' UTC', 'ist': actions.ist_label(w)}
                         for w in actions.next_slots(fmt, lang, now)]
    return card


def board(root=ROOT, now=None, jobs_dir=JOBS):
    now = now or dt.datetime.now(dt.timezone.utc)
    records = upload_records(root / 'docs/video-metrics.csv')
    qa = qa_results(root / 'docs/build-times.csv')
    reposts = repost_records(root / 'channel/reposts.json')
    stems = held_stems(jobs_dir)
    cards = []
    vroot = root / 'videos'
    for vdir in sorted(vroot.iterdir()) if vroot.is_dir() else []:
        if (vdir / 'script.json').exists():
            cards.append(video_card(vdir, records, qa, stems, now, reposts=reposts))
    on_disk = {c['name'] for c in cards}
    # uploaded videos whose folder was cleaned away (clean.py --remove) still belong in Published
    for name, rec in sorted(records.items(), key=lambda kv: kv[1]['date'], reverse=True):
        if name not in on_disk:
            published = not (rec['private'] or (rec['publish_at'] and rec['publish_at'] > now))
            cards.append({'name': name, 'title': rec['title'], 'format': 'Short' if rec['short'] else 'long', 'lang': '', 'channel': '',
                          'series': '', 'length_s': int(rec['length_s']) if str(rec['length_s']).isdigit() else None,
                          'column': 'Published' if published else 'Scheduled', 'qa': None, 'held_file': False, 'reposts': reposts.get(name, []), 'notes': ['folder cleaned after upload'],
                          'thumb': None, 'sheet': None, 'video': None, 'description': '', 'slots': [], 'record': _rec_view(rec)})
    return {'columns': COLUMNS, 'cards': cards, 'now': now.isoformat(timespec='seconds')}


# ---- overview -------------------------------------------------------------

def overview(root=ROOT, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    stats_path = root / 'youtube-stats.json'
    stats = read_json(stats_path, []) or []
    records = upload_records(root / 'docs/video-metrics.csv')
    short_ids = {r['id'] for r in records.values() if r['short']} | {s['id'] for s in stats if '#shorts' in (s.get('title') or '').lower()}
    views = sum(s.get('views') or 0 for s in stats)
    shorts_views = sum(s.get('views') or 0 for s in stats if s['id'] in short_ids)
    ranked = sorted((s for s in stats if s.get('views') is not None), key=lambda s: s['views'], reverse=True)
    pick = lambda s: {'id': s['id'], 'title': s.get('title'), 'views': s.get('views'), 'avg_viewed': s.get('avg_viewed'), 'high_pay_share': s.get('high_pay_share')}
    age = None
    try:
        age = round((now.timestamp() - stats_path.stat().st_mtime) / 3600, 1)
    except OSError:
        pass
    reposts = repost_records(root / 'channel/reposts.json')
    return {
        'stats_available': bool(stats), 'stats_age_hours': age, 'videos_with_stats': len(stats),
        'total_views': views, 'shorts_views': shorts_views, 'long_views': views - shorts_views,
        'reposts_count': sum(len(v) for v in reposts.values()),
        'subs_gained': sum(s.get('subs') or 0 for s in stats),
        'subscribers_total': None, 'watch_hours': None, 'watch_hours_goal': LONG_FORM_HOURS_GOAL,
        'analytics_hint': 'Subscriber total and long-form watch hours are not in youtube-stats.json: run analytics (`youtube.py stats`, Studio Analytics).',
        'best': [pick(s) for s in ranked[:3]], 'worst': [pick(s) for s in ranked[-3:][::-1]],
        'window_note': 'youtube-stats.json covers the window it was pulled with (default 28 days); it has no 7-day split. Re-pull with `youtube.py stats --days 7`.',
    }


# ---- owner to-dos ---------------------------------------------------------

_OWNER_RE = re.compile(r'waiting (?:only )?on (?:the )?owner|owner to |owner:|owner\'s|awaiting owner|owner approval|owner "upload|owner judgement', re.I)


def todos(cards, jobs_dir=JOBS):
    text = read_text(Path(jobs_dir) / 'pending-checks.md')
    derived = []
    ready = [c for c in cards if c['column'] == 'Ready']
    if ready:
        derived.append(f'{len(ready)} finished video(s) wait for your Upload click: ' + ', '.join(c['name'] for c in ready))
    for line in text.splitlines():
        if line.startswith('- ') and _OWNER_RE.search(line) and not re.search(r'\bDONE\b', line):
            derived.append(line[2:].strip()[:260])
    return {'markdown': text, 'derived': derived[:14], 'found': bool(text)}


# ---- income ---------------------------------------------------------------

def income(root=ROOT):
    gum = []
    for f in sorted((root / 'channel/store').glob('*/listing.md')):
        t = read_text(f)
        title = re.search(r'^#\s+(.+)$', t, re.M)
        price = re.search(r'\*\*Price:\*\*\s*([^\s(]+)', t)
        gum.append({'name': f.parent.name, 'title': title.group(1).strip() if title else f.parent.name, 'price': price.group(1) if price else '?',
                    'status': 'Listing written; whether it is published is in the to-dos (Gumroad payout setup was still open on 30 Nov)'})
    fiv = []
    for m in re.finditer(r'^## (GIG [A-Z])\b.*?^\*\*Title[^*]*\*\*\s*([^\n]+)$', read_text(root / 'channel/fiverr/gigs.md'), re.M | re.S):
        fiv.append({'gig': m.group(1), 'title': m.group(2).strip(), 'status': 'Created on Fiverr; publishing waits on the owner\'s tax form (per pending-checks)'})
    kdp = (read_json(root / 'channel/series.json', {}) or {}).get('reposts', {}).get('kdp', {}) or {}
    notes = [f'{k}: {v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)}'[:500] for k, v in kdp.items()
             if k in ('status', 'book1', 'book2', 'sales_2026_11_28', 'next', 'limit_week')]
    books = []
    for f in sorted((root / 'books').glob('*/listing.md')):
        t = read_text(f)
        title = re.search(r'^#\s+KDP listing:\s*(.+)$', t, re.M)
        books.append({'dir': f.parent.name, 'title': title.group(1).strip() if title else f.parent.name,
                      'listing_says': 'not submitted' if re.search(r'not submitted', t, re.I) else 'no submission note'})
    return {'gumroad': gum, 'fiverr': fiv, 'kdp_notes': notes, 'kdp_books': books}


def full_state(root=ROOT, now=None, jobs_dir=JOBS):
    b = board(root, now, jobs_dir)
    return {'overview': overview(root, now), 'board': b, 'todos': todos(b['cards'], jobs_dir), 'income': income(root)}
