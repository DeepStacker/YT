"""Time every production step (owner, 2026-11-21: "keep measuring the duration for everything").

One row per step in <workspace>/docs/build-times.csv: when (UTC), video, style, format, the video's length, step,
seconds taken, machine load and whether it worked. build.py logs each step and youtube.py each upload, so the
numbers for planning (how long a Short, a long video, a 3D video takes) come from real runs, not guesses.
  scripts/py scripts/timelog.py            totals per step and per video kind from the log
"""
import csv, datetime, json, os, sys
from pathlib import Path

LOG = Path(__file__).resolve().parents[4] / 'docs/build-times.csv'
COLS = ['when_utc', 'video', 'style', 'format', 'video_s', 'step', 'seconds', 'load1', 'ok']


def log(video_dir, step, seconds, ok=True):
    v = Path(video_dir); S = {}
    try: S = json.loads((v / 'script.json').read_text())
    except (OSError, ValueError): pass
    try: vs = round(json.loads((v / 'data/lines.json').read_text())['duration'], 1)
    except (OSError, ValueError, KeyError): vs = S.get('duration', '')
    new = not LOG.exists(); LOG.parent.mkdir(parents=True, exist_ok=True)
    with LOG.open('a', newline='') as f:
        w = csv.writer(f)
        if new: w.writerow(COLS)
        w.writerow([datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M'), v.name, S.get('style', ''), S.get('format', 'tall'), vs,
                    step, round(seconds, 1), round(os.getloadavg()[0], 1), 'yes' if ok else 'no'])


def summary():
    if not LOG.exists(): sys.exit(f'no timings yet ({LOG})')
    rows = [r for r in csv.DictReader(LOG.open()) if r['ok'] == 'yes']
    by = {}
    for r in rows: by.setdefault((f"{r['style']} {r['format']}", r['step']), []).append(float(r['seconds']))
    for (kind, step), xs in sorted(by.items()):
        print(f'{kind:22} {step:8} runs {len(xs):3}  median {sorted(xs)[len(xs) // 2]:7.1f} s  max {max(xs):7.1f} s')


if __name__ == '__main__':
    summary()
