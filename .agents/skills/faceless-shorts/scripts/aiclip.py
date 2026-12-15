"""AI illustrations from the local LTX-Video model (2026-11-24, owner approved): generic B-roll clips, moving plates for
our own 3D sets and 2D scenes, and generic stills, generated on this Mac, free. Stdlib only in this process; the model
runs in its own environment (~/.faceless-shorts/venv-ltxv) as a worker this script starts.

  scripts/py scripts/aiclip.py <project>            generate every missing asset, then print AI OK
  scripts/py scripts/aiclip.py <project> --list     what the script asks for: cached or missing, sizes (no model)
  scripts/py scripts/aiclip.py <project> --wait     wait (up to --max-wait minutes) for renders, voices and memory to free up
  scripts/py scripts/aiclip.py <project> --prune    also delete cached assets the script no longer uses

What a script asks for (SKILL.md, "AI illustrations"):
  "ai_assets": [{ "id": "port-night", "kind": "clip" | "plate" | "still", "prompt": "...", "seed": 7,
                  "frames": 97, "aspect": "16:9" | "9:16" | "3:2" | "2:3" | "4:3" | "1:1" }]
  a line's "scene" / "scene3d": { "type": "aiclip", "ai": "port-night" }, or inline { "type": "aiclip", "prompt": "...",
      "seed": 7 } (its id is "line<i>"); 3D scenes: "plates": { "window" | "screen" | "background": "<id>" };
  2D scenes: "backdrop": { "ai": "<id>" }, and the phone scene's screen: "ai": "<id>".
Rules (AGENTS.md, Core Principle 1): generic scenes only, never a named real person, company, product or place (engage.py
checks the prompts); a minority of scenes (engage.py: at most 20 % of a long video's scenes, 25 % of a Short's); the
engine labels every AI picture "AI ILLUSTRATION"; deliver.py credits the model; youtube.py ticks the synthetic box.

Output, per asset, in data/ai/<hash>/ (not in git; the hash covers prompt, seed and every setting, so a changed prompt
makes a new asset and an unchanged one is never generated twice): f00001.jpg ... at the video's fps (the engine picks
the exact frame for time t; a <video> element is not frame-exact in headless capture), raw.mp4 (the model's 24 fps
output, for review), and for stills still.jpg (the sharpest frame). data/ai/manifest.json maps each id to its asset and
records model, licence, prompt, seed and timings (kept in git as the provenance record).
Upscaling: the model renders at about 1024x576; frames are scaled to the frame size (clips), 1280 px (plates) or
1920 px (stills) with ffmpeg lanczos and a light unsharp mask. The model's own spatial upscaler needs a second
diffusion pass at 4x the pixels, which does not fit beside the model in 24 GB (docs/research/open-source-upgrades.md).
Machine: the model uses all 24 GB of unified memory, so this refuses to start while capture.mjs renders, voice.py
speaks or another aiclip job runs, or when less than MIN_FREE % of memory is free (--wait waits instead).
"""
import argparse, hashlib, json, os, platform, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
VENV_PY = HOME / 'venv-ltxv/bin/python'
REPO, CKPT = 'Lightricks/LTX-Video', 'ltxv-2b-0.9.8-distilled.safetensors'
MODEL = {'name': 'LTX-Video 2B 0.9.8 distilled (Lightricks)', 'repo': REPO, 'checkpoint': CKPT,
         'licence': 'LTX-Video Open Weights License 0.X (15 Apr 2025): free for any use, commercial included, by anyone with '
                    'under $10M annual revenue; Lightricks claims no rights in the output; machine-generated content must be '
                    'disclosed as such (Attachment A(e)); no impersonation, deepfakes or deception',
         'licence_url': 'https://huggingface.co/Lightricks/LTX-Video/blob/main/LTX-Video-Open-Weights-License-0.X.txt'}
CREDIT = 'AI illustrations: LTX-Video (Lightricks), generated locally'
VERSION = 1                                   # bump when generation or post-processing changes, so old caches are redone
KINDS = ('clip', 'plate', 'still')
GEN = {'16:9': (1024, 576), '9:16': (576, 1024), '3:2': (768, 512), '2:3': (512, 768), '4:3': (768, 576), '3:4': (576, 768), '1:1': (640, 640)}
FRAMES = {'clip': 97, 'plate': 97, 'still': 25}   # 8k + 1 frames (the model's rule); 97 at 24 fps = 4 s
STEPS, GUIDANCE = 8, 1.0                          # the distilled checkpoint's settings (tested 2026-11-24)
NEGATIVE = 'worst quality, inconsistent motion, blurry, jittery, distorted, text, letters, watermark, logo'
MIN_FREE = 40                                     # % of memory free before starting (macOS kern.memorystatus_level)
BUSY = re.compile(r'capture\.mjs\s+(?!preview)|voice\.py|aiclip\.py')   # jobs that need the memory (a preview server is idle)


# ---------- what the script asks for (also used by engage.py, deliver.py and youtube.py) ----------
def scene_specs(S):
    """(line index, spec) for every line that starts a scene (2D "scene" or Studio 3D "scene3d")"""
    return [(i, ln.get('scene') or ln.get('scene3d')) for i, ln in enumerate(S.get('lines', [])) if ln.get('scene') or ln.get('scene3d')]


def scene_ids(spec, i):
    """the AI asset ids a scene shows: an aiclip scene (inline ones are "line<i>"), any "ai" value, any "plates" value"""
    ids = []
    if spec.get('type') == 'aiclip': ids.append(spec.get('ai') or f'line{i}')

    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == 'ai' and isinstance(v, str): ids.append(v)
                elif k == 'plates' and isinstance(v, dict): ids.extend(x for x in v.values() if isinstance(x, str))
                else: walk(v)
        elif isinstance(o, list):
            for x in o: walk(x)
    walk({k: v for k, v in spec.items() if not (spec.get('type') == 'aiclip' and k == 'ai')})
    return list(dict.fromkeys(ids))


def ai_scenes(S):
    """(line index, spec, ids) for every scene that puts an AI picture on screen, a chapter's AI backdrop included"""
    chapters = S.get('chapters') or []
    chap = lambda i: next((c for c in reversed(chapters) if c.get('line', 0) <= i), None)
    out = []
    for i, sc in scene_specs(S):
        ids = scene_ids(sc, i)
        c = chap(i)
        own = sc.get('backdrop') if isinstance(sc.get('backdrop'), dict) else {}
        if sc.get('backdrop') is not False and not (own.get('file') or own.get('ai')) and c and isinstance(c.get('backdrop'), dict) and c['backdrop'].get('ai'):
            ids.append(c['backdrop']['ai'])
        if ids: out.append((i, sc, ids))
    return out


def assets(S):
    """every asset the script defines: "ai_assets" entries and inline aiclip scenes, with defaults filled in"""
    # the frame: 16:9 for "format": "wide", and for Studio 3D unless "format": "short"; otherwise a 9:16 Short
    frame_aspect = '16:9' if S.get('format') == 'wide' or (S.get('style') == 'studio-3d' and S.get('format') != 'short') else '9:16'
    raw = [dict(a) for a in S.get('ai_assets', [])]
    for i, sc in scene_specs(S):
        if sc.get('type') == 'aiclip' and not sc.get('ai'): raw.append({'id': f'line{i}', 'kind': 'clip', 'prompt': sc.get('prompt', ''), 'seed': sc.get('seed', 0), 'frames': sc.get('frames'), 'aspect': sc.get('aspect')})
    out = {}
    for a in raw:
        kind = a.get('kind', 'clip')
        if kind not in KINDS: raise SystemExit(f'ai asset {a.get("id")}: kind must be one of {", ".join(KINDS)}')
        aspect = a.get('aspect') or (frame_aspect if kind != 'plate' else '16:9')
        if aspect not in GEN: raise SystemExit(f'ai asset {a.get("id")}: aspect must be one of {", ".join(GEN)}')
        gw, gh = a.get('gen') or GEN[aspect]
        frames = int(a.get('frames') or FRAMES[kind]); frames = max(9, (frames - 1) // 8 * 8 + 1)
        fw, fh = (1920, 1080) if frame_aspect == '16:9' else (1080, 1920)
        if kind == 'clip' and aspect == frame_aspect: ow, oh = fw, fh
        else: long = 1280 if kind == 'plate' else 1920; k = long / max(gw, gh); ow, oh = round(gw * k / 2) * 2, round(gh * k / 2) * 2
        out[a['id']] = {'id': a['id'], 'kind': kind, 'prompt': str(a.get('prompt', '')).strip(), 'seed': int(a.get('seed', 0)), 'negative': a.get('negative', NEGATIVE),
                        'aspect': aspect, 'gen': [gw, gh], 'frames': frames, 'out': [ow, oh], 'fps': int(S.get('fps', 30))}
        out[a['id']]['hash'] = hashlib.sha1(json.dumps({k: out[a['id']][k] for k in ('kind', 'prompt', 'seed', 'negative', 'gen', 'frames', 'out', 'fps')}
                                                       | {'v': VERSION, 'ckpt': CKPT, 'steps': STEPS, 'guidance': GUIDANCE}, sort_keys=True).encode()).hexdigest()[:16]
    return out


def used(S):
    """does the video show any AI picture (clip, plate or still)?"""
    return bool(ai_scenes(S))


# brands and makers our topics name most (prompts must stay generic; the video's own named people, companies and places
# are added per video by named_in_prompts)
BRANDS = ['nvidia', 'geforce', 'apple', 'iphone', 'ipad', 'macbook', 'samsung', 'galaxy', 'google', 'pixel', 'android', 'microsoft', 'windows', 'xbox',
          'amazon', 'alexa', 'aws', 'tesla', 'meta', 'facebook', 'instagram', 'whatsapp', 'intel', 'amd', 'ryzen', 'radeon', 'tsmc', 'openai', 'chatgpt',
          'anthropic', 'claude', 'gemini', 'sony', 'playstation', 'nintendo', 'costco', 'walmart', 'netflix', 'youtube', 'tiktok', 'twitter',
          'spacex', 'sk hynix', 'hynix', 'micron', 'huawei', 'xiaomi', 'oneplus', 'qualcomm', 'snapdragon', 'asml', 'dell', 'lenovo', 'coca-cola',
          'pepsi', 'mcdonald', "mcdonald's", 'starbucks', 'uber', 'airbnb', 'visa', 'mastercard', 'paypal', 'disney', 'marvel', 'rockstar', 'gta',
          'toyota', 'bmw', 'boeing', 'airbus', 'exxon', 'bitcoin']   # common words that are also brands (target, shell, windows, galaxy) are left out


def named_in_prompts(S):
    """prompt problems: a real name (the video's own "who"/"commons"/photo names, a brand from BRANDS) or a word in capitals
    mid-sentence (prompts are written in lower case, so a capital reads as a proper name)"""
    names = set(BRANDS)
    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ('commons', 'name') and isinstance(v, str) and not v.lower().startswith('file:'): names.add(v.lower())
                else: walk(v)
        elif isinstance(o, list):
            for x in o: walk(x)
    walk(S.get('lines', [])); walk(S.get('chapters', [])); walk(S.get('photos', [])); walk((S.get('upload') or {}).get('products', []))
    bad = []
    for a in assets(S).values():
        p = a['prompt']; low = f' {p.lower()} '
        if not p: bad.append(f'{a["id"]}: no prompt'); continue
        hits = [n for n in names if re.search(r'(?<![a-z0-9])' + re.escape(n.strip()) + r'(?![a-z0-9])', low)]
        toks = re.findall(r"[\w'-]+|[.!?]", p)
        caps = [w for k, w in enumerate(toks) if w[:1].isupper() and k and toks[k - 1] not in '.!?']   # the first word of a sentence may be capitalised
        if hits: bad.append(f'{a["id"]}: names {", ".join(sorted(hits))}')
        if caps: bad.append(f'{a["id"]}: capitalised word(s) {", ".join(caps[:4])} (write prompts in lower case, generic)')
    return bad


def undefined(S):
    """asset ids scenes use that no "ai_assets" entry or inline aiclip scene defines"""
    have = set(assets(S)); return sorted({x for _, _, ids in ai_scenes(S) for x in ids} - have)


# ---------- the machine ----------
def busy():
    """other jobs that need the memory: renders, voices, another aiclip run (never this process or its parents)"""
    mine, pid = set(), os.getpid()
    rows = subprocess.run(['ps', '-axo', 'pid=,ppid=,command='], capture_output=True, text=True).stdout.splitlines()
    parent = {int(r.split()[0]): int(r.split()[1]) for r in rows if len(r.split()) > 2}
    while pid and pid not in mine: mine.add(pid); pid = parent.get(pid, 0)
    return [r.strip()[:120] for r in rows if len(r.split()) > 2 and int(r.split()[0]) not in mine and BUSY.search(r) and 'grep' not in r]


def free_memory():
    """% of memory free (macOS kern.memorystatus_level; elsewhere /proc/meminfo); None when unknown"""
    try:
        if platform.system() == 'Darwin': return int(subprocess.run(['sysctl', '-n', 'kern.memorystatus_level'], capture_output=True, text=True).stdout)
        m = dict(re.findall(r'(\w+):\s+(\d+)', Path('/proc/meminfo').read_text())); return int(100 * int(m['MemAvailable']) / int(m['MemTotal']))
    except (OSError, ValueError, KeyError): return None


def wait_for_machine(wait, max_min):
    t0 = time.time()
    while True:
        jobs, free = busy(), free_memory()
        why = ([f'running: {jobs[0]}' + (f' (+{len(jobs) - 1} more)' if len(jobs) > 1 else '')] if jobs else []) + ([f'only {free}% memory free (need {MIN_FREE}%)'] if free is not None and free < MIN_FREE else [])
        if not why: return
        if not wait or time.time() - t0 > max_min * 60: raise SystemExit('AI FAILED: the model needs the whole machine; ' + '; '.join(why) + ('' if wait else ' (--wait waits for it)'))
        print('waiting: ' + '; '.join(why), flush=True); time.sleep(30)


# ---------- generation ----------
def ffmpeg(*args):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, args)], capture_output=True, text=True)
    if p.returncode: raise SystemExit(f'AI FAILED: ffmpeg: {p.stderr.strip()[-400:]}')


def finish(a, raw_dir, best, d):
    """the model's 24 fps PNGs → frame JPGs at the video's fps and output size (lanczos + light unsharp), raw.mp4, still.jpg"""
    (ow, oh), tmp = a['out'], d.with_name(d.name + '.tmp')
    shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True)
    scale = f'scale={ow}:{oh}:force_original_aspect_ratio=increase:flags=lanczos,crop={ow}:{oh},unsharp=5:5:0.55:5:5:0'
    ffmpeg('-framerate', 24, '-i', raw_dir / 'f%04d.png', '-c:v', 'libx264', '-crf', 12, '-pix_fmt', 'yuv420p', tmp / 'raw.mp4')
    if a['kind'] == 'still':
        ffmpeg('-i', raw_dir / f'f{best + 1:04d}.png', '-vf', scale, '-q:v', 2, tmp / 'still.jpg'); shutil.copy(tmp / 'still.jpg', tmp / 'f00001.jpg'); n = 1
    else:
        ffmpeg('-framerate', 24, '-i', raw_dir / 'f%04d.png', '-vf', f'fps={a["fps"]},{scale}', '-q:v', 2, '-start_number', 1, tmp / 'f%05d.jpg')
        n = len(list(tmp.glob('f*.jpg')))
    shutil.rmtree(d, ignore_errors=True); tmp.rename(d)
    return n


def generate(todo, P):
    """run the model once for every missing asset (the worker loads it once), then post-process each"""
    if not VENV_PY.exists(): raise SystemExit(f'AI FAILED: no {VENV_PY}: set up the LTX-Video environment (docs/research/open-source-upgrades.md, "Local Mac test")')
    work = Path(tempfile.mkdtemp(prefix='aiclip-'))
    try:
        jobs = [{'id': a['id'], 'prompt': a['prompt'], 'negative': a['negative'], 'seed': a['seed'], 'w': a['gen'][0], 'h': a['gen'][1], 'frames': a['frames'],
                 'out': str(work / a['hash'])} for a in todo]
        (work / 'jobs.json').write_text(json.dumps(jobs))
        print(f'generating {len(jobs)} asset(s) with {MODEL["name"]} (about 1-2 min each; the model loads once)', flush=True)
        quiet = {'HF_HUB_DISABLE_PROGRESS_BARS': '1', 'TQDM_DISABLE': '1', 'TRANSFORMERS_VERBOSITY': 'error', 'DIFFUSERS_VERBOSITY': 'error', 'PYTHONWARNINGS': 'ignore'}   # build logs keep only our lines
        t0 = time.time(); p = subprocess.Popen([str(VENV_PY), '-u', __file__, '--worker', str(work / 'jobs.json')], stdout=subprocess.PIPE, text=True, env={**os.environ, **quiet})
        done = {}
        for line in p.stdout:
            line = line.strip()
            if line.startswith('{'): r = json.loads(line); done[r['id']] = r; print(f"  {r['id']}: {r['sec']} s, peak {r['peak_gb']} GB", flush=True)
            elif line: print('  ' + line, flush=True)
        if p.wait(): raise SystemExit(f'AI FAILED: the model worker stopped (exit {p.returncode}); generated: {", ".join(done) or "none"}')
        out = {}
        for a in todo:
            r = done[a['id']]; d = P / 'data/ai' / a['hash']
            n = finish(a, Path(r['out']), r['best'], d)
            out[a['id']] = {'frames_out': n, 'gen_sec': r['sec'], 'peak_gb': r['peak_gb'], 'load_sec': r.get('load_sec')}
        print(f'generated in {time.time() - t0:.0f} s', flush=True)
        return out
    finally: shutil.rmtree(work, ignore_errors=True)


def worker(jobs_file):   # runs inside ~/.faceless-shorts/venv-ltxv
    import gc, threading
    import numpy as np, psutil, torch
    from PIL import Image
    from diffusers import LTXPipeline, LTXVideoTransformer3DModel, AutoencoderKLLTXVideo
    from huggingface_hub import hf_hub_download
    from transformers import T5EncoderModel, T5TokenizerFast
    jobs, dev, peak = json.loads(Path(jobs_file).read_text()), 'mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu', [0.0]
    def mon():
        while True: vm = psutil.virtual_memory(); peak[0] = max(peak[0], (vm.total - vm.available) / 1e9); time.sleep(1)
    threading.Thread(target=mon, daemon=True).start()
    t0 = time.time()
    # the text encoder (T5-XXL, ~9 GB) first, alone: encode every prompt, then free it before the video model loads, so the
    # two never sit in memory together (the first test loaded both and swapped)
    tok = T5TokenizerFast.from_pretrained(REPO, subfolder='tokenizer'); enc = T5EncoderModel.from_pretrained(REPO, subfolder='text_encoder', torch_dtype=torch.bfloat16).to(dev)
    embs = {}
    for j in jobs:
        t = tok(j['prompt'], padding='max_length', max_length=128, truncation=True, add_special_tokens=True, return_tensors='pt')   # as LTXPipeline encodes
        with torch.no_grad(): e = enc(t.input_ids.to(dev))[0]
        embs[j['id']] = (e.to(torch.bfloat16).cpu(), t.attention_mask.bool().cpu())
    del enc; gc.collect(); torch.mps.empty_cache() if dev == 'mps' else None
    ckpt = hf_hub_download(REPO, CKPT)
    tr = LTXVideoTransformer3DModel.from_single_file(ckpt, torch_dtype=torch.bfloat16); vae = AutoencoderKLLTXVideo.from_single_file(ckpt, torch_dtype=torch.bfloat16)
    pipe = LTXPipeline.from_pretrained(REPO, transformer=tr, vae=vae, text_encoder=None, tokenizer=None, torch_dtype=torch.bfloat16).to(dev); pipe.vae.enable_tiling(); pipe.set_progress_bar_config(disable=True)
    load = round(time.time() - t0); print(f'model loaded in {load} s on {dev}', flush=True)
    for j in jobs:
        peak[0] = 0; t = time.time(); e, m = embs[j['id']]
        g = torch.Generator('cpu').manual_seed(j['seed'])
        vid = pipe(prompt_embeds=e.to(dev), prompt_attention_mask=m.to(dev), width=j['w'], height=j['h'], num_frames=j['frames'],
                   num_inference_steps=STEPS, guidance_scale=GUIDANCE, generator=g, output_type='np').frames[0]
        out = Path(j['out']); out.mkdir(parents=True, exist_ok=True); sharp = []
        for k, f in enumerate(vid):
            a8 = (np.clip(f, 0, 1) * 255).round().astype(np.uint8); Image.fromarray(a8).save(out / f'f{k + 1:04d}.png')
            gray = a8.astype(np.float32).mean(axis=2); lap = gray[1:-1, 1:-1] * 4 - gray[:-2, 1:-1] - gray[2:, 1:-1] - gray[1:-1, :-2] - gray[1:-1, 2:]
            sharp.append(float(lap.var()))
        mid = range(len(sharp) // 4, max(len(sharp) // 4 + 1, len(sharp) * 3 // 4))   # a still comes from the settled middle of the clip
        print(json.dumps({'id': j['id'], 'out': str(out), 'sec': round(time.time() - t), 'peak_gb': round(peak[0], 1), 'load_sec': load,
                          'best': max(mid, key=lambda k: sharp[k])}), flush=True)
        del vid; gc.collect(); torch.mps.empty_cache() if dev == 'mps' else None


def main():
    if len(sys.argv) == 3 and sys.argv[1] == '--worker': return worker(sys.argv[2])
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--list', action='store_true'); ap.add_argument('--wait', action='store_true')
    ap.add_argument('--max-wait', type=float, default=120, help='minutes --wait waits at most'); ap.add_argument('--prune', action='store_true')
    a = ap.parse_args(); P = Path(a.project).resolve(); S = json.loads((P / 'script.json').read_text())
    A = assets(S)
    if not A: print('AI OK (no AI assets)'); return
    if undefined(S): raise SystemExit(f'AI FAILED: scenes use undefined asset id(s): {", ".join(undefined(S))} (add them to script.json "ai_assets")')
    bad = named_in_prompts(S)
    if bad: raise SystemExit('AI FAILED: prompts must be generic (no real person, company, product or place):\n  ' + '\n  '.join(bad))
    mf = P / 'data/ai/manifest.json'; M = json.loads(mf.read_text()) if mf.exists() else {}
    have = lambda x: (P / 'data/ai' / x['hash'] / 'f00001.jpg').exists()
    todo = [x for x in A.values() if not have(x)]
    for x in A.values(): print(f"  {x['id']:<16} {x['kind']:<5} {x['aspect']:<4} gen {x['gen'][0]}x{x['gen'][1]}x{x['frames']} → {x['out'][0]}x{x['out'][1]} @ {x['fps']} fps  {'cached' if have(x) else 'MISSING'}")
    if a.list: return
    gen = {}
    if todo: wait_for_machine(a.wait, a.max_wait); gen = generate(todo, P)
    old = M.get('assets', {})
    assets_out = {}
    for x in A.values():
        d = P / 'data/ai' / x['hash']; prev = next((v for v in old.values() if v.get('hash') == x['hash']), {})
        assets_out[x['id']] = {k: x[k] for k in ('kind', 'prompt', 'seed', 'aspect', 'fps', 'hash')} | {
            'dir': f"data/ai/{x['hash']}", 'frames': len(list(d.glob('f*.jpg'))), 'w': x['out'][0], 'h': x['out'][1], 'gen': x['gen'] + [x['frames'], STEPS],
            'created': prev.get('created') or time.strftime('%Y-%m-%d'), **({k: v for k, v in prev.items() if k in ('gen_sec', 'peak_gb', 'load_sec')}), **gen.get(x['id'], {})}
        assets_out[x['id']].pop('frames_out', None)
    mf.parent.mkdir(parents=True, exist_ok=True)
    mf.write_text(json.dumps({'model': MODEL, 'credit': CREDIT, 'assets': assets_out}, indent=1) + '\n')
    keep = {x['hash'] for x in A.values()}
    orphans = [d for d in (P / 'data/ai').iterdir() if d.is_dir() and d.name not in keep]
    if orphans and a.prune:
        for d in orphans: shutil.rmtree(d)
        print(f'pruned {len(orphans)} unused cached asset(s)')
    elif orphans: print(f'{len(orphans)} cached asset(s) no longer used (--prune deletes them)')
    print('AI OK')


if __name__ == '__main__':
    main()
