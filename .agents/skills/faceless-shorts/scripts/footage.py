"""Real footage for the Real Footage style: free stock clips per script line, cut to the narration (Python stdlib + ffmpeg).

  scripts/py scripts/footage.py <project> fetch [--refresh]    download one clip per line (cached in footage/)
  scripts/py scripts/footage.py <project> build                cut + crop + grade them into data/broll/f00001.jpg …
  scripts/py scripts/footage.py <project> placeholder           offline test clips instead of fetch (example, selftest)

script.json, per line:  "clip": "man scrolling phone in bed at night"   search words (English works best)
                        "clip_file": "footage/my_shot.mp4"             your own clip instead (filmed, or licensed)
                        "clip_from": 1.5                               start that many seconds into the clip
                        "focus": 0.3                                   horizontal crop centre, 0 left … 1 right
                        "pick": 2                                      use the 3rd search result instead of the 1st
Providers (free accounts, free for commercial use, no attribution required but credits are kept in data/footage.json):
  Pexels  — key in $PEXELS_API_KEY or ~/.faceless-shorts/pexels.key   (https://www.pexels.com/api/)
  Pixabay — key in $PIXABAY_API_KEY or ~/.faceless-shorts/pixabay.key (https://pixabay.com/api/docs/), used if no Pexels key
Each line's picture runs from just before the line (like cut(i) in the 3D styles) to just before the next, with a slow
push-in and a light grade, at 30 fps, 1080x1920. Run build again after voice.py/words.py whenever the timing changes.
"""
import argparse, json, os, shutil, subprocess, sys, urllib.parse, urllib.request
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
W, H, FPS = 1080, 1920, 30
UA = {'User-Agent': 'faceless-shorts/1.0'}


def key(name, env):
    if os.environ.get(env): return os.environ[env].strip()
    f = HOME / f'{name}.key'
    return f.read_text().strip() if f.exists() else None


def get_json(url, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers={**UA, **(headers or {})}), timeout=30) as r: return json.load(r)


def pexels(query, k, need):
    d = get_json('https://api.pexels.com/videos/search?' + urllib.parse.urlencode({'query': query, 'orientation': 'portrait', 'size': 'medium', 'per_page': 15}), {'Authorization': k})
    out = []
    for v in d.get('videos', []):
        files = [f for f in v['video_files'] if f.get('height') and f['height'] >= f.get('width', 0) and f.get('file_type') == 'video/mp4']
        if not files or v['duration'] < need: continue
        f = min(files, key=lambda f: abs(f['height'] - H) + (5000 if f['height'] < 1280 else 0))   # closest to 1920 tall, at least 720p
        out.append({'provider': 'Pexels', 'id': v['id'], 'page': v['url'], 'author': v['user']['name'], 'author_url': v['user']['url'], 'src': f['link'], 'duration': v['duration']})
    return out


def pixabay(query, k, need):
    d = get_json('https://pixabay.com/api/videos/?' + urllib.parse.urlencode({'key': k, 'q': query, 'per_page': 20, 'safesearch': 'true'}))
    out = []
    for v in d.get('hits', []):
        f = v['videos'].get('large') or v['videos'].get('medium')
        if not f or not f.get('url') or v['duration'] < need: continue
        out.append({'provider': 'Pixabay', 'id': v['id'], 'page': v['pageURL'], 'author': v['user'], 'author_url': f"https://pixabay.com/users/{v['user']}-{v['user_id']}/", 'src': f['url'], 'duration': v['duration'],
                    'portrait': f['height'] >= f['width']})
    return sorted(out, key=lambda c: not c['portrait'])   # vertical clips first; landscape ones get centre-cropped


def segments(P):
    """[(line, t0, t1)] in seconds: each line's picture, from just before it starts to just before the next one"""
    L = json.loads((P / 'data/lines.json').read_text()); lines, dur = L['lines'], L['duration']
    cuts = [0.0] + [max(0.0, ln['start'] - 0.08) for ln in lines[1:]]
    return [(i, cuts[i], cuts[i + 1] if i + 1 < len(lines) else dur) for i in range(len(lines))]


def fetch(P, S, refresh):
    pk, xk = key('pexels', 'PEXELS_API_KEY'), key('pixabay', 'PIXABAY_API_KEY')
    seg = {i: t1 - t0 for i, t0, t1 in segments(P)} if (P / 'data/lines.json').exists() else {}
    (P / 'footage').mkdir(exist_ok=True); credits = []
    for i, ln in enumerate(S['lines']):
        if ln.get('clip_file'): credits.append({'line': i, 'file': ln['clip_file'], 'provider': 'own'}); continue
        q = ln.get('clip') or S.get('clip')
        if not q: raise SystemExit(f'line {i} has no "clip" (search words) or "clip_file"')
        dst = P / 'footage' / f'L{i:02d}.mp4'; meta = dst.with_suffix('.json')
        if dst.exists() and meta.exists() and not refresh: credits.append(json.loads(meta.read_text())); continue
        if not (pk or xk): raise SystemExit('no stock-footage key: put a free Pexels key in ~/.faceless-shorts/pexels.key (https://www.pexels.com/api/)')
        need = seg.get(i, 3.0) + float(ln.get('clip_from', 0.5))
        hits = (pexels(q, pk, need) if pk else []) or (pixabay(q, xk, need) if xk else [])
        if not hits: raise SystemExit(f'line {i}: nothing found for "{q}" that is {need:.1f} s long: try other words')
        c = hits[min(int(ln.get('pick', 0)), len(hits) - 1)]
        with urllib.request.urlopen(urllib.request.Request(c['src'], headers=UA), timeout=120) as r, open(dst, 'wb') as f: shutil.copyfileobj(r, f)
        c = {'line': i, 'query': q, 'file': str(dst.relative_to(P)), **{k: v for k, v in c.items() if k != 'src'}}
        meta.write_text(json.dumps(c, indent=1)); credits.append(c)
        print(f'{i:2d} {c["provider"]} {c["id"]} by {c["author"]}  ← "{q}"', flush=True)
    (P / 'data').mkdir(exist_ok=True); (P / 'data/footage.json').write_text(json.dumps(credits, indent=1, ensure_ascii=False))
    print(f'data/footage.json: {len(credits)} clips. Next: footage.py build')


def placeholder(P, S):
    """offline stand-in clips (moving colour fields with the line's search words), so the example renders without a key"""
    (P / 'footage').mkdir(exist_ok=True); credits = []
    for i, ln in enumerate(S['lines']):
        dst = P / 'footage' / f'L{i:02d}.mp4'; hue = (i * 47) % 360
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'gradients=s=720x1280:d=12:speed=0.02:c0=0x203040:c1=0x{(hue * 377) % 0xFFFFFF:06x}:seed={i}', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', str(dst)], check=True)
        credits.append({'line': i, 'query': ln.get('clip', ''), 'file': str(dst.relative_to(P)), 'provider': 'placeholder'})
    (P / 'data').mkdir(exist_ok=True); (P / 'data/footage.json').write_text(json.dumps(credits, indent=1, ensure_ascii=False))
    print(f'{len(credits)} placeholder clips in footage/. Next: footage.py build')


def build(P, S):
    credits = {c['line']: c for c in json.loads((P / 'data/footage.json').read_text())}
    out = P / 'data/broll'; shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    for i, t0, t1 in segments(P):
        ln = S['lines'][i]; src = P / (ln.get('clip_file') or credits[i]['file'])
        n0, n1 = round(t0 * FPS), round(t1 * FPS); n = n1 - n0
        if n <= 0: continue
        fx = float(ln.get('focus', 0.5)); push = float(ln.get('push', 0.06))
        vf = (f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}:(iw-{W})*{fx}:(ih-{H})/2,'   # cover 9:16, crop at the focus
              f"zoompan=z='1+{push}*on/{max(1, n - 1)}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={FPS},"  # slow push-in
              'eq=contrast=1.06:saturation=1.08:brightness=-0.01,vignette=PI/5')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-stream_loop', '-1', '-ss', str(float(ln.get('clip_from', 0.5))), '-i', str(src), '-vf', vf,
                        '-frames:v', str(n), '-start_number', str(n0 + 1), '-q:v', '2', str(out / 'f%05d.jpg')], check=True)
        print(f'{i:2d} {t0:6.2f}-{t1:6.2f}  {n} frames  {src.name}', flush=True)
    total = len(list(out.glob('f*.jpg')))
    (P / 'data/broll.json').write_text(json.dumps({'fps': FPS, 'frames': total}))
    print(f'data/broll/: {total} frames at {FPS} fps. Next: node tools/capture.mjs check')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('mode', choices=['fetch', 'build', 'placeholder']); ap.add_argument('--refresh', action='store_true')
    a = ap.parse_args(); P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    if not shutil.which('ffmpeg'): sys.exit('ffmpeg is needed')
    {'fetch': lambda: fetch(P, S, a.refresh), 'build': lambda: build(P, S), 'placeholder': lambda: placeholder(P, S)}[a.mode]()


if __name__ == '__main__':
    main()
