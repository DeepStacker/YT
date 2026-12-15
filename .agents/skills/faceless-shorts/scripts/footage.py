"""Real footage for the Real Footage style: stock clips, real photos and screen captures, cut to the narration (stdlib + ffmpeg).

  scripts/py scripts/footage.py <project> search "words" [--n 15]   candidates: review/search/<words>.jpg (id, size, length)
  scripts/py scripts/footage.py <project> fetch [--refresh]           download every clip and Commons photo the script names
  scripts/py scripts/footage.py <project> build                       cut the clips into data/broll/f00001.jpg … + data/broll.json
  scripts/py scripts/footage.py <project> placeholder                 offline test clips instead of fetch (example, selftest)

One picture per line (the original format), or several (the fast format, owner's decision 2026-11-29: a new picture every
1-2 s). Per line in script.json:
  "clip": "man scrolling phone in bed"    stock search words (English works best); "pick": n takes the n-th result
  "clip_file": "footage/my_shot.mp4"      your own clip instead (filmed, or licensed)
  "clip_from", "focus", "push"            start offset s · horizontal crop centre 0 left … 1 right · push-in amount
  "shots": [ {...}, {...} ]               the fast format: pictures in order, the first at the line's cut, each later one on
                                          its "on" word (cut 0.06 s before the word is spoken). A picture is ONE of
    {"clip": "words" | "id": 57128, "pick", "from", "focus", "push", "speed"}       a stock video (Pixabay id = exact clip)
    {"image": "data/pages/keepa.png", "credit": "Keepa (keepa.com)", "url": "…"}    a still: screen capture or photo file
    {"commons": "File:Name.jpg" | "words"}                                          a Wikimedia Commons photo (free licences)
    {"color": "#101418"}                                                             a plain ground for a motion graphic
  plus "on", and for stills the move "from"/"to": [cx, cy, zoom] (the image point at the frame centre, 0..1, and the
  zoom, 1 = the image as wide as the frame; "fit": "cover" makes 1 = covering the frame) and "over": overlays drawn on
  top (core/graphics.js: count, strike, ratio, tag, mark, timer, line, kicker, stamp). Stills and overlays are drawn by
  the page (sharp at any zoom); clips are cut here into frames.
Fast-cut gate: when a script uses "shots" (or sets "max_shot"), build fails if any picture stays on screen longer than
"max_shot" seconds (default 2.6) and prints the average picture length.
Providers (free accounts, free for commercial use, no attribution required but credits are kept in data/footage.json):
  Pexels  — key in $PEXELS_API_KEY or ~/.faceless-shorts/pexels.key   (https://www.pexels.com/api/)
  Pixabay — key in $PIXABAY_API_KEY or ~/.faceless-shorts/pixabay.key (https://pixabay.com/api/docs/), used if no Pexels key;
            clips Pixabay marks as AI-generated or low quality are skipped; 4K and vertical clips rank first, because a
            1080p landscape clip cropped to 9:16 is upscaled 1.8x and looks soft (build warns about each one)
Run build again after voice.py/words.py whenever the timing changes.
"""
import argparse, json, os, re, shutil, subprocess, sys, time, unicodedata, urllib.parse, urllib.request
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
W, H, FPS = 1080, 1920, 30
UA = {'User-Agent': 'faceless-shorts/1.0'}
MAX_SHOT = 2.6        # fast format: no picture longer than this (owner, 2026-11-29: "a new picture every 1-2 s")
SOFT = 1.35           # a clip upscaled more than this to fill the frame is reported as soft


def key(name, env):
    if os.environ.get(env): return os.environ[env].strip()
    f = HOME / f'{name}.key'
    return f.read_text().strip() if f.exists() else None


def get_json(url, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers={**UA, **(headers or {})}), timeout=30) as r: return json.load(r)


def download(url, dst):
    for t in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r, open(dst, 'wb') as f: shutil.copyfileobj(r, f)
            return
        except Exception:
            if t == 2: raise
            time.sleep(3 + 4 * t)


def pexels(query, k, need):
    d = get_json('https://api.pexels.com/videos/search?' + urllib.parse.urlencode({'query': query, 'orientation': 'portrait', 'size': 'medium', 'per_page': 15}), {'Authorization': k})
    out = []
    for v in d.get('videos', []):
        files = [f for f in v['video_files'] if f.get('height') and f['height'] >= f.get('width', 0) and f.get('file_type') == 'video/mp4']
        if not files or v['duration'] < need: continue
        f = min(files, key=lambda f: abs(f['height'] - H) + (5000 if f['height'] < 1280 else 0))   # closest to 1920 tall, at least 720p
        out.append({'provider': 'Pexels', 'id': v['id'], 'page': v['url'], 'author': v['user']['name'], 'author_url': v['user']['url'], 'src': f['link'], 'duration': v['duration'],
                    'width': f['width'], 'height': f['height']})
    return out


def pix_hit(v):
    f = v['videos'].get('large') or {}
    if not f.get('url') or not f.get('width'): f = v['videos'].get('medium') or {}
    return {'provider': 'Pixabay', 'id': v['id'], 'page': v['pageURL'], 'author': v['user'], 'author_url': f"https://pixabay.com/users/{v['user']}-{v['user_id']}/", 'src': f.get('url'),
            'duration': v['duration'], 'width': f.get('width', 0), 'height': f.get('height', 0), 'thumb': f.get('thumbnail'), 'tags': v.get('tags', ''),
            'ai': bool(v.get('isAiGenerated')) or 'ai generated' in v.get('tags', '').lower(), 'low': bool(v.get('isLowQuality'))}


def upscale(c):
    """how much a clip is enlarged to cover 1080x1920 (1 or less = sharp)"""
    w, h = c.get('width') or 1, c.get('height') or 1
    return max(W / w, H / h)


def pixabay(query, k, need, n=20):
    d = get_json('https://pixabay.com/api/videos/?' + urllib.parse.urlencode({'key': k, 'q': query, 'per_page': max(3, min(200, n)), 'safesearch': 'true'}))
    out = [c for c in map(pix_hit, d.get('hits', [])) if c['src'] and c['duration'] >= need and not c['ai'] and not c['low']]
    return sorted(out, key=lambda c: upscale(c) > SOFT)   # sharp ones (4K, vertical) first, otherwise Pixabay's relevance order


def pixabay_id(vid, k):
    d = get_json('https://pixabay.com/api/videos/?' + urllib.parse.urlencode({'key': k, 'id': vid}))
    if not d.get('hits'): raise SystemExit(f'Pixabay clip {vid} not found')
    return pix_hit(d['hits'][0])


def norm(w):
    return re.sub(r"[^\w']+", '', unicodedata.normalize('NFC', str(w).lower()))


def word_start(words, line, word, keys=None):
    """timing.js Wd(word, line) in Python: the first word of that line that starts with `word` (case and punctuation ignored)"""
    n = norm((keys or {}).get(word, word))
    for w in words:
        if w['line'] == line and norm(w['w']).startswith(n): return w['s']
    raise SystemExit(f'line {line}: cue word "{word}" is not spoken in that line')


def pictures(P, S):
    """every picture of the film in order: [{line, t0, t1, spec}] (spec = the shot dict; a line without "shots" is one picture)"""
    L = json.loads((P / 'data/lines.json').read_text()); lines, dur = L['lines'], L['duration']
    words = json.loads((P / 'data/words.json').read_text()) if (P / 'data/words.json').exists() else []
    out = []
    for i, ln in enumerate(S['lines']):
        cut = 0.0 if i == 0 else max(0.0, lines[i]['start'] - 0.08)
        shots = ln.get('shots') or [{k: ln[k] for k in ('clip', 'clip_file', 'clip_from', 'focus', 'push', 'pick') if k in ln}]
        for j, sp in enumerate(shots):
            t0 = cut if j == 0 else max(cut, word_start(words, i, sp['on'], ln.get('keys')) - 0.06) if sp.get('on') else None
            if t0 is None: raise SystemExit(f'line {i} shot {j}: every picture after the first needs "on" (the word it cuts on)')
            out.append({'line': i, 'n': j, 't0': t0, 'spec': sp})
    for k, p in enumerate(out):
        p['t1'] = out[k + 1]['t0'] if k + 1 < len(out) else dur
        if p['t1'] <= p['t0']: raise SystemExit(f"line {p['line']} shot {p['n']}: its cue word comes before the previous picture's (order the shots by when they are said)")
    return out


def kind(sp):
    if sp.get('image') or sp.get('commons'): return 'image'
    if sp.get('color'): return 'color'
    return 'clip'


def clip_name(i, j, sp):
    return f"L{i:02d}{'' if j == 0 else chr(97 + j - 1)}" if not sp.get('id') else f"px-{sp['id']}"


def commons_get(P, q):
    """a free-licence Commons photo into data/photos/ (photos.py's search), with its credit"""
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import photos
    hits = photos.commons(q, 0)
    if not hits: raise SystemExit(f'Commons: no free-licence photo for "{q}"')
    url, cred = hits[0]
    name = 'commons-' + re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')[:60] + Path(urllib.parse.urlparse(url).path).suffix.lower().replace('.jpeg', '.jpg')
    dst = P / 'data/photos' / name; dst.parent.mkdir(parents=True, exist_ok=True)
    if not dst.exists(): dst.write_bytes(photos.fetch(url)); time.sleep(1.5)   # Wikimedia asks tools to go slowly
    return str(dst.relative_to(P)), cred


def fetch(P, S, refresh):
    pk, xk = key('pexels', 'PEXELS_API_KEY'), key('pixabay', 'PIXABAY_API_KEY')
    timed = (P / 'data/lines.json').exists() and (P / 'data/words.json').exists()
    seg = {(p['line'], p['n']): p['t1'] - p['t0'] for p in pictures(P, S)} if timed else {}
    (P / 'footage').mkdir(exist_ok=True); credits = []; changed = False
    for i, ln in enumerate(S['lines']):
        shots = ln.get('shots') or [{k: ln[k] for k in ('clip', 'clip_file', 'clip_from', 'pick') if k in ln}]
        for j, sp in enumerate(shots):
            k = kind(sp)
            if k == 'color': continue
            if k == 'image':
                if sp.get('commons'):
                    f, cred = commons_get(P, sp['commons'])
                    if sp.get('file') != f: sp['file'] = f; changed = True
                    credits.append({'line': i, 'shot': j, 'file': f, **cred})
                else:
                    if not (P / sp['image']).exists(): raise SystemExit(f'line {i} shot {j}: {sp["image"]} is missing (capture it with tools/webshot.mjs)')
                    if not sp.get('credit'): raise SystemExit(f'line {i} shot {j}: {sp["image"]} needs a "credit" (the site or photographer)')
                    credits.append({'line': i, 'shot': j, 'file': sp['image'], 'provider': 'Screen capture' if sp.get('url') else 'Image', 'author': sp['credit'], 'page': sp.get('url', '')})
                continue
            if sp.get('clip_file'): credits.append({'line': i, 'shot': j, 'file': sp['clip_file'], 'provider': 'own'}); continue
            dst = P / 'footage' / f'{clip_name(i, j, sp)}.mp4'; meta = dst.with_suffix('.json')
            if dst.exists() and meta.exists() and not refresh: credits.append({**json.loads(meta.read_text()), 'line': i, 'shot': j}); continue
            if sp.get('id'):
                if not xk: raise SystemExit('a Pixabay "id" needs the Pixabay key in ~/.faceless-shorts/pixabay.key')
                c = pixabay_id(sp['id'], xk)
            else:
                q = sp.get('clip') or S.get('clip')
                if not q: raise SystemExit(f'line {i} shot {j} has no "clip" (search words), "id", "image", "commons" or "color"')
                if not (pk or xk): raise SystemExit('no stock-footage key: put a free Pexels key in ~/.faceless-shorts/pexels.key (https://www.pexels.com/api/)')
                need = seg.get((i, j), 3.0) + float(sp.get('from', sp.get('clip_from', 0.5)))
                hits = (pexels(q, pk, need) if pk else []) or (pixabay(q, xk, need) if xk else [])
                if not hits: raise SystemExit(f'line {i}: nothing found for "{q}" that is {need:.1f} s long: try other words')
                c = hits[min(int(sp.get('pick', 0)), len(hits) - 1)]
            download(c['src'], dst)
            c = {'line': i, 'shot': j, 'query': sp.get('clip', ''), 'file': str(dst.relative_to(P)), **{k: v for k, v in c.items() if k not in ('src', 'thumb')}}
            meta.write_text(json.dumps(c, indent=1)); credits.append(c)
            print(f'{i:2d}.{j} {c["provider"]} {c["id"]} by {c["author"]}  {c.get("width")}x{c.get("height")}  ← "{sp.get("clip") or sp.get("id")}"', flush=True)
    if changed: (P / 'script.json').write_text(json.dumps(S, indent=1, ensure_ascii=False) + '\n')   # Commons files are pinned in the script
    # stills go into data/photos.json too: deliver.py credits that file in the description (CC BY / BY-SA photos require it)
    pj = P / 'data/photos.json'; reg = json.loads(pj.read_text()) if pj.exists() else {}
    for c in credits:
        if c.get('file', '').startswith('data/') and c.get('author'): reg[Path(c['file']).name] = {k: c[k] for k in ('provider', 'author', 'page', 'note') if c.get(k)}
    if reg: (P / 'data').mkdir(exist_ok=True); pj.write_text(json.dumps(reg, indent=1, ensure_ascii=False))
    (P / 'data').mkdir(exist_ok=True); (P / 'data/footage.json').write_text(json.dumps(credits, indent=1, ensure_ascii=False))
    print(f'data/footage.json: {len(credits)} pictures credited. Next: footage.py build')


def search(P, q, n):
    """a contact sheet of stock candidates, to choose clips by eye (put the chosen one's id in the script)"""
    xk = key('pixabay', 'PIXABAY_API_KEY')
    if not xk: raise SystemExit('search needs the Pixabay key (~/.faceless-shorts/pixabay.key)')
    hits = pixabay(q, xk, 0, n * 2)[:n]
    if not hits: raise SystemExit(f'nothing found for "{q}"')
    tmp = P / 'review/search/tmp'; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True)
    for k, c in enumerate(hits):   # tiles in the printed order, left to right, top to bottom (this ffmpeg may lack drawtext)
        src = tmp / f'{k:02d}.jpg'; download(c['thumb'], src)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-vf', 'scale=480:270:force_original_aspect_ratio=decrease,pad=480:280:(ow-iw)/2:0:black', str(tmp / f't{k:02d}.jpg')], check=True)
        print(f"{k + 1:2d}. {c['id']:>8}  {c['width']}x{c['height']}  {c['duration']:>3}s  {'SOFT ' if upscale(c) > SOFT else 'sharp'}  {c['tags'][:70]}")
    out = P / 'review/search' / (re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-') + '.jpg')
    cols = 4; rows = (len(hits) + cols - 1) // cols
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '1', '-i', str(tmp / 't%02d.jpg'), '-vf', f'tile={cols}x{rows}:color=black', '-frames:v', '1', str(out)], check=True)
    shutil.rmtree(tmp, ignore_errors=True); print(f'→ {out.relative_to(P)}')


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
    credits = json.loads((P / 'data/footage.json').read_text())
    byshot = {(c['line'], c.get('shot', 0)): c for c in credits}
    out = P / 'data/broll'; shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    pics, shots, soft = pictures(P, S), [], []
    for p in pics:
        i, j, sp, t0, t1 = p['line'], p['n'], p['spec'], p['t0'], p['t1']
        n0, n1 = round(t0 * FPS), round(t1 * FPS); n = n1 - n0
        k = kind(sp); rec = {'line': i, 'n': j, 't0': round(t0, 3), 't1': round(t1, 3), 'kind': k}
        if k == 'clip' and n > 0:
            c = byshot.get((i, j)) or {}
            src = P / (sp.get('clip_file') or c.get('file') or '')
            if not src.is_file(): raise SystemExit(f'line {i} shot {j}: no clip file: run footage.py fetch')
            if c.get('width') and upscale(c) > SOFT: soft.append(f"{i}.{j} ({c['width']}x{c['height']}, x{upscale(c):.1f})")
            fx = float(sp.get('focus', 0.5)); push = float(sp.get('push', 0.06)); spd = float(sp.get('speed', 1.0))
            vf = (f'setpts=PTS/{spd},fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}:(iw-{W})*{fx}:(ih-{H})/2,'   # cover 9:16, crop at the focus
                  f"zoompan=z='1+{push}*on/{max(1, n - 1)}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={FPS},"  # slow push-in
                  'eq=contrast=1.06:saturation=1.08:brightness=-0.01,unsharp=5:5:0.5,vignette=PI/5')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-stream_loop', '-1', '-ss', str(float(sp.get('from', sp.get('clip_from', 0.5)))), '-i', str(src), '-vf', vf,
                            '-frames:v', str(n), '-start_number', str(n0 + 1), '-q:v', '2', str(out / 'f%05d.jpg')], check=True)
            rec['f0'] = n0 + 1
        elif k == 'image':
            rec['file'] = sp.get('file') or sp['image']
            note = (byshot.get((i, j)) or {}).get('note')   # a Commons photo shows its photographer and licence on screen
            if note and not sp.get('credit'): rec['credit'] = note.replace('Photo: ', '').replace(', Wikimedia Commons', ' · Wikimedia Commons')
        print(f"{i:2d}.{j} {t0:6.2f}-{t1:6.2f}  {t1 - t0:4.2f} s  {k:5s} {rec.get('file') or sp.get('clip') or sp.get('id') or sp.get('clip_file') or sp.get('color', '')}", flush=True)
        shots.append(rec)
    total = round(pics[-1]['t1'] * FPS) if pics else 0
    (P / 'data/broll.json').write_text(json.dumps({'fps': FPS, 'frames': total, 'shots': shots}, indent=1))
    lens = [p['t1'] - p['t0'] for p in pics]; worst = max(range(len(lens)), key=lambda k: lens[k])
    print(f'data/broll.json: {len(pics)} pictures, average {sum(lens) / len(lens):.2f} s, longest {lens[worst]:.2f} s (line {pics[worst]["line"]})')
    if soft: print('soft clips (upscaled; pick 4K or vertical ones): ' + ', '.join(soft))
    fast = any(ln.get('shots') for ln in S['lines']) or 'max_shot' in S
    lim = float(S.get('max_shot', MAX_SHOT))
    if fast:
        long = [f"{p['line']}.{p['n']} ({l:.1f} s)" for p, l in zip(pics, lens) if l > lim]
        if long: sys.exit(f'FAST CUTS FAILED: pictures over {lim} s: {", ".join(long)} (add a picture on a word, or split the line)')
        print(f'FAST CUTS OK (every picture at most {lim} s)')
    print('Next: node tools/capture.mjs check')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('mode', choices=['fetch', 'build', 'placeholder', 'search'])
    ap.add_argument('query', nargs='?'); ap.add_argument('--refresh', action='store_true'); ap.add_argument('--n', type=int, default=16)
    a = ap.parse_args(); P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    if not shutil.which('ffmpeg'): sys.exit('ffmpeg is needed')
    if a.mode == 'search': return search(P, a.query or sys.exit('search needs words'), a.n)
    {'fetch': lambda: fetch(P, S, a.refresh), 'build': lambda: build(P, S), 'placeholder': lambda: placeholder(P, S)}[a.mode]()


if __name__ == '__main__':
    main()
