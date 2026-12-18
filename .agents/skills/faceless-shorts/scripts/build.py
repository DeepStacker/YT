"""One command from script to upload-ready files (stdlib only; each step is the existing tool, run in order).

  scripts/py scripts/build.py <video-folder>                  every step; stops at the first failure
  scripts/py scripts/build.py <video-folder> --from check     resume from a step (e.g. after fixing a scene)
  scripts/py scripts/build.py <video-folder> --to mix         stop after a step (e.g. before rendering)
  scripts/py scripts/build.py <a> <b> <c> --to sheet         a queue: builds them one after another (never two voices at once)

Steps: plan (engage --estimate) → lock (pre-production lock, below) → voice → words → qa (qa_voice) → engage → ai (aiclip.py: AI clips, plates, stills) → footage (Real Footage only:
footage.py fetch + build, which cuts the pictures to the new timing and fails a fast-format video with a picture over 2.6 s) → check → cues (then the video's own src/score.py sound bed, when it has one) → mix → sheet → video → qa_render →
thumb → deliver → seo → small. qa_render (qa_render.py) checks the master with ffmpeg: size, fps, sync, black and frozen stretches, loudness,
captions and per-line motion, and must print RENDER OK before thumbnails and delivery files are made. The sheet step writes review/all.jpg: LOOK AT IT (and key frames) before publishing; the build
cannot judge pictures. "thumb" first runs thumbs.py check (a long video needs 3 thumbnails in 3 layouts, and its
"thumb" must not repeat the layout or colour of the channel's last 3 long videos), then renders "thumb" and every
"thumb_variants" entry (capture.mjs thumbs). "small" makes renders/<name>.small.mp4 under 9.5 MB for the Studio file input (two-pass, bitrate
from the length) when the master is bigger. Every step's duration goes to docs/build-times.csv (timelog.py). Why: a video took about 12 hand-typed commands and steps were forgotten
(owner's target from 2026-11-20: several videos a day).

Pre-production lock (owner, 2026-12-01: "before generating anything, finalize every scene, every shot, narration, every
frame... not after developing everything"): for a script made on or after LOCK_FROM, the lock step refuses to go on to
voice and render until the video folder has storyboard.md (docs/craft/film-grammar.md §7) with a row for every script
line ("| 0 |", "| 1 |", ...), and a line "LOCKED: <date> preview <path>" whose path (a contact sheet of every scene at
the estimated timing, made before any voice) exists. Fix the plan, not the render.
"""
import argparse, json, shutil, subprocess, sys, time
import timelog
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
LOCK_FROM = '2026-12-02'
PY, NODE = [str(SKILL / 'scripts/py')], ['node', str(SKILL / 'tools/capture.mjs')]
STEPS = ['plan', 'lock', 'voice', 'words', 'qa', 'engage', 'ai', 'footage', 'check', 'cues', 'mix', 'sheet', 'video', 'qa_render', 'thumb', 'deliver', 'seo', 'small']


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
    probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(master)], capture_output=True, text=True)
    if probe.returncode != 0 or not probe.stdout.strip():
        sys.exit(f'✖ small: ffprobe could not read duration of {master.name}: {probe.stderr.strip()}')
    dur = float(probe.stdout.strip())
    kbps = max(150, int(9.2e6 * 8 / dur / 1000) - 64)   # video bitrate that fits 9.2 MB with 64 kbps audio
    out = v / 'renders' / f'{name}.small.mp4'; log = v / 'renders' / 'ffpass'
    for n in (1, 2):
        tail = ['-an', '-f', 'mp4', '/dev/null'] if n == 1 else ['-c:a', 'aac', '-b:a', '64k', str(out)]
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(master), '-c:v', 'libx264', '-preset', 'slow', '-b:v', f'{kbps}k', '-pass', str(n), '-passlogfile', str(log)] + tail, check=True)
    for f in v.glob('renders/ffpass*'): f.unlink()
    print(f'{out.name}: {out.stat().st_size / 1e6:.1f} MB at {kbps} kbps video')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('videos', nargs='+'); ap.add_argument('--from', dest='start', choices=STEPS, default='plan')
    ap.add_argument('--to', dest='stop', choices=STEPS, default='small'); a = ap.parse_args()
    steps = STEPS[STEPS.index(a.start):STEPS.index(a.stop) + 1]
    if sys.platform == 'darwin':   # the whole queue, not just the voice step: the Mac slept between steps for 11 h (2026-11-20)
        import os; subprocess.Popen(['caffeinate', '-i', '-s', '-w', str(os.getpid())], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    failed = []
    for vid in a.videos:   # several videos = one sequential queue (one voice engine at a time); a failure skips to the next
        try: build_one(Path(vid).resolve(), steps)
        except SystemExit as e: print(e); failed.append(Path(vid).name)
    if len(a.videos) > 1: print(f'\nqueue done: {len(a.videos) - len(failed)} built' + (f', stopped: {", ".join(failed)}' if failed else ''))
    sys.exit(1 if failed else 0)


def build_one(v, steps):
    name = v.name; S = json.loads((v / 'script.json').read_text()); print(f'\n=== {name}')
    if 'lock' not in steps and any(STEPS.index(st) > STEPS.index('lock') for st in steps):
        do_step('lock', v, S, name)   # resuming at a later step never skips the pre-production lock
    t_all = time.time()
    for st in steps:
        t0 = time.time()
        try: do_step(st, v, S, name)
        except SystemExit: timelog.log(v, st, time.time() - t0, ok=False); raise
        timelog.log(v, st, time.time() - t0); print(f'  ⏱ {st}: {time.time() - t0:.1f} s')
    print(f'✔ {name}: done through "{steps[-1]}" in {time.time() - t_all:.0f} s (each step logged in docs/build-times.csv). Look at review/all.jpg and key frames before publishing.')


def lock_problems(v, S):
    """what keeps a video from leaving pre-production; [] when locked or made before LOCK_FROM. Pure apart from file reads."""
    import re
    if str(S.get('made', '')) < LOCK_FROM: return []
    sb = v / 'storyboard.md'
    if not sb.exists(): return ['no storyboard.md']
    text = sb.read_text(); out = []
    missing = [i for i in range(len(S.get('lines', []))) if not re.search(rf'^\|\s*{i}\s*\|', text, re.M)]
    if missing: out.append(f'storyboard rows missing for lines {missing[:8]}{"..." if len(missing) > 8 else ""}')
    m = re.search(r'^LOCKED:\s*\S+.*?preview\s+(\S+)', text, re.M)
    if not m: out.append('no "LOCKED: <date> preview <path>" line')
    elif not (v / m.group(1)).exists(): out.append(f'preview {m.group(1)} not found')
    return out


def do_step(st, v, S, name):
    """one build step; run() exits (SystemExit) when it fails"""
    if st == 'plan': run(PY + [SKILL / 'scripts/engage.py', '.', '--estimate'], v, 'ENGAGE OK')
    elif st == 'lock':
        problems = lock_problems(v, S)
        if problems: sys.exit(f'  ✘ lock: pre-production is not finished ({"; ".join(problems)}). See the build.py docstring.')
        print('  LOCK OK')
    elif st == 'voice': run(PY + [SKILL / 'scripts/voice.py', '.'], v)
    elif st == 'words': run(PY + [SKILL / 'scripts/words.py', '.'], v)
    elif st == 'qa': run(PY + [SKILL / 'scripts/qa_voice.py', '.'], v, 'VOICE OK')
    elif st == 'engage': run(PY + [SKILL / 'scripts/engage.py', '.'], v, 'ENGAGE OK')
    elif st == 'ai': run(PY + [SKILL / 'scripts/aiclip.py', '.', '--wait'], v, 'AI OK')   # instant when cached or unused; waits for renders/voices to free the memory
    elif st == 'footage':   # Real Footage: clips, photos and screen captures, placed on the narration's clock
        if S.get('style') == 'real-footage':
            run(PY + [SKILL / 'scripts/footage.py', '.', 'fetch'], v); run(PY + [SKILL / 'scripts/footage.py', '.', 'build'], v)
        else: print('not a Real Footage video: nothing to do')
    elif st == 'check': run(NODE + ['check'], v, 'CHECK OK')
    elif st == 'cues':
        run(NODE + ['cues'], v)
        # a video's own sound bed (src/score.py writes data/score.wav from the cues), so mix never falls back to the
        # placeholder bed; producers had to remember to run it by hand (jet, wing, Ferrari builds, 18-19 Dec)
        if (v / 'src/score.py').exists(): run(PY + [v / 'src/score.py'], v)
    elif st == 'mix': run(PY + [SKILL / 'tools/mix.py', '.'], v)
    elif st == 'sheet': run(NODE + ['sheet', 'review/all.jpg', '3' if S.get('format') == 'wide' else '1', '10'], v)
    elif st == 'video':
        run(NODE + ['video'], v); shutil.move(str(v / 'renders/video.mp4'), str(v / 'renders' / f'{name}.mp4'))
    elif st == 'qa_render': run(PY + [SKILL / 'scripts/qa_render.py', '.'], v, 'RENDER OK')   # black, frozen, loudness, size, captions, motion
    elif st == 'thumb':
        run(PY + [SKILL / 'scripts/thumbs.py', 'check', '.'], v, 'THUMBS OK'); run(NODE + ['thumbs'], v)
    elif st == 'deliver': run(PY + [SKILL / 'scripts/deliver.py', '.'], v)
    elif st == 'seo': run(PY + [SKILL / 'scripts/seo.py', '.'], v, 'SEO OK')   # keywords, hashtags, tags, then deliver again
    elif st == 'small': small(v, name)


if __name__ == '__main__':
    main()
