"""Acting clips for the realistic 3D people (studio-3d core/people.js and core/motion.js): the Mesh2Motion human
animation library (CC0), retargeted onto the Rocketbox avatars when a scene loads them.

  scripts/py scripts/motions.py fetch [--keep]    download the chosen clips from a pinned Mesh2Motion commit, merge them
                                                  into one animation library (anim-m2m) and install it with its credit
  scripts/py scripts/motions.py list              the clips, the act names people.js gives them, and what is installed

Why (docs/research/open-source-pipelines.md item 1, adopted 2026-11-25): Rocketbox's motion capture covers standing,
walking, sitting and talking, but a survival or disaster story needs people who fall, swim, tread water, crawl, push,
climb, shiver, call for help and flinch. Mesh2Motion (github.com/Mesh2Motion/mesh2motion-app) ships ~250 human clips on
one skeleton (pelvis, spine_01..03, neck_01, head, clavicle/upperarm/lowerarm/hand, thigh/calf/foot/ball, three finger
bones each); its README and LICENSE-CC0.MD put every 3D model, rig and animation under CC0 1.0 (code: MIT). CC0 asks
for no credit; model.json records the source anyway and deliver.py lists it with the other 3D models.
No Blender: the clips are already glTF (meshopt-compressed; gltf_plain.mjs decodes them with the vendored decoder). Each file holds one clip on the full skeleton; merge_clips (rocketbox.py) keeps
the rotations and the root and pelvis translation (the fall, the crouch, the swim bob), one key for channels that never
move, and drops scales and fixed bone lengths. The retargeting onto the Biped rig happens at load (people.js retarget),
on each avatar's own rest pose, so no avatar-specific file is stored.
Mixamo is not used (its terms forbid redistributing the clips, and the engine ships them to render browsers).
"""
import argparse, json, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from models3d import LIB, HOME, read_gltf, pack_glb   # noqa: E402
from rocketbox import get, merge_clips      # noqa: E402

REPO = 'Mesh2Motion/mesh2motion-app'
URL = f'https://github.com/{REPO}'
COMMIT = '2609e0345371763c4c390f751d79021285da04b1'   # checked 2026-11-25: LICENSE-CC0.MD covers "all 3d models, blend files, rigs, animations"
LICENCE = 'CC0 1.0 Universal (public domain)'
NAME = 'anim-m2m'
# file under static/assets/human/animations/ → the clip name in anim-m2m (people.js ACTS refer to these names)
CLIPS = {
    # falling, getting hit, lying, getting up (named by what the clip shows, checked frame by frame 2026-11-25)
    'death-d': 'fall_back', 'death-a': 'collapse', 'death-b': 'thrown', 'death-c': 'blown_back', 'freefall': 'freefall',
    'tumbling': 'tumble', 'hit-knockback': 'knocked_back', 'hit-chest': 'hit_chest', 'hit-head': 'hit_head', 'dizzy': 'dizzy',
    'laytoidle': 'get_up', 'sleeping': 'lie_sleep',
    # water
    'swim-fwd': 'swim', 'swim-idle': 'tread', 'swim-2': 'swim_breast',
    # moving with care or pain, low to the ground
    'walk-cautious': 'walk_cautious', 'walk-injured': 'walk_injured', 'walk-backwards': 'walk_back', 'texting-walk': 'walk_texting',
    'crouch-idle': 'crouch', 'crouch-walk': 'crouch_walk', 'crawl': 'crawl', 'sprint': 'sprint',
    # reactions and feelings
    'dodge-back': 'flinch', 'defend': 'cover', 'confused': 'confused', 'shiver': 'shiver', 'idle-hurt': 'hurt',
    'tired-hunched': 'exhausted', 'tired-kneeling': 'kneel_tired', 'sit-ground-crying': 'sit_ground_cry', 'sit-ground-idle': 'sit_ground',
    'help-one-arm': 'help_one', 'help-two-arms': 'help_two', 'head-nod': 'nod', 'reject': 'refuse', 'angry': 'angry',
    'victory': 'victory', 'cheer-two-arms': 'cheer_two', 'greeting': 'greet', 'pray': 'pray', 'kneel': 'kneel', 'idle-listening': 'listen',
    # doing things with the hands and body
    'push': 'push', 'pick-up': 'pick_up', 'open-door': 'open_door', 'knock': 'knock', 'climb-ladder': 'climb_ladder',
    'climb-wall': 'climb_wall', 'ledge-hang': 'hang', 'ledge-climb-up': 'climb_up', 'jump-start': 'jump_start', 'jump-air': 'jump_air',
    'jump-land': 'jump_land', 'interact': 'interact', 'chest-open': 'lift_lid', 'shovel-dig': 'dig', 'hammering': 'hammer',
    'consume': 'drink', 'sitting-writing': 'sit_write', 'driving': 'drive', 'throw-ball': 'throw', 'rope-pull': 'pull_rope',
}


def fetch(keep):
    raw = f'https://raw.githubusercontent.com/{REPO}/{COMMIT}/'
    work = (HOME / 'cache/mesh2motion') if keep else Path(tempfile.mkdtemp(prefix='m2m-'))
    try:
        get(raw + 'LICENSE-CC0.MD', work / 'LICENSE-CC0.MD'); lic = (work / 'LICENSE-CC0.MD').read_text()
        if 'CC0' not in lic or 'animations' not in lic: sys.exit('the Mesh2Motion art licence no longer says CC0 for animations: stop and check it')
        base = 'static/assets/human/animations/'
        print(f'downloading {len(CLIPS)} clips (about {len(CLIPS) * 64 // 1000 + 1} MB)', flush=True)
        with ThreadPoolExecutor(8) as ex: list(ex.map(lambda f: get(raw + base + f + '.glb', work / 'clips' / (f + '.glb')), CLIPS))
        # each file names its clip in Quaternius style ("Swim_Idle"); the library uses our names, so rename on a copy
        named = []
        for f, ours in CLIPS.items():
            plain = work / 'plain' / (f + '.glb'); plain.parent.mkdir(parents=True, exist_ok=True)   # meshopt-compressed: decoded first
            r = subprocess.run(['node', str(HERE / 'gltf_plain.mjs'), str(work / 'clips' / (f + '.glb')), str(plain)], capture_output=True, text=True)
            if r.returncode: sys.exit(f'{f}.glb could not be decoded: {r.stderr[-800:]}')
            J, bufs = read_gltf(plain)
            if len(J.get('animations', [])) != 1: sys.exit(f'{f}.glb: expected one clip, found {len(J.get("animations", []))}')
            J['animations'][0]['name'] = ours
            dst = work / 'named' / (ours + '.glb'); dst.parent.mkdir(parents=True, exist_ok=True); dst.write_bytes(pack_glb(J, bufs, anims_only=True)); named.append(dst)
        out = work / f'{NAME}.glb'; size, names = merge_clips(named, out, move=('root', 'pelvis'))
        dst = LIB / NAME; dst.mkdir(parents=True, exist_ok=True)
        tmp = dst / 'scene.glb.part'; shutil.copyfile(out, tmp); tmp.replace(dst / 'scene.glb')   # a render reading the library never sees half a file
        (dst / 'LICENSE.md').write_text(lic + f'\n\nSource: {URL} (commit {COMMIT}); README: "The art assets (3d models, rigs, animations) are all licensed under CC0."\n')
        credit = {'uid': f'mesh2motion:{COMMIT[:12]}', 'name': 'Mesh2Motion human animation library', 'author': 'Mesh2Motion contributors',
                  'url': URL, 'license': LICENCE, 'kind': 'animations', 'source': f'{URL}/tree/{COMMIT}/{base}',
                  'files': {ours: f'{base}{f}.glb' for f, ours in CLIPS.items()}, 'animations': names}
        (dst / 'model.json').write_text(json.dumps(credit, indent=2))
        print(f'{NAME}: {size / 1e6:.2f} MB, {len(names)} clips')
    finally:
        if not keep: shutil.rmtree(work, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('fetch').add_argument('--keep', action='store_true', help='keep the downloads in ~/.faceless-shorts/cache/mesh2motion')
    sub.add_parser('list')
    a = ap.parse_args()
    if a.cmd == 'fetch': fetch(a.keep)
    else:
        m = LIB / NAME / 'model.json'
        have = set(json.loads(m.read_text())['animations']) if m.exists() else set()
        for f, ours in CLIPS.items(): print(f"{ours:<16} {'installed' if ours in have else 'missing  '}  {f}.glb")
        print(f"{NAME}: {'installed' if have else 'not installed (scripts/py scripts/motions.py fetch)'}; {LICENCE}; {URL}")


if __name__ == '__main__':
    main()
