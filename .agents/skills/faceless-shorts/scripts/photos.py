"""Real photos for "photo" scenes (stdlib only): one free stock photo per scene, cached in data/photos/.

  scripts/py scripts/photos.py <project>             fetch a photo for every "photo" scene that has a "query" and no file yet
  scripts/py scripts/photos.py <project> --refresh   fetch again (e.g. after changing a query or "pick")

script.json scene: { "type": "photo", "query": "warehouse store aisle", "pick": 0, "pan": "in" } → the tool sets "file".
Real, named subjects (2026-11-21, owner: "whenever we mention someone, their image should be there"): a "photo" or "who"
scene with "commons": "Jensen Huang" searches Wikimedia Commons and keeps only free licences that allow commercial use
(CC0, public domain, CC BY, CC BY-SA); it sets "note" to the photographer and licence, shown on screen, and the credit
goes into the description. Try "pick": 1, 2... when the first result is the wrong picture, or name the exact file
("commons": "File:Some_photo.jpg"); always look at it.
Backdrops: "backdrop": { "commons": "TSMC Fab 18" } on a chapter (long videos) or a scene puts that photo, blurred and
tinted in the chapter colour, behind the animated drawing, so a real picture is on screen all the time.
Providers (free accounts, free commercial licence, attribution not required; credits kept in data/photos.json and added
to the description by deliver.py): Pexels (key in $PEXELS_API_KEY or ~/.faceless-shorts/pexels.key, https://www.pexels.com/api/)
or Pixabay (key in $PIXABAY_API_KEY or ~/.faceless-shorts/pixabay.key) when there is no Pexels key, or, with no key at
all, Openverse (api.openverse.org: CC0, public-domain and CC BY photos allowed for commercial use; CC BY needs the credit,
which deliver.py adds to the description).
Why (2026-11-20): the owner wanted videos to feel natural and real; a real photo with documentary camera motion between
the animated scenes does that for one image per scene (video clips would mean thousands of extracted frames per scene).
Rules: stock people and places are illustrations, never the subject of a claim; never brand logos as if official.
"""
import argparse, json, os, re, sys, urllib.parse, urllib.request
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
UA = {'User-Agent': 'faceless-shorts/1.0'}


def key(name, env):
    k = os.environ.get(env) or ((HOME / name).read_text().strip() if (HOME / name).exists() else '')
    return k or None


def fetch(url, headers=None, tries=3):
    import time
    for t in range(tries):   # photo hosts behind Openverse are many and sometimes slow: retry, then let the caller move on
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={**UA, **(headers or {})}), timeout=40) as r: return r.read()
        except Exception as e:
            if t == tries - 1: raise
            time.sleep(2 + 3 * t)


def get_json(url, headers):
    return json.loads(fetch(url, headers))


def search(q, pick, wide):
    pk, xk = key('pexels.key', 'PEXELS_API_KEY'), key('pixabay.key', 'PIXABAY_API_KEY')
    if pk:
        d = get_json('https://api.pexels.com/v1/search?' + urllib.parse.urlencode({'query': q, 'per_page': 10, 'orientation': 'square' if wide else 'portrait'}), {'Authorization': pk})
        ph = d.get('photos', [])
        if len(ph) > pick: p = ph[pick]; return p['src']['large2x'], {'provider': 'Pexels', 'author': p.get('photographer'), 'page': p.get('url')}
    elif xk:
        d = get_json('https://pixabay.com/api/?' + urllib.parse.urlencode({'key': xk, 'q': q, 'image_type': 'photo', 'per_page': 10, 'safesearch': 'true', 'orientation': 'horizontal' if wide else 'vertical'}), {})
        h = d.get('hits', [])
        if len(h) > pick: p = h[pick]; return p['largeImageURL'], {'provider': 'Pixabay', 'author': p.get('user'), 'page': p.get('pageURL')}
    else:   # no key: Openverse (WordPress.org), openly licensed photos, commercial use and changes allowed; CC BY needs a credit
        d = get_json('https://api.openverse.org/v1/images/?' + urllib.parse.urlencode({'q': q, 'license': 'cc0,pdm,by', 'license_type': 'commercial,modification',
                     'aspect_ratio': 'square' if wide else 'tall', 'size': 'large', 'mature': 'false', 'page_size': 20}), {})
        r = [x for x in d.get('results', []) if (x.get('width') or 0) >= 900][pick:pick + 5]
        return [(p['url'], {'provider': f"Openverse, {(p.get('license') or '').upper()} {p.get('license_version') or ''}".strip(), 'author': p.get('creator') or 'unknown',
                 'page': p.get('foreign_landing_url')}) for p in r], None
    return None, None


FREE = re.compile(r'^(cc0|public domain|pd\b|pdm|cc by(-sa)? \d)', re.I)   # licences that allow commercial use in a video, with credit



def artist_text(html):
    """the photographer as plain text from Commons' Artist field: hidden copies (display: none, Commons repeats a creator's
    name in a hidden span: "Unknown artistUnknown artist", 2026-11-30) and tags removed"""
    html = re.sub(r'<(\w+)[^>]*display:\s*none[^>]*>.*?</\1>', '', html or '', flags=re.S)
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html)).strip() or 'unknown'

def commons(q, pick, strict=False):
    """real photos of a named person, company, building or product: Wikimedia Commons, free licences only.
    Returns [(url, credit)] best first; the credit's 'note' is shown on screen and goes into the description.
    strict ("who" scenes): the file's title must contain every word searched, because Commons search is full-text and a
    name with no free photo returned unrelated pictures (a bird hide for "Michael Burry", 2026-11-21)."""
    exact = q.startswith('File:')   # an exact Commons file, when search finds the wrong picture or none ("File:Name.jpg")
    if exact: strict = False
    find = {'titles': q} if exact else {'generator': 'search', 'gsrnamespace': 6, 'gsrsearch': f'{q} filetype:bitmap', 'gsrlimit': 20}
    d = get_json('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query', 'format': 'json', **find, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 1920}), {})   # a standard thumbnail size: others are rate-limited (HTTP 429, 2026-11-21)
    pages = sorted((d.get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 99))
    out = []
    for p in pages:
        ii = (p.get('imageinfo') or [{}])[0]; m = ii.get('extmetadata') or {}
        lic = (m.get('LicenseShortName') or {}).get('value', '')
        if not FREE.match(lic) or (ii.get('width') or 0) < 500: continue
        if strict and not all(w in re.sub(r'[_\W]+', ' ', p.get('title', '')).lower().split() for w in q.lower().split()): continue
        who = artist_text((m.get('Artist') or {}).get('value', ''))
        out.append((ii.get('thumburl') or ii['url'], {'provider': f'Wikimedia Commons, {lic}', 'author': who[:80], 'page': ii.get('descriptionurl'),
                                                      'note': f'Photo: {who[:40]}, {lic}, Wikimedia Commons'}))
    return out[pick:pick + 5]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--refresh', action='store_true'); a = ap.parse_args()
    P = Path(a.project); S = json.loads((P / 'script.json').read_text()); out = P / 'data/photos'; out.mkdir(parents=True, exist_ok=True)
    cj = P / 'data/photos.json'; credits = json.loads(cj.read_text()) if cj.exists() else {}
    wide = S.get('format') == 'wide'; n = 0
    # every picture spec: "photo"/"who" scenes, and "backdrop" photos on a scene or a chapter (shown softly behind the drawing)
    specs = [ln.get('scene') or ln.get('scene3d') for ln in S['lines'] if (ln.get('scene') or ln.get('scene3d') or {}).get('type') in ('photo', 'who')]   # 2D or Studio 3D
    specs += [o['backdrop'] for o in [ln.get('scene') or {} for ln in S['lines']] + S.get('chapters', []) if isinstance(o.get('backdrop'), dict)]
    specs += S.get('photos', [])   # one-timeline Studio 3D videos: the photos their own shots.js shows (data/photos/<file>)
    for sc in specs:
        q = sc.get('commons') or sc.get('query')   # "commons": a named, real subject; "query": a stock illustration
        if not q: continue
        if sc.get('file') and (out / sc['file']).exists() and not a.refresh: continue
        try:
            if sc.get('commons'): url, cred = commons(q, int(sc.get('pick', 0)), strict=sc.get('type') == 'who'), None
            else: url, cred = search(q, int(sc.get('pick', 0)), wide)
        except Exception as e: print(f'  search failed for "{q}" ({e}); try again later'); continue
        cands = url if isinstance(url, list) else ([(url, cred)] if url else [])
        f = ('commons-' if sc.get('commons') else '') + re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')[:50] + f"-{sc.get('pick', 0)}.jpg"
        err = None
        if sc.get('commons'): import time; time.sleep(1.5)   # Wikimedia asks tools to go slowly; bursts got HTTP 429
        for url, cred in cands:
            try: (out / f).write_bytes(fetch(url)); break
            except Exception as e: err = e; continue
        else:   # say why: a rate limit (HTTP 429) needs a later retry, not a new query
            print(f'  no photo for "{q}": ' + (f'download failed ({err}); retry later' if err else f'no result; change the {"commons search" if sc.get("commons") else "query"}')); continue
        sc['file'] = f; credits[f] = {**cred, 'query': q}; n += 1; print(f'  {f}  ({cred["provider"]}: {cred["author"]})')
        if cred.get('note') and (not sc.get('note') or sc['note'].startswith('Photo: ')): sc['note'] = cred['note']   # the credit a free licence asks for, on screen; a hand-written note stays
    (P / 'script.json').write_text(json.dumps(S, indent=1, ensure_ascii=False)); cj.write_text(json.dumps(credits, indent=1))
    print(f'{n} photo(s) fetched → data/photos/ (credits in data/photos.json)')


if __name__ == '__main__':
    main()
