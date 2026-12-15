"""Real 3D models for the Studio 3D engine: free-licence glTF models from Sketchfab (Python stdlib).

  scripts/py scripts/models3d.py search "city car" [--max-faces 300000]   list downloadable free-licence models
  scripts/py scripts/models3d.py get <uid> <name>                          download one into the model library
  scripts/py scripts/models3d.py list                                      what the library holds, with credits
  scripts/py scripts/models3d.py haven-search hdri|model|texture [category] Poly Haven assets (all CC0, no account)
  scripts/py scripts/models3d.py haven <slug> <name> [--res 2k]            download one: an HDRI as <name>/env.hdr
                                                                           (real-world light for E.environment), a model as glTF
  scripts/py scripts/models3d.py import <file.gltf|glb> <name> --title T --author A --url U [--anims-only]
                                                                           a CC0 / CC BY model downloaded by hand from its
                                                                           author's page, repacked as a compact <name>/scene.glb

The library is ~/.faceless-shorts/models/<name>/ (scene.gltf + textures, and model.json with the licence and author),
shared by every video. A video uses a model by name (scenes load models/<name>/scene.gltf; capture.mjs serves the
library at /models/). deliver.py credits each model a video uses in its description.
Only CC0 and CC BY models are taken (free for commercial use; CC BY needs the credit, which we always give). The token
(a free Sketchfab account, Settings > Password & API) lives in ~/.faceless-shorts/sketchfab.key and is never printed.
Models of real branded products carry the maker's trademarks: use them as background traffic, never as the subject of
a claim, and prefer unbranded ones.
"""
import argparse, base64, io, json, os, struct, sys, urllib.parse, urllib.request, zipfile
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
LIB = HOME / 'models'
API = 'https://api.sketchfab.com/v3'
FREE = {'cc0', 'by'}   # Sketchfab licence slugs we accept


def token():
    f = HOME / 'sketchfab.key'
    if not f.exists(): sys.exit(f'no Sketchfab token: save it in {f} (a free account, Settings > Password & API)')
    return f.read_text().strip()


def get(url, auth=False):
    h = {'User-Agent': 'faceless-shorts/1.0'}
    if auth: h['Authorization'] = 'Token ' + token()
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=120) as r: return r.read()


def info(uid):
    return json.loads(get(f'{API}/models/{uid}'))


def search(q, max_faces):
    qs = urllib.parse.urlencode({'type': 'models', 'q': q, 'downloadable': 'true', 'count': 24, 'sort_by': '-likeCount', 'max_face_count': max_faces})
    for m in json.loads(get(f'{API}/search?{qs}'))['results']:
        lic = (info(m['uid']).get('license') or {}).get('slug', '?')   # search results omit the licence: ask per model
        if lic in FREE: print(f"{m['uid']}  {m['faceCount']:>8} faces  {lic:<4} {m['name'][:48]}  by {m['user']['username']}")


def download(uid, name):
    m = info(uid); lic = (m.get('license') or {}).get('slug')
    if lic not in FREE: sys.exit(f'{uid}: licence {lic!r} is not CC0 or CC BY; not downloaded')
    links = json.loads(get(f'{API}/models/{uid}/download', auth=True))
    if 'gltf' not in links: sys.exit(f'{uid}: no glTF download offered ({", ".join(links)})')
    dst = LIB / name; dst.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(get(links['gltf']['url']))) as z:
        for n in z.namelist():   # never write outside the model's folder (a zip can hold "../" paths)
            p = (dst / n).resolve()
            if not str(p).startswith(str(dst.resolve()) + os.sep): sys.exit(f'{uid}: unsafe path in the zip: {n}')
        z.extractall(dst)
    credit = {'uid': uid, 'name': m['name'], 'author': m['user']['displayName'] or m['user']['username'],
              'author_url': m['user']['profileUrl'], 'url': m['viewerUrl'], 'license': m['license']['label'], 'faces': m.get('faceCount')}
    (dst / 'model.json').write_text(json.dumps(credit, indent=2))
    print(f"{name}: {m['name']} by {credit['author']} ({credit['license']}), {credit['faces']} faces → {dst}")


HAVEN = 'https://api.polyhaven.com'
HAVEN_KINDS = {'hdri': 'hdris', 'model': 'models', 'texture': 'textures'}


def haven_search(kind, category):
    qs = f'?t={HAVEN_KINDS[kind]}' + (f'&categories={urllib.parse.quote(category)}' if category else '')
    for slug, m in sorted(json.loads(get(HAVEN + '/assets' + qs)).items(), key=lambda x: -x[1].get('download_count', 0))[:40]:
        print(f"{slug:<36} {m['name'][:36]:<36} {', '.join(m.get('categories', [])[:5])}")


def fetch_to(url, dst):
    dst.parent.mkdir(parents=True, exist_ok=True); dst.write_bytes(get(url))


def haven_get(slug, name, res):
    """a Poly Haven asset (all CC0): an HDRI as <name>/env.hdr; a model or texture set as glTF (<name>/scene.gltf)"""
    m = json.loads(get(f'{HAVEN}/info/{slug}')); files = json.loads(get(f'{HAVEN}/files/{slug}')); dst = LIB / name
    if m['type'] == 0:
        fetch_to(files['hdri'][res]['hdr']['url'], dst / 'env.hdr')
    else:
        g = files['gltf'][res]['gltf']; fetch_to(g['url'], dst / 'scene.gltf')
        for rel, f in g.get('include', {}).items():   # textures and the .bin, at the paths the .gltf names (kept inside the folder)
            p = (dst / rel).resolve()
            if not str(p).startswith(str(dst.resolve()) + os.sep): sys.exit(f'{slug}: unsafe include path {rel}')
            fetch_to(f['url'], p)
    credit = {'uid': f'polyhaven:{slug}', 'name': m['name'], 'author': ', '.join(m.get('authors', {})), 'url': f'https://polyhaven.com/a/{slug}',
              'license': 'CC0 Public Domain', 'kind': ['hdri', 'texture', 'model'][m['type']], 'res': res}
    (dst / 'model.json').write_text(json.dumps(credit, indent=2))
    print(f"{name}: {m['name']} by {credit['author']} (CC0, {credit['kind']} {res}) → {dst}")


def read_gltf(src):
    """a .gltf (data-URI or side-file buffers) or .glb → (json, [buffer bytes])"""
    raw = src.read_bytes()
    if raw[:4] == b'glTF':
        n = struct.unpack_from('<I', raw, 12)[0]; J = json.loads(raw[20:20 + n]); rest = raw[20 + n:]
        return J, [rest[8:8 + struct.unpack_from('<I', rest, 0)[0]]] if rest else []
    J = json.loads(raw); bufs = []
    for b in J.get('buffers', []):
        u = b.get('uri', '')
        if u.startswith('data:'): bufs.append(base64.b64decode(u.split(',', 1)[1]))
        else:
            p = (src.parent / urllib.parse.unquote(u)).resolve()
            if not str(p).startswith(str(src.parent.resolve()) + os.sep): sys.exit(f'{src}: unsafe buffer path {u}')
            bufs.append(p.read_bytes())
    return J, bufs


def pack_glb(J, bufs, anims_only=False):
    """one compact .glb: only the accessors and buffer views something still uses. anims_only keeps the node tree and the
    animations (an animation library retargeted onto other characters needs no mesh)"""
    if anims_only:
        for k in ('meshes', 'skins', 'materials', 'textures', 'images', 'samplers'): J.pop(k, None)
        for n in J.get('nodes', []): n.pop('mesh', None); n.pop('skin', None)
    keep = sorted({n['mesh'] for n in J.get('nodes', []) if 'mesh' in n})   # meshes no node shows any more (a dropped prop) go too
    if 'meshes' in J and len(keep) < len(J['meshes']):
        remap = {old: new for new, old in enumerate(keep)}; J['meshes'] = [J['meshes'][i] for i in keep]
        for n in J['nodes']:
            if 'mesh' in n: n['mesh'] = remap[n['mesh']]
    for im in J.get('images', []):   # external or data-URI images go into the binary chunk
        if 'uri' in im: raise SystemExit('images given by uri are not supported here; export the model with embedded textures')
    used = set()
    for m in J.get('meshes', []):
        for p in m['primitives']:
            used.update(p['attributes'].values()); used.update([p['indices']] if 'indices' in p else [])
            for t in p.get('targets', []): used.update(t.values())
    for s in J.get('skins', []): used.update([s['inverseBindMatrices']] if 'inverseBindMatrices' in s else [])
    for a in J.get('animations', []):
        for s in a['samplers']: used.update([s['input'], s['output']])
    acc_map = {old: new for new, old in enumerate(sorted(used))}
    views = sorted({J['accessors'][i]['bufferView'] for i in used if 'bufferView' in J['accessors'][i]} | {im['bufferView'] for im in J.get('images', [])})
    out, vmap, newviews = bytearray(), {}, []
    for v in views:
        bv = J['bufferViews'][v]; data = bufs[bv.get('buffer', 0)][bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        out += b'\0' * (-len(out) % 4); vmap[v] = len(newviews)
        newviews.append({**{k: bv[k] for k in ('byteStride', 'target') if k in bv}, 'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}); out += data
    out += b'\0' * (-len(out) % 4)
    accs = []
    for old in sorted(used):
        a = dict(J['accessors'][old])
        if 'sparse' in a: sys.exit('sparse accessors are not supported')
        if 'bufferView' in a: a['bufferView'] = vmap[a['bufferView']]
        accs.append(a)
    for m in J.get('meshes', []):
        for p in m['primitives']:
            p['attributes'] = {k: acc_map[v] for k, v in p['attributes'].items()}
            if 'indices' in p: p['indices'] = acc_map[p['indices']]
            if 'targets' in p: p['targets'] = [{k: acc_map[v] for k, v in t.items()} for t in p['targets']]
    for s in J.get('skins', []):
        if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = acc_map[s['inverseBindMatrices']]
    for a in J.get('animations', []):
        for s in a['samplers']: s['input'], s['output'] = acc_map[s['input']], acc_map[s['output']]
    for im in J.get('images', []): im['bufferView'] = vmap[im['bufferView']]
    J['accessors'], J['bufferViews'], J['buffers'] = accs, newviews, [{'byteLength': len(out)}]
    js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    return b''.join([b'glTF', struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)), struct.pack('<I', len(js)), b'JSON', js,
                     struct.pack('<I', len(out)), b'BIN\0', bytes(out)])


def import_local(src, name, title, author, url, licence, source, anims_only, drop=()):
    """a model downloaded by hand from its author's official page (Quaternius packs come from itch.io or Google Drive
    links on quaternius.com, which have no API): repacked as a compact <name>/scene.glb with its credit in model.json"""
    if licence not in ('CC0 Public Domain', 'CC Attribution'): sys.exit(f'licence {licence!r}: only CC0 and CC BY models go in the library')
    J, bufs = read_gltf(Path(src)); dst = LIB / name; dst.mkdir(parents=True, exist_ok=True)
    for n in J.get('nodes', []):   # parts we never show (the suit character's pistol): the node stays, its mesh goes
        if n.get('name') in drop: n.pop('mesh', None); n.pop('skin', None)
    glb = pack_glb(J, bufs, anims_only); (dst / 'scene.glb').write_bytes(glb)
    credit = {'uid': f'local:{Path(src).name}', 'name': title, 'author': author, 'url': url, 'license': licence, 'kind': 'animations' if anims_only else 'model',
              **({'source': source} if source else {}), 'animations': [a.get('name') for a in J.get('animations', [])]}
    (dst / 'model.json').write_text(json.dumps(credit, indent=2))
    print(f"{name}: {title} by {author} ({licence}), {len(glb) / 1e6:.1f} MB, {len(credit['animations'])} animations → {dst}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('search'); s.add_argument('query'); s.add_argument('--max-faces', type=int, default=300000)
    g = sub.add_parser('get'); g.add_argument('uid'); g.add_argument('name')
    hs = sub.add_parser('haven-search'); hs.add_argument('kind', choices=HAVEN_KINDS); hs.add_argument('category', nargs='?', default='')
    hg = sub.add_parser('haven'); hg.add_argument('slug'); hg.add_argument('name'); hg.add_argument('--res', default='2k')
    im = sub.add_parser('import'); im.add_argument('file'); im.add_argument('name'); im.add_argument('--title', required=True); im.add_argument('--author', required=True)
    im.add_argument('--url', required=True, help="the author's official page for the pack"); im.add_argument('--license', default='CC0 Public Domain')
    im.add_argument('--source', default='', help='the download it came from'); im.add_argument('--anims-only', action='store_true')
    im.add_argument('--drop', action='append', default=[], help='a node whose mesh to leave out (repeatable)')
    sub.add_parser('list')
    a = ap.parse_args()
    if a.cmd == 'search': search(a.query, a.max_faces)
    elif a.cmd == 'get': download(a.uid, a.name)
    elif a.cmd == 'haven-search': haven_search(a.kind, a.category)
    elif a.cmd == 'haven': haven_get(a.slug, a.name, a.res)
    elif a.cmd == 'import': import_local(a.file, a.name, a.title, a.author, a.url, a.license, a.source, a.anims_only, a.drop)
    else:
        for p in sorted(LIB.glob('*/model.json')):
            c = json.loads(p.read_text()); print(f"{p.parent.name:<16} {c['name'][:40]:<40} {c['license']:<28} by {c['author']}")


if __name__ == '__main__':
    main()
