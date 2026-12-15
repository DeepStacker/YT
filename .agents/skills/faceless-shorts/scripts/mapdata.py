"""A real satellite map and country outlines for a video, from public-domain sources, local and free (stdlib + numpy + macOS sips).

  scripts/py scripts/mapdata.py fetch                    download the sources once into ~/.faceless-shorts/maps/
  scripts/py scripts/mapdata.py build <project> --box 55 140 -8 62 --countries IND CHN PAK NPL BGD LKA MMR BTN
        writes <project>/data/map/sat.jpg (the satellite picture cropped to the box), data/map/countries.json (each country's
        outline in lon/lat, lightly simplified) and adds the map's credits to data/credits.json (deliver.py prints them)

Sources (2026-11-30, first used by the Hindi "countries in conversation" Short, after Villal Tales' rare-earths Short):
- Picture: NASA Blue Marble (Visible Earth), "Whole world - land and oceans" as combined on Wikimedia Commons, 24000x12000
  (66.7 px per degree), public domain. The NASA server (eoimages.gsfc.nasa.gov) did not answer from this Mac on 2026-11-30.
- Outlines: Natural Earth 1:10m admin-0 countries, India's point of view (ne_10m_admin_0_countries_ind, v5.1.1), public
  domain. Natural Earth's "point of view" files draw each country's borders as that government recognises them: in the
  IND file India's outline is the official Government of India outline at this scale (all of Jammu and Kashmir and Ladakh,
  Aksai Chin and Arunachal Pradesh inside India), which Indian viewers and Indian law expect on any map of India.
  Never draw India from the default (de facto) file on this channel.
Projection: equirectangular around a standard parallel (the shots scale x by cos(parallel)), so the picture and the
outlines line up exactly: both are linear in lon/lat. Pick the parallel near the middle of the box (about 30 for South
and East Asia).
"""
import argparse, json, os, shutil, struct, subprocess, sys, urllib.request, zipfile
from pathlib import Path
import numpy as np

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts')) / 'maps'
SAT = {'file': 'bluemarble-24000.jpg', 'w': 24000, 'h': 12000,
       'url': 'https://upload.wikimedia.org/wikipedia/commons/8/8f/Whole_world_-_land_and_oceans_12000.jpg',
       'credit': 'Satellite map: NASA Blue Marble (Visible Earth), public domain, via Wikimedia Commons.'}
NE = {'dir': 'ne_10m_admin_0_countries_ind', 'url': 'https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_0_countries_ind.zip',
      'credit': "Borders: Natural Earth (public domain), India's official boundary (the IND point-of-view dataset)."}
UA = {'User-Agent': 'PeelTheStack-mapdata/1.0 (local video tool)'}


def fetch():
    HOME.mkdir(parents=True, exist_ok=True)
    sat = HOME / SAT['file']
    if not sat.exists():
        print('downloading the Blue Marble picture (20 MB, once)...', flush=True)
        tmp = sat.with_suffix('.part'); tmp.write_bytes(urllib.request.urlopen(urllib.request.Request(SAT['url'], headers=UA), timeout=300).read()); tmp.rename(sat)
    shp = HOME / NE['dir'] / f"{NE['dir']}.shp"
    if not shp.exists():
        print('downloading Natural Earth (India point of view, 5 MB, once)...', flush=True)
        z = HOME / f"{NE['dir']}.zip"; z.write_bytes(urllib.request.urlopen(urllib.request.Request(NE['url'], headers=UA), timeout=300).read())
        with zipfile.ZipFile(z) as f:   # only the plain data files, by name, into their own folder
            for n in f.namelist():
                if Path(n).name == n and n.startswith(NE['dir']) and n.split('.')[-1] in ('shp', 'shx', 'dbf', 'prj', 'txt'):
                    (HOME / NE['dir']).mkdir(exist_ok=True); (HOME / NE['dir'] / n).write_bytes(f.read(n))
        z.unlink()
    (HOME / 'source.json').write_text(json.dumps({'picture': SAT, 'borders': NE}, indent=1))
    print(f'maps ready in {HOME}')


def read_dbf(path):
    """a dBase III table -> list of dicts (strings, stripped)"""
    b = path.read_bytes(); n, hlen, rlen = struct.unpack('<IHH', b[4:12])
    fields, o = [], 32
    while b[o] != 0x0D:
        fields.append((b[o:o + 11].split(b'\0')[0].decode(), b[o + 16])); o += 32
    rows = []
    for r in range(n):
        p = hlen + r * rlen + 1; row = {}
        for name, ln in fields: row[name] = b[p:p + ln].decode('utf-8', 'replace').strip('\x00 '); p += ln
        rows.append(row)
    return rows


def read_shp(path):
    """polygon records (shape type 5) -> list of [ring, ...] with rings as (n, 2) float arrays of lon, lat"""
    b = path.read_bytes(); o, out = 100, []
    while o < len(b):
        _, clen = struct.unpack('>II', b[o:o + 8]); c = b[o + 8:o + 8 + clen * 2]; o += 8 + clen * 2
        if struct.unpack('<i', c[:4])[0] != 5: out.append([]); continue
        nparts, npts = struct.unpack('<ii', c[36:44])
        parts = list(struct.unpack(f'<{nparts}i', c[44:44 + 4 * nparts])) + [npts]
        pts = np.frombuffer(c[44 + 4 * nparts:44 + 4 * nparts + 16 * npts], dtype='<f8').reshape(-1, 2)
        out.append([pts[parts[k]:parts[k + 1]] for k in range(nparts)])
    return out


def simplify(ring, tol):
    """drop points closer than tol degrees to the last kept one (the outline stays within tol of the source)"""
    keep = [ring[0]]
    for p in ring[1:-1]:
        if abs(p[0] - keep[-1][0]) + abs(p[1] - keep[-1][1]) >= tol: keep.append(p)
    keep.append(ring[-1]); return np.array(keep)


def area(r): return 0.5 * abs(np.dot(r[:-1, 0], r[1:, 1]) - np.dot(r[1:, 0], r[:-1, 1]))


def build(P, box, codes, tol, min_area):
    shp = HOME / NE['dir'] / f"{NE['dir']}.shp"
    if not (HOME / SAT['file']).exists() or not shp.exists(): sys.exit('map sources missing: run  scripts/py scripts/mapdata.py fetch')
    lon0, lon1, lat0, lat1 = box
    out = P / 'data' / 'map'; out.mkdir(parents=True, exist_ok=True)
    # the picture: a crop of the equirectangular world (x = (lon + 180) * w / 360, y = (90 - lat) * h / 180)
    k = SAT['w'] / 360; x0, x1, y0, y1 = round((lon0 + 180) * k), round((lon1 + 180) * k), round((90 - lat1) * k), round((90 - lat0) * k)
    # ffmpeg refuses a 24000x12000 picture ("Picture size is invalid": over its pixel limit); macOS sips crops it in a second
    if shutil.which('sips'):
        subprocess.run(['sips', '-c', str(y1 - y0), str(x1 - x0), '--cropOffset', str(y0), str(x0), str(HOME / SAT['file']), '--out', str(out / 'sat.jpg')], check=True, capture_output=True)
    else: sys.exit('cropping the 24000 px picture needs macOS sips (ffmpeg refuses pictures this large)')
    rows, shapes = read_dbf(shp.with_suffix('.dbf')), read_shp(shp)
    key = next(f for f in ('ADM0_A3', 'ADM0_A3_IN', 'SOV_A3') if f in rows[0])
    found = {}
    for row, rings in zip(rows, shapes):
        code = row[key]
        if code not in codes: continue
        keep = [simplify(r, tol) for r in rings if area(r) >= min_area and r[:, 0].max() >= lon0 and r[:, 0].min() <= lon1 and r[:, 1].max() >= lat0 and r[:, 1].min() <= lat1]
        found[code] = {'name': row.get('NAME', code), 'name_hi': row.get('NAME_HI', ''), 'rings': [np.round(r, 3).tolist() for r in keep if len(r) >= 4]}
    missing = [c for c in codes if c not in found]
    if missing: sys.exit(f'not in {NE["dir"]}: {", ".join(missing)} (codes are ISO-style ADM0_A3, e.g. IND CHN PAK)')
    (out / 'countries.json').write_text(json.dumps({'box': box, 'size': [x1 - x0, y1 - y0], 'pov': 'IND', 'countries': found}, ensure_ascii=False))
    cj = P / 'data' / 'credits.json'; cr = json.loads(cj.read_text()) if cj.exists() else []
    cj.write_text(json.dumps(list(dict.fromkeys(cr + [SAT['credit'], NE['credit']])), indent=1, ensure_ascii=False))
    pts = sum(len(r) for c in found.values() for r in c['rings'])
    print(f'data/map/sat.jpg {x1 - x0}x{y1 - y0} + data/map/countries.json ({len(found)} countries, {pts} points) + data/credits.json')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['fetch', 'build']); ap.add_argument('project', nargs='?')
    ap.add_argument('--box', nargs=4, type=float, metavar=('LON0', 'LON1', 'LAT0', 'LAT1'))
    ap.add_argument('--countries', nargs='+', default=['IND', 'CHN'])
    ap.add_argument('--tol', type=float, default=0.04, help='simplification, degrees')
    ap.add_argument('--min-area', type=float, default=0.15, help='drop islands smaller than this (square degrees)')
    a = ap.parse_args()
    if a.cmd == 'fetch': return fetch()
    if not a.project or not a.box: ap.error('build needs a project and --box')
    build(Path(a.project), a.box, a.countries, a.tol, a.min_area)


if __name__ == '__main__':
    main()
