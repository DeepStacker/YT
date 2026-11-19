"""Merge a YouTube Studio analytics table into docs/video-metrics.csv and keep a dated history (stdlib only).

  python3 channel/metrics_import.py <table.json|table.csv> [--date 2026-11-20]

Input: the Studio "Advanced mode" content table (views, average percentage viewed, stayed to watch, subscribers),
either Studio's own CSV export or a JSON list read from the page, which is what Claude saves when it reads Studio in
the browser: `[{"id", "title", "views", "avg_viewed", "stayed", "subs"}]` ("id" optional). Rows are matched to
docs/video-metrics.csv by video ID when given (found in its platform link), else by title (the text in brackets in its
first column, case and "#shorts" ignored): titles get renamed, IDs don't. The metrics file keeps the latest
numbers; docs/video-metrics-history.csv gets one dated row per video per import, so trends can be compared week by week.
Why: the numbers were copied by hand and topic choice must follow them (owner, 2026-11-20).
Weekly routine (channel/README.md): read Studio's 28-day content table → save → run this → re-read docs/content-plan.md §12.
"""
import argparse, csv, datetime, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
METRICS, HISTORY = ROOT / 'docs/video-metrics.csv', ROOT / 'docs/video-metrics-history.csv'
key = lambda t: re.sub(r'[^a-z0-9]', '', re.sub(r'#shorts|\|.*$', '', t.lower()))
num = lambda v: re.sub(r'[^\d.]', '', str(v or ''))


def load(path):
    p = Path(path)
    if p.suffix == '.json': return json.loads(p.read_text())
    rows = list(csv.DictReader(p.open(encoding='utf-8-sig')))
    pick = lambda r, *names: next((r[n] for n in r if any(x in n.lower() for x in names)), '')
    return [{'title': pick(r, 'video title', 'title'), 'views': pick(r, 'views'), 'avg_viewed': pick(r, 'average percentage'),
             'stayed': pick(r, 'stayed'), 'subs': pick(r, 'subscribers')} for r in rows if pick(r, 'video title', 'title') not in ('', 'Total')]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('table'); ap.add_argument('--date', default=datetime.date.today().isoformat())
    a = ap.parse_args(); data = load(a.table)
    rows = list(csv.reader(METRICS.open())); head = rows[0]; col = {h: i for i, h in enumerate(head)}
    by_title = {}
    for r in rows[1:]:
        m = re.search(r'\((.*)\)', r[0]); by_title[key(m.group(1) if m else r[0])] = r
    new_hist = not HISTORY.exists(); hist = HISTORY.open('a', newline=''); hw = csv.writer(hist)
    if new_hist: hw.writerow(['date', 'title', 'views', 'avg_pct_viewed', 'viewed_vs_swiped_pct', 'subscribers_gained'])
    hit = miss = 0
    for d in data:
        hw.writerow([a.date, d['title'], num(d['views']), num(d['avg_viewed']), num(d['stayed']), num(d['subs'])])
        r = next((x for x in rows[1:] if d.get('id') and d['id'] in ','.join(x)), None) or by_title.get(key(d['title']))   # the video ID (in the platform link) beats a title, which can be renamed
        if not r: miss += 1; print(f'  not in video-metrics.csv: {d["title"]}'); continue
        hit += 1
        for field, v in (('views', d['views']), ('avg_pct_viewed', d['avg_viewed']), ('viewed_vs_swiped_pct', d['stayed']), ('subscribers_gained', d['subs'])):
            if num(v): r[col[field]] = num(v)
    hist.close()
    with METRICS.open('w', newline='') as f: csv.writer(f).writerows(rows)
    print(f'{hit} videos updated, {miss} not matched; history: {HISTORY.relative_to(ROOT)} ({a.date})')


if __name__ == '__main__':
    main()
