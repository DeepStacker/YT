"""Realistic people for Studio 3D (core/people.js): Microsoft Rocketbox avatars and their motion-capture clips (MIT).

  scripts/py scripts/rocketbox.py fetch [--keep]     download the chosen avatars and clips from GitHub, convert them with
                                                     Blender and install them in the model library
  scripts/py scripts/rocketbox.py host [--keep]      the channel presenter (shared/src/core/presenter3d.js): one avatar
                                                     with its facial blendshapes (char-host) and his talking and gesture
                                                     clips (anim-host)
  scripts/py scripts/rocketbox.py list               what is installed

Source: https://github.com/microsoft/Microsoft-Rocketbox (MIT licence since December 2020, "Copyright (c) 2020
Microsoft"; LICENSE.md is copied into every library folder and model.json carries the credit deliver.py prints).
Avatars: photographed skin and clothes, 7.4 k polygons, an 80-bone 3ds Max Biped rig (Bip01 ...) with eyelid and jaw
bones. Clips: Rocketbox's own motion capture on the same rig (idle, walk, sit, talk, phone, clap, cheer...), one set
for men (m_) and one for women (f_).
Needs Blender (any 4.x/5.x: brew install --cask blender, or blender.org; set BLENDER=/path if it is not on PATH). Each
avatar becomes char-rb-<name>/scene.glb (WebP textures at 1024 px, specular maps at 512 px; about 1 MB); the clips
become anim-rb/scene.glb (only rotations, the root's translation and keys that change: the downloaded 3ds Max clips
are about 200 MB). Downloads go to a temporary folder that is deleted afterwards (--keep keeps it in
~/.faceless-shorts/cache/rocketbox to rerun quickly).
The presenter (2026-11-24, owner: the cartoon host "looks like a child and cartoon, with very few movements"): Male_Adult_07,
a man in his late thirties in a grey jacket over an open-collar shirt, not in the crowd pool above (the host never appears as
an extra). His "_facial" export carries the HeadBox blendshapes Microsoft added to every Rocketbox head (same repository,
MIT): visemes (AA_VI_*), ARKit shapes (AK_*: blinks, brows, smile, jaw) and FACS units; only the ones the presenter drives are
kept (HOST_KEYS), so the file stays small. His head texture keeps 2048 px: the face is seen close.
"""
import argparse, json, os, shutil, struct, subprocess, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from models3d import LIB, HOME, read_gltf, pack_glb   # noqa: E402

REPO = 'microsoft/Microsoft-Rocketbox'
URL = f'https://github.com/{REPO}'
LICENCE = 'MIT License (Copyright (c) 2020 Microsoft)'
# ~a dozen adults for US/UK explainers: business, office, casual, workers; ages, skin tones and builds vary. No children.
AVATARS = {
    'business-male-01': 'Professions/Business_Male_01', 'business-male-04': 'Professions/Business_Male_04',
    'business-male-05': 'Professions/Business_Male_05', 'business-male-06': 'Professions/Business_Male_06',
    'business-female-01': 'Professions/Business_Female_01', 'business-female-02': 'Professions/Business_Female_02',
    'business-female-03': 'Professions/Business_Female_03', 'female-adult-05': 'Adults/Female_Adult_05',
    'female-adult-15': 'Adults/Female_Adult_15', 'male-adult-04': 'Adults/Male_Adult_04', 'male-adult-09': 'Adults/Male_Adult_09',
    'male-adult-12': 'Adults/Male_Adult_12', 'male-adult-17': 'Adults/Male_Adult_17',
    'construction-male-02': 'Professions/Construction_Male_02', 'construction-female-01': 'Professions/Construction_Female_01',
    # South Asian-looking faces for the Hindi channels (2026-12-07, "Hindi first"): with male-adult-17 and business-male-05
    'wood-male-01': 'Professions/Wood_Male_01', 'female-adult-11': 'Adults/Female_Adult_11',
}
# the clips people.js ACTS use (rb: ...), each for men (m_) and women (f_) when Rocketbox has both
CLIPS = ['idle_neutral_01', 'idle_breathe_01', 'walk_neutral_01', 'walk_fast_01', 'run_neutral_01', 'run_slow_01', 'wave_01',
         'documents_take', 'sit_chair_idle_neutral_01', 'sit_chair_gestic_thoughtful', 'sit_table_idle_neutral_01',
         'gestic_talk_neutral_01', 'cell_phone_talk_01', 'dancing_neutral', 'gestic_listen_accept_01', 'gestic_listen_deny_01',
         'claphands_01', 'cheer_01']

# the presenter: one fixed avatar, his facial blendshapes, and the men's talking, shrugging and thinking clips presenter3d.js
# plays (the presentation clips were tried and dropped: the actor leans far over to a board that is not there)
HOST = 'Adults/Male_Adult_07'
HOST_CLIPS = ['idle_breathe_01', 'idle_neutral_01', 'gestic_talk_neutral_01', 'gestic_talk_neutral_02', 'gestic_talk_neutral_03',
              'gestic_talk_neutral_04', 'gestic_talk_relaxed_01', 'gestic_talk_relaxed_02', 'gestic_talk_self_assured_01',
              'gestic_talk_excited_01', 'gestic_shrug_01', 'gestic_thoughtful_01']
HOST_KEYS = ['AA_VI_00_Sil', 'AA_VI_01_PP', 'AA_VI_02_FF', 'AA_VI_03_TH', 'AA_VI_04_DD', 'AA_VI_05_KK', 'AA_VI_06_CH', 'AA_VI_07_SS',
             'AA_VI_08_nn', 'AA_VI_09_RR', 'AA_VI_10_aa', 'AA_VI_11_E', 'AA_VI_12_I', 'AA_VI_13_O', 'AA_VI_14_U',
             'AK_01_BrowDownLeft', 'AK_02_BrowDownRight', 'AK_03_BrowInnerUp', 'AK_04_BrowOuterUpLeft', 'AK_05_BrowOuterUpRight',
             'AK_07_CheekSquintLeft', 'AK_08_CheekSquintRight', 'AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight', 'AK_11_EyeLookDownLeft',
             'AK_12_EyeLookDownRight', 'AK_13_EyeLookInLeft', 'AK_14_EyeLookInRight', 'AK_15_EyeLookOutLeft', 'AK_16_EyeLookOutRight',
             'AK_17_EyeLookUpLeft', 'AK_18_EyeLookUpRight', 'AK_19_EyeSquintLeft', 'AK_20_EyeSquintRight', 'AK_21_EyeWideLeft',
             'AK_22_EyeWideRight', 'AK_25_JawOpen', 'AK_27_MouthClose', 'AK_30_MouthFrownLeft', 'AK_31_MouthFrownRight',
             'AK_32_MouthFunnel', 'AK_36_MouthPressLeft', 'AK_37_MouthPressRight', 'AK_38_MouthPucker', 'AK_44_MouthSmileLeft',
             'AK_45_MouthSmileRight', 'AK_46_MouthStretchLeft', 'AK_47_MouthStretchRight', 'AU_45_Blink']

# Blender side: one process converts every job (an avatar to a GLB with WebP textures, or one clip to its own GLB:
# a clip's values are relative to the rest pose of the armature it was imported with, so clips are exported one by
# one and merged here by bone name, never played on another clip's armature)
BPY = r'''
import bpy, json, os, sys
jobs = json.load(open(sys.argv[sys.argv.index('--') + 1]))
for j in jobs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if j['kind'] in ('avatar', 'host'):
        bpy.ops.import_scene.fbx(filepath=j['fbx'], use_anim=False)
        keep = set(j.get('keys', []))
        for o in bpy.data.objects:   # the presenter: only the blendshapes he uses (176 would make the file 15 MB)
            if o.type == 'MESH' and o.data.shape_keys:
                for k in list(o.data.shape_keys.key_blocks)[1:]:
                    if k.name not in keep: o.shape_key_remove(k)
        for o in list(bpy.data.objects):
            if o.type == 'EMPTY': bpy.data.objects.remove(o)   # Bip01 Footsteps
        for a in list(bpy.data.actions): bpy.data.actions.remove(a)
        for img in list(bpy.data.images):
            base = os.path.basename(img.filepath.replace('\\', '/')); img.filepath = os.path.join(j['tex'], base); img.reload()
            s = 512 if 'specular' in base else 2048 if j['kind'] == 'host' and 'head' in base else 1024
            if img.size[0] > s: img.scale(s, s)
        bpy.ops.export_scene.gltf(filepath=j['out'], export_format='GLB', export_animations=False, export_image_format='WEBP',
                                  export_image_quality=90, export_skins=True, export_morph=j['kind'] == 'host', export_morph_normal=True)
    else:
        bpy.ops.import_scene.fbx(filepath=j['fbx'])
        arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); act = arm.animation_data.action; act.name = j['name']
        for o in list(bpy.data.objects):
            if o is not arm: bpy.data.objects.remove(o)
        tr = arm.animation_data.nla_tracks.new(); tr.name = j['name']; tr.strips.new(j['name'], int(act.frame_range[0]), act); arm.animation_data.action = None
        bpy.ops.export_scene.gltf(filepath=j['out'], export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS',
                                  export_optimize_animation_size=False, export_anim_slide_to_zero=True, export_skins=True, export_morph=False)
    print('DONE', j['out'], flush=True)
'''


def blender():
    for b in [os.environ.get('BLENDER'), shutil.which('blender'), '/Applications/Blender.app/Contents/MacOS/Blender',
              'C:/Program Files/Blender Foundation/Blender/blender.exe']:
        if b and Path(b).exists(): return b
    sys.exit('Blender not found: install it (brew install --cask blender, or blender.org) or set BLENDER=/path/to/blender')


def get(url, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() and dst.stat().st_size: return
    req, part = urllib.request.Request(url.replace(' ', '%20'), headers={'User-Agent': 'faceless-shorts'}), dst.with_name(dst.name + '.part')
    with urllib.request.urlopen(req, timeout=300) as r, open(part, 'wb') as f: shutil.copyfileobj(r, f)
    part.replace(dst)   # only a whole file counts as downloaded


def tree():
    """the repository's commit and file list (one API call; files are then fetched from that exact commit)"""
    req = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'faceless-shorts'}), timeout=60))
    sha = req(f'https://api.github.com/repos/{REPO}/commits/master')['sha']
    return sha, [x['path'] for x in req(f'https://api.github.com/repos/{REPO}/git/trees/{sha}?recursive=1')['tree'] if x['type'] == 'blob']


def clip_paths(files, clips=CLIPS, sexes='mf'):
    by = {Path(p).name: p for p in files if p.startswith('Assets/Animations/')}
    return {f'{g}_{c}': by[f'{g}_{c}.max.fbx'] for g in sexes for c in clips if f'{g}_{c}.max.fbx' in by}


def merge_clips(glbs, out, move=('Bip01',)):
    """one animation library from per-clip GLBs: every clip retargets onto the first file's nodes by name. Kept: bone
    rotations and the root's (Bip01) translation; dropped: scales, the other translations (fixed bone lengths, which
    differ per avatar), end bones (...Nub). A channel that never changes keeps one key (its value still matters).
    move: the nodes whose translation is kept (another rig's root and pelvis: scripts/motions.py)."""
    base, out_bin, anims = None, bytearray(), []
    views, accs = [], []

    def add(data, count, typ, mn=None, mx=None):
        while len(out_bin) % 4: out_bin.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out_bin), 'byteLength': len(data)}); out_bin.extend(data)
        a = {'bufferView': len(views) - 1, 'componentType': 5126, 'count': count, 'type': typ}
        if mn is not None: a['min'], a['max'] = [mn], [mx]
        accs.append(a); return len(accs) - 1

    for f in glbs:
        J, bufs = read_gltf(f)
        if base is None: base = J
        names = {n['name']: i for i, n in enumerate(base['nodes'])}
        N = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}

        def floats(ai):
            a = J['accessors'][ai]; v = J['bufferViews'][a['bufferView']]; n = a['count'] * N[a['type']]
            off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
            return list(struct.unpack_from(f'<{n}f', bufs[v['buffer']], off)), N[a['type']]
        for an in J.get('animations', []):
            chans, samplers, times_cache = [], [], {}
            for ch in an['channels']:
                node = J['nodes'][ch['target']['node']]['name'] if 'node' in ch['target'] else None
                path = ch['target']['path']
                if node is None or node not in names or node.endswith('Nub') or 'Footsteps' in node or path == 'scale': continue
                if path == 'translation' and node not in move: continue
                s = an['samplers'][ch['sampler']]; t, _ = floats(s['input']); v, k = floats(s['output'])
                keys = [v[i * k:(i + 1) * k] for i in range(len(t))]
                if all(max(abs(a - b) for a, b in zip(q, keys[0])) < 1e-5 for q in keys): t, keys = [t[0]], [keys[0]]
                tb = struct.pack(f'<{len(t)}f', *t); ti = times_cache.get(tb)   # channels share a time list only when it is the same list
                if ti is None or len(t) == 1:
                    ti = add(tb, len(t), 'SCALAR', min(t), max(t)); times_cache[tb] = ti
                flat = [x for q in keys for x in q]
                oi = add(struct.pack(f'<{len(flat)}f', *flat), len(t), 'VEC4' if path == 'rotation' else 'VEC3')
                samplers.append({'input': ti, 'output': oi, 'interpolation': s.get('interpolation', 'LINEAR')})
                chans.append({'sampler': len(samplers) - 1, 'target': {'node': names[node], 'path': path}})
            anims.append({'name': an['name'], 'channels': chans, 'samplers': samplers})
    nodes = [{k: v for k, v in n.items() if k not in ('mesh', 'skin')} for n in base['nodes']]
    J = {'asset': {'version': '2.0', 'generator': 'faceless-shorts rocketbox.py'}, 'scene': 0, 'scenes': base['scenes'], 'nodes': nodes,
         'animations': anims, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out_bin)}]}
    glb = pack_glb(J, [bytes(out_bin)], anims_only=True)
    out.write_bytes(glb); return len(glb), [a['name'] for a in anims]


def install(name, glb, title, src, sha, licence_text, animations=()):
    dst = LIB / name; dst.mkdir(parents=True, exist_ok=True); shutil.copyfile(glb, dst / 'scene.glb')
    (dst / 'LICENSE.md').write_text(licence_text)
    credit = {'uid': f'rocketbox:{src}', 'name': title, 'author': 'Microsoft (Rocketbox)', 'url': URL, 'license': LICENCE, 'kind': 'animations' if animations else 'model',
              'source': f'{URL}/tree/{sha}/{src}', 'animations': list(animations)}
    (dst / 'model.json').write_text(json.dumps(credit, indent=2))
    return (dst / 'scene.glb').stat().st_size


def convert(bl, work, jobs):
    """run the Blender jobs; stop if any output is missing"""
    (work / 'out').mkdir(exist_ok=True); (work / 'jobs.json').write_text(json.dumps(jobs)); (work / 'convert.py').write_text(BPY)
    r = subprocess.run([bl, '-b', '--factory-startup', '--python', str(work / 'convert.py'), '--', str(work / 'jobs.json')], capture_output=True, text=True)
    missing = [j['out'] for j in jobs if not Path(j['out']).exists()]
    if r.returncode or missing: sys.exit(f'Blender failed ({len(missing)} files missing):\n' + r.stdout[-1500:] + r.stderr[-1500:])


def start(keep):
    """Blender, the repository's commit and files, the work folder and the checked licence text"""
    bl = blender(); sha, files = tree(); raw = f'https://raw.githubusercontent.com/{REPO}/{sha}/'
    work = (HOME / 'cache/rocketbox') if keep else Path(tempfile.mkdtemp(prefix='rocketbox-'))
    get(raw + 'LICENSE.md', work / 'LICENSE.md'); lic = (work / 'LICENSE.md').read_text()
    if 'MIT License' not in lic: sys.exit('the Rocketbox licence is no longer MIT: stop and check it')
    return bl, sha, files, raw, work, lic


def fetch_host(keep):
    """the channel presenter: char-host (Male_Adult_07 with his facial blendshapes) and anim-host (his clips)"""
    bl, sha, files, raw, work, lic = start(keep)
    try:
        name = Path(HOST).name; fbx = f'Assets/Avatars/{HOST}/Export/{name}_facial.fbx'
        if fbx not in files: sys.exit(f'{fbx} is not in the Rocketbox repository any more')
        want = [fbx] + [p for p in files if p.startswith(f'Assets/Avatars/{HOST}/Textures/') and p.endswith('.tga')]
        jobs = [{'kind': 'host', 'fbx': str(work / fbx), 'tex': str(work / f'Assets/Avatars/{HOST}/Textures'), 'out': str(work / 'out/char-host.glb'), 'keys': HOST_KEYS}]
        clips = clip_paths(files, HOST_CLIPS, 'm')
        if len(clips) < len(HOST_CLIPS): sys.exit(f'clips missing from the repository: {sorted(set(HOST_CLIPS) - {c[2:] for c in clips})}')
        for n, p in clips.items():
            want.append(p); jobs.append({'kind': 'clip', 'fbx': str(work / p), 'out': str(work / f'out/clip-{n}.glb'), 'name': n})
        print(f'downloading {len(want)} files (about 160 MB)', flush=True)
        with ThreadPoolExecutor(8) as ex: list(ex.map(lambda p: get(raw + p, work / p), want))
        convert(bl, work, jobs)
        size = install('char-host', work / 'out/char-host.glb', f'Rocketbox avatar {name} with HeadBox facial blendshapes (the channel presenter)', f'Assets/Avatars/{HOST}', sha, lic)
        print(f'char-host: {size / 1e6:.2f} MB')
        size, names = merge_clips([Path(j['out']) for j in jobs if j['kind'] == 'clip'], work / 'out/anim-host.glb')
        install('anim-host', work / 'out/anim-host.glb', 'Rocketbox motion-capture talking and gesture clips (the presenter)', 'Assets/Animations', sha, lic, names)
        print(f'anim-host: {size / 1e6:.2f} MB, {len(names)} clips')
    finally:
        if not keep: shutil.rmtree(work, ignore_errors=True)


def fetch(keep):
    bl, sha, files, raw, work, lic = start(keep)
    try:
        jobs, want = [], []
        for name, folder in AVATARS.items():
            mine = [p for p in files if p.startswith(f'Assets/Avatars/{folder}/') and (p.endswith('.tga') or p.endswith(f'{Path(folder).name}.fbx'))]
            want += mine; fbx = next(work / p for p in mine if p.endswith('.fbx'))
            jobs.append({'kind': 'avatar', 'fbx': str(fbx), 'tex': str(work / f'Assets/Avatars/{folder}/Textures'), 'out': str(work / f'out/char-rb-{name}.glb'), 'name': name})
        for n, p in clip_paths(files).items():
            want.append(p); jobs.append({'kind': 'clip', 'fbx': str(work / p), 'out': str(work / f'out/clip-{n}.glb'), 'name': n})
        print(f'downloading {len(want)} files (about 1.4 GB: the avatar textures are 2048 px TGA)', flush=True)
        with ThreadPoolExecutor(8) as ex: list(ex.map(lambda p: get(raw + p, work / p), want))
        convert(bl, work, jobs)
        for j in jobs:
            if j['kind'] == 'avatar':
                size = install(f"char-rb-{j['name']}", j['out'], f"Rocketbox avatar {Path(AVATARS[j['name']]).name}", f"Assets/Avatars/{AVATARS[j['name']]}", sha, lic)
                print(f"char-rb-{j['name']}: {size / 1e6:.2f} MB")
        size, names = merge_clips([Path(j['out']) for j in jobs if j['kind'] == 'clip'], work / 'out/anim-rb.glb')
        install('anim-rb', work / 'out/anim-rb.glb', 'Rocketbox motion-capture animations', 'Assets/Animations', sha, lic, names)
        print(f'anim-rb: {size / 1e6:.2f} MB, {len(names)} clips')
    finally:
        if not keep: shutil.rmtree(work, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    for cmd in ('fetch', 'host'): sub.add_parser(cmd).add_argument('--keep', action='store_true', help='keep the downloads in ~/.faceless-shorts/cache/rocketbox')
    sub.add_parser('list')
    a = ap.parse_args()
    if a.cmd == 'fetch': fetch(a.keep)
    elif a.cmd == 'host': fetch_host(a.keep)
    else:
        for p in sorted([*LIB.glob('*-rb*/model.json'), *LIB.glob('*-host/model.json')]):
            c = json.loads(p.read_text()); print(f"{p.parent.name:<34} {(p.parent / 'scene.glb').stat().st_size / 1e6:5.2f} MB  {c['name']}")


if __name__ == '__main__':
    main()
