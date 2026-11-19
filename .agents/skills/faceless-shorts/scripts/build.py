"""One command from script to upload-ready files (stdlib only; each step is the existing tool, run in order).

  scripts/py scripts/build.py <video-folder>                  every step; stops at the first failure
  scripts/py scripts/build.py <video-folder> --from check     resume from a step (e.g. after fixing a scene)
  scripts/py scripts/build.py <video-folder> --to mix         stop after a step (e.g. before rendering)

Steps: plan (engage --estimate) → voice → words → qa (qa_voice) → engage → check → cues → mix → sheet → video →
thumb → deliver → small. The sheet step writes review/all.jpg: LOOK AT IT (and key frames) before publishing; the build
cannot judge pictures. "small" makes renders/<name>.small.mp4 under 9.5 MB for the Studio file input (two-pass, bitrate
from the length) when the master is bigger. Why: a video took about 12 hand-typed commands and steps were forgotten
(owner's target from 2026-11-20: several videos a day).
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
PY, NODE = [str(SKILL / 'scripts/py')], ['node', str(SKILL / 'tools/capture.mjs')]
STEPS = ['plan', 'voice', 'words', 'qa', 'engage', 'check', 'cues', 'mix', 'sheet', 'video', 'thumb', 'deliver', 'small']


def run(cmd, cwd, ok=None):
    print(f'\n▶ {" ".join(str(c) for c in cmd)}', flush=True)
    p = subprocess.run([str(c) for c in cmd], cwd=cwd, text=True, capture_output=True)
    out = (p.stdout + p.stderr).replace('\r', '\n')
    lines = [l for l in out.splitlines() if l.strip() and not l.startswith(('Sampling', 'WARNING:chatterbox', '[20'))]
    print('\n'.join(lines[-12:]))
    if p.returncode != 0 or (ok and ok not in out): sys.exit(f'✖ stopped at: {" ".join(str(c) for c in cmd[:3])}  (fix it, then --from this step)')


def small(v, name):
    master = v / 'renders' / f'{name}.mp4'
    if master.stat().st_size < 9.5e6: print('master is under 9.5 MB: upload it as is'); return
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(master)], capture_output=True, text=True).stdout)
    kbps = max(150, int(9.2e6 * 8 / dur / 1000) - 64)   # video bitrate that fits 9.2 MB with 64 kbps audio
    out = v / 'renders' / f'{name}.small.mp4'; log = v / 'renders' / 'ffpass'
    for n in (1, 2):
        tail = ['-an', '-f', 'mp4', '/dev/null'] if n == 1 else ['-c:a', 'aac', '-b:a', '64k', str(out)]
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(master), '-c:v', 'libx264', '-preset', 'slow', '-b:v', f'{kbps}k', '-pass', str(n), '-passlogfile', str(log)] + tail, check=True)
    for f in v.glob('renders/ffpass*'): f.unlink()
    print(f'{out.name}: {out.stat().st_size / 1e6:.1f} MB at {kbps} kbps video')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--from', dest='start', choices=STEPS, default='plan')
    ap.add_argument('--to', dest='stop', choices=STEPS, default='small'); a = ap.parse_args()
    v = Path(a.video).resolve(); name = v.name; S = json.loads((v / 'script.json').read_text())
    steps = STEPS[STEPS.index(a.start):STEPS.index(a.stop) + 1]
    thumb_t = str((S.get('thumb') or {}).get('t', 2))
    for st in steps:
        if st == 'plan': run(PY + [SKILL / 'scripts/engage.py', '.', '--estimate'], v, 'ENGAGE OK')
        elif st == 'voice': run(PY + [SKILL / 'scripts/voice.py', '.'], v)
        elif st == 'words': run(PY + [SKILL / 'scripts/words.py', '.'], v)
        elif st == 'qa': run(PY + [SKILL / 'scripts/qa_voice.py', '.'], v, 'VOICE OK')
        elif st == 'engage': run(PY + [SKILL / 'scripts/engage.py', '.'], v, 'ENGAGE OK')
        elif st == 'check': run(NODE + ['check'], v, 'CHECK OK')
        elif st == 'cues': run(NODE + ['cues'], v)
        elif st == 'mix': run(PY + [SKILL / 'tools/mix.py', '.'], v)
        elif st == 'sheet': run(NODE + ['sheet', 'review/all.jpg', '3' if S.get('format') == 'wide' else '1', '10'], v)
        elif st == 'video':
            run(NODE + ['video'], v); shutil.move(str(v / 'renders/video.mp4'), str(v / 'renders' / f'{name}.mp4'))
        elif st == 'thumb': run(NODE + ['thumb', f'renders/{name}.thumb.jpg', thumb_t, ''], v)
        elif st == 'deliver': run(PY + [SKILL / 'scripts/deliver.py', '.'], v)
        elif st == 'small': small(v, name)
    print(f'\n✔ {name}: done through "{steps[-1]}". Look at review/all.jpg and key frames before publishing.')


if __name__ == '__main__':
    main()
