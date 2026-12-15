"""Free disk space from finished videos (stdlib only). Nothing is touched without --apply.

  scripts/py scripts/clean.py <video-folder>...             list what each folder's build outputs take
  scripts/py scripts/clean.py --published                   the same for every video marked PUBLIC in docs/video-metrics.csv
  ... --apply                                               delete the rebuildable outputs: review/, data/voice-cache/, data/*.wav
  ... --apply --archive DIR                                 also MOVE renders/ (the published masters) to DIR/<video>/
  scripts/py scripts/clean.py --uploaded --apply --archive DIR --remove
                                                            every video uploaded to YouTube (public or scheduled, not
                                                            private): masters to DIR, its fingerprint to
                                                            channel/published.json, its source to DIR/<video>/source/,
                                                            then the folder is removed from the workspace

Why: a video's narration, voice cache and review frames are only needed while it is being built or changed; once it is
published they are dead weight (about 1.4 GB across the first 30 videos, 2026-11-19). The renders are the only copy of
each master, so they are moved, never deleted. A video can still be rebuilt after cleaning (voice.py re-speaks it).
--remove (owner's decision, 2026-11-22: "delete those video folders which have been uploaded") takes the folder out of
the workspace; its title, hook, mid-video question and series stay in channel/published.json, which engage.py's
uniqueness rule reads, so later videos still can't copy it. Its source (script.json, storyboard, src/, the small data
files) moves to DIR/<video>/source/ (2026-12-03: the Hindi editions of Hoover Dam and Cheyenne Mountain could not be made
because --remove had deleted the scenes they were to reuse); copy it back to videos/<video> to edit or re-render.
"""
import argparse, csv, json, re, shutil, sys
import os
from pathlib import Path


def size(p):
    if not p.exists(): return 0
    return p.stat().st_size if p.is_file() else sum(f.stat().st_size for f in p.rglob('*') if f.is_file())


def published(root):
    rows = csv.reader((root / 'docs/video-metrics.csv').open())
    next(rows, None)
    names = {r[0].split(' (')[0].strip() for r in rows if r and 'PUBLIC' in ','.join(r)}
    return [root / 'videos' / n for n in sorted(names) if (root / 'videos' / n).is_dir()]


def uploaded(root):
    """folders of videos on YouTube (an upload date, not private): their masters are archived and the folder can go"""
    rows = csv.reader((root / 'docs/video-metrics.csv').open()); next(rows, None)
    names = {r[0].split(' (')[0].strip() for r in rows if len(r) > 2 and r[2].strip() and 'PRIVATE' not in r[-1]}
    # a video whose subtitles are still queued (youtube.py upload --subs-later) needs its folder until `subs-due` has run
    home = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts')); waiting = set()
    for q in home.glob('pending-subs-*.json'): waiting |= {Path(j['video']).name for j in json.loads(q.read_text() or '[]')}
    for n in sorted(names & waiting): print(f'skip {n}: subtitles still queued (youtube.py subs-due)')
    return [root / 'videos' / n for n in sorted(names - waiting) if (root / 'videos' / n).is_dir()]


def fingerprint(v):
    """what engage.py's uniqueness rule compares (title, hook, mid-video question) plus where the video lives"""
    S = json.loads((v / 'script.json').read_text()); L = S.get('lines') or [{}]; m = v.parent.parent / 'docs/video-metrics.csv'
    row = next((r for r in csv.reader(m.open()) if r and r[0].split(' (')[0].strip() == v.name), []) if m.exists() else []
    # the metrics log does not quote titles with commas, so a row's fields can shift: find the date and link by their shape
    j = ','.join(row); dm = re.search(r'\b(20\d\d-\d\d-\d\d)\b', j); um = re.search(r'https?://[^\s,]+', j)
    return {'name': v.name, 'title': S.get('title', ''), 'hook': L[0].get('text', ''), 'ask': next((l['text'] for l in L if l.get('cta') == 'mid'), ''),
            'series': S.get('series', ''), 'date': dm.group(1) if dm else '', 'url': um.group(0) if um else '',
            # engage.py's look-alike rule compares scene mixes with removed videos too (2026-11-22)
            'format': S.get('format', ''), 'lang': S.get('lang', 'en'), 'scenes': [sc.get('type') for l in L for sc in [l.get('scene') or l.get('scene3d')] if sc]}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('folders', nargs='*'); ap.add_argument('--published', action='store_true')
    ap.add_argument('--apply', action='store_true'); ap.add_argument('--archive'); ap.add_argument('--uploaded', action='store_true'); ap.add_argument('--remove', action='store_true')
    a = ap.parse_args(); root = Path(__file__).resolve().parents[4]
    if a.remove and not a.archive: sys.exit('--remove needs --archive DIR: the masters must be moved out before a folder is deleted')
    folders = [Path(f).resolve() for f in a.folders] + (published(root) if a.published else []) + (uploaded(root) if a.uploaded else [])
    if not folders: sys.exit('name video folders, or pass --published or --uploaded')

    total = 0
    for v in folders:
        if not (v / 'script.json').exists(): print(f'skip {v}: not a video folder'); continue
        junk = [v / 'review', v / 'data/voice-cache'] + sorted((v / 'data').glob('*.wav'))
        freed = sum(size(p) for p in junk); total += freed
        rend = v / 'renders'; rs = size(rend)
        print(f'{v.name:32s} rebuildable {freed / 1e6:7.1f} MB' + (f' · renders {rs / 1e6:6.1f} MB' + (' → archive' if a.archive else ' (kept)') if rs else '') + (' · folder → archive/source' if a.remove else ''))
        if not a.apply: continue
        for p in junk:
            if p.is_dir(): shutil.rmtree(p)
            elif p.exists(): p.unlink()
        if a.archive and rs:
            dest = Path(a.archive).expanduser() / v.name; dest.mkdir(parents=True, exist_ok=True)
            for f in rend.iterdir(): shutil.move(str(f), str(dest / f.name))
            total += rs
        if a.remove:   # the registry sits in the workspace that holds the video (videos/<name> -> channel/published.json)
            reg = v.parent.parent / 'channel/published.json'; done = json.loads(reg.read_text()) if reg.exists() else []
            done = [d for d in done if d['name'] != v.name] + [fingerprint(v)]; reg.parent.mkdir(exist_ok=True)
            reg.write_text(json.dumps(sorted(done, key=lambda d: d['date']), indent=1, ensure_ascii=False) + '\n')
            src = Path(a.archive).expanduser() / v.name / 'source'
            if src.exists(): shutil.rmtree(src)   # a re-cleaned video: the newer source wins
            src.parent.mkdir(parents=True, exist_ok=True); total += size(v); shutil.move(str(v), str(src))
    print(f'{"freed" if a.apply else "would free"} {total / 1e9:.2f} GB' + ('' if a.apply else '  (dry run: add --apply)'))


if __name__ == '__main__':
    main()
