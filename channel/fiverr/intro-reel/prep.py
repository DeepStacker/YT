"""Source pictures for the reel: clean plates from our own Studio 3D videos, cut into the clips src/main.js plays.

  python3 prep.py plates [--work DIR]   re-render every plate in clips.json from its project, with no captions, labels,
                                        watermark or progress bar (needs the project's data/ and Chrome; ~3 min)
  python3 prep.py clips  [--work DIR]   cut the plates into data/clips/<id>/0001.jpg... (30 fps) + data/clips/index.json,
                                        and write data/env.json (the narration's loudness, drawn as the voice waveform)

How a plate is drawn clean without touching the source project or the engine: a mirror folder in DIR links the
project's script.json, data/ and src/ files, and adds two overrides that capture.mjs serves ahead of the engine's:
  index.html   the engine's page plus a small script that makes OP.frame draw through OP.thumbFrame(t, {}), which is
               the engine's own draw(t, false): no captions, watermark, progress bar or link badge
  src/main.js  the engine's main.js with the per-shot 2D overlay switched off (labels such as "INSIDE A DEEP-SEA CABLE"
               and photo cards, which belong to the source video's story, not to this reel)
The plates are build output (DIR, default under the system temp folder) and data/clips is ignored by git.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
SKILL = REPO / '.agents/skills/faceless-shorts'
CLEAN = '''<script>/* clean plates for the Fiverr reel (prep.py): main.js keeps its own reference to OP, so the page-facing
   window.OP is a proxy whose "frame" draws through thumbFrame(t, {}) = draw(t, false) */
(() => { let op; const clean = async (t, q = 0.92) => { await op.thumbFrame(t, {}); return document.getElementById("cv").toDataURL("image/jpeg", q); };
  Object.defineProperty(window, "OP", { configurable: true, get: () => op && new Proxy(op, { get: (o, k) => (k === "frame" ? clean : o[k]) }), set: (v) => { op = v; } }); })();</script>
'''


def mirror(project, work):
    """a folder that serves `project` through its own engine, drawn clean (see the module docstring)"""
    src = REPO / project; m = work / ('mirror-' + src.name); style = json.loads((src / 'script.json').read_text())['style']
    eng = SKILL / 'styles' / style / 'example'
    if m.exists(): shutil.rmtree(m)
    (m / 'src/core').mkdir(parents=True)
    for rel in ['script.json', 'data', 'src/shots.js', *[str(p.relative_to(src)) for p in (src / 'src/core').glob('*')]]:
        if (src / rel).exists(): os.symlink(src / rel, m / rel)
    page = (eng / 'index.html').read_text(); assert '<script type="importmap">' in page, 'engine index.html changed: update prep.py'
    (m / 'index.html').write_text(page.replace('<script type="importmap">', CLEAN + '<script type="importmap">'))
    main = (eng / 'src/main.js').read_text(); assert main.count('if (sh.overlay) {') == 1, 'engine main.js changed: update prep.py'
    (m / 'src/main.js').write_text(main.replace('if (sh.overlay) {', 'if (false && sh.overlay) {'))
    return m


def plates(cfg, work):
    (work / 'plates').mkdir(parents=True, exist_ok=True)
    for name, p in cfg['plates'].items():
        m = mirror(p['project'], work); out = work / 'plates' / f'{name}.mp4'
        env = {**os.environ, 'MASTER': '1', 'QS': p.get('qs', '')}
        r = subprocess.run(['node', str(SKILL / 'tools/capture.mjs'), 'video', str(out), str(p['from']), str(p['to'])], cwd=m, env=env, capture_output=True, text=True)
        if r.returncode: sys.exit(f'plate {name} failed:\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}')
        print(r.stdout.strip().split('\r')[-1])


def clips(cfg, work):
    out = HERE / 'data/clips'; index = {}
    if out.exists(): shutil.rmtree(out)
    for cid, c in cfg['clips'].items():
        plate = work / 'plates' / f"{c['plate']}.mp4"
        if not plate.exists(): sys.exit(f'missing {plate}: run prep.py plates first')
        d = out / cid; d.mkdir(parents=True)
        scale = 'scale=608:1080:flags=lanczos' if c['shape'] == 'v' else 'scale=1920:1080:flags=lanczos'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(c['at']), '-i', str(plate), '-t', str(c['dur']), '-vf', f'fps=30,{scale}',
                        '-q:v', '2', str(d / '%04d.jpg')], check=True)
        index[cid] = {'frames': len(list(d.glob('*.jpg'))), 'shape': c['shape']}
    (out / 'index.json').write_text(json.dumps(index, indent=1) + '\n')
    # the narration's loudness, 60 values a second, 0..1: the voice step draws the real waveform of this voiceover
    sr, a = wavfile.read(HERE / 'data/narration.wav'); a = a.astype(np.float64); a = a.mean(1) if a.ndim > 1 else a
    hop = sr // 60; n = len(a) // hop; rms = np.sqrt((a[:n * hop].reshape(n, hop) ** 2).mean(1)); rms /= rms.max() + 1e-9
    (HERE / 'data/env.json').write_text(json.dumps({'rate': 60, 'v': [round(float(v), 3) for v in rms]}) + '\n')
    print(f'data/clips: {len(index)} clips, {sum(v["frames"] for v in index.values())} frames · data/env.json: {n} values')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('step', choices=['plates', 'clips'])
    ap.add_argument('--work', type=Path, default=Path(tempfile.gettempdir()) / 'fiverr-reel')
    a = ap.parse_args(); cfg = json.loads((HERE / 'clips.json').read_text())
    (plates if a.step == 'plates' else clips)(cfg, a.work.resolve())
