"""Free disk space from finished videos (stdlib only). Nothing is touched without --apply.

  scripts/py scripts/clean.py <video-folder>...             list what each folder's build outputs take
  scripts/py scripts/clean.py --published                   the same for every video marked PUBLIC in docs/video-metrics.csv
  ... --apply                                               delete the rebuildable outputs: review/, data/voice-cache/, data/*.wav
  ... --apply --archive DIR                                 also MOVE renders/ (the published masters) to DIR/<video>/

Why: a video's narration, voice cache and review frames are only needed while it is being built or changed; once it is
published they are dead weight (about 1.4 GB across the first 30 videos, 2026-11-19). The renders are the only copy of
each master, so they are moved, never deleted. A video can still be rebuilt after cleaning (voice.py re-speaks it).
"""
import argparse, csv, shutil, sys
from pathlib import Path


def size(p):
    if not p.exists(): return 0
    return p.stat().st_size if p.is_file() else sum(f.stat().st_size for f in p.rglob('*') if f.is_file())


def published(root):
    rows = csv.reader((root / 'docs/video-metrics.csv').open())
    next(rows, None)
    names = {r[0].split(' (')[0].strip() for r in rows if r and 'PUBLIC' in ','.join(r)}
    return [root / 'videos' / n for n in sorted(names) if (root / 'videos' / n).is_dir()]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('folders', nargs='*'); ap.add_argument('--published', action='store_true')
    ap.add_argument('--apply', action='store_true'); ap.add_argument('--archive')
    a = ap.parse_args(); root = Path(__file__).resolve().parents[4]
    folders = [Path(f).resolve() for f in a.folders] + (published(root) if a.published else [])
    if not folders: sys.exit('name video folders, or pass --published')
    total = 0
    for v in folders:
        if not (v / 'script.json').exists(): print(f'skip {v}: not a video folder'); continue
        junk = [v / 'review', v / 'data/voice-cache'] + sorted((v / 'data').glob('*.wav'))
        freed = sum(size(p) for p in junk); total += freed
        rend = v / 'renders'; rs = size(rend)
        print(f'{v.name:32s} rebuildable {freed / 1e6:7.1f} MB' + (f' · renders {rs / 1e6:6.1f} MB' + (' → archive' if a.archive else ' (kept)') if rs else ''))
        if not a.apply: continue
        for p in junk:
            if p.is_dir(): shutil.rmtree(p)
            elif p.exists(): p.unlink()
        if a.archive and rs:
            dest = Path(a.archive).expanduser() / v.name; dest.mkdir(parents=True, exist_ok=True)
            for f in rend.iterdir(): shutil.move(str(f), str(dest / f.name))
            total += rs
    print(f'{"freed" if a.apply else "would free"} {total / 1e9:.2f} GB' + ('' if a.apply else '  (dry run: add --apply)'))


if __name__ == '__main__':
    main()
