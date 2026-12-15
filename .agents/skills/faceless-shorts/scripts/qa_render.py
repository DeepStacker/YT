"""Post-render self-check of the master (ffmpeg/ffprobe only; build.py runs it right after the render).

  scripts/py scripts/qa_render.py <video-folder> [--file renders/x.mp4] [--lines]   one line per check, then RENDER OK or RENDER FAILED (exit 1)

Why (docs/research/open-source-pipelines.md, adoption item 3; idea from OpenMontage's post-render review, no code copied): the build
could not judge the finished file, so a black stretch, a still picture, a wrong size or a quiet mix reached the owner's eyes first.
Checks on renders/<name>.mp4:
  format    1080x1920 (Short) or 1920x1080 ("format": "wide"), 24 or 30 fps (30 is capture.mjs's default; 24 is its software-GL fallback)
  sync      video and audio stream durations agree within DUR_TOL; the film is as long as the narration timing in data/lines.json
  black     no black stretch over BLACK_MIN s, except a fade that runs to the very end (the last END_FADE s)
  frozen    no still picture longer than FREEZE_MAX_S: 2.5 s in a Short (the 5 s scene rule's slack), 6 s in a long video (calm pace, photos)
  loudness  integrated -14 LUFS +/- 1 and true peak at most -0.2 dBTP: tools/mix.py normalises to I=-14, TP=-1 before the AAC encode
  captions  every script line has text and timing in data/lines.json, the narration spans the film, and renders/<name>.srt (when
            deliver.py has already written it) has one cue per line
  motion    mean frame-to-frame change per script line (the OpenMontage "motion score"): lines under STATIC_MOTION are listed so the
            producer sees which are static; a Short fails when more than STATIC_SHARE of its narration time is static ("animated slideshow")
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

FORMATS = {'short': (1080, 1920), 'wide': (1920, 1080)}
FPS_OK = (24, 30)
DUR_TOL = 0.25                       # s: -shortest in capture.mjs makes the streams agree to a frame; AAC priming adds a few ms
FILM_VS_LINES = 0.75                 # s: the film may differ from data/lines.json's duration by lead/outro rounding
BLACK_MIN, END_FADE = 0.5, 1.5       # s: a black stretch this long fails unless it starts in the last END_FADE s and reaches the end
FREEZE_MAX_S = {'short': 2.5, 'wide': 6.0}
LUFS_TARGET, LUFS_TOL, TP_MAX = -14.0, 1.0, -0.2   # mix.py aims at TP -1; the AAC encode adds up to ~0.7 dB (older masters measure -0.3 and -0.4); clipping is what fails
STATIC_MOTION = 0.4                  # mean luma change per frame (0-255 scale, 1/8-size frames); the quietest line of a good 3D Short measures 0.6-1.0, a wide video's 0.36
STATIC_SHARE = {'short': 0.25, 'wide': 1.0}   # share of narration time in static lines that fails a video (long videos: report only)
AUDIO_SILENT_LUFS = -50.0


def probe(f):
    """stream facts: {'video': {...}, 'audio': {...}} (ffprobe)"""
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,duration',
                                   '-of', 'json', str(f)], capture_output=True, text=True, check=True).stdout)
    out = {}
    for s in j['streams']:
        n, d = (s.get('r_frame_rate') or '0/1').split('/')
        out[s['codec_type']] = dict(w=s.get('width'), h=s.get('height'), fps=float(n) / float(d) if float(d) else 0.0, dur=float(s.get('duration') or 0))
    return out


def analyse(f):
    """one ffmpeg pass: black and frozen stretches, frame-difference series, loudness. Returns plain data for judge()"""
    vf = 'scale=iw/8:-2:flags=area,blackdetect=d=0.2:pix_th=0.10,freezedetect=n=0.001:d=1.0,tblend=all_mode=difference,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=-'
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-loglevel', 'info', '-i', str(f), '-map', '0:v', '-vf', vf, '-f', 'null', '-',
                        '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    if p.returncode: raise SystemExit('ffmpeg failed on ' + str(f) + ':\n' + p.stderr[-600:])
    err = p.stderr
    black = [(float(a), float(b)) for a, b in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', err)]
    fs, fe = re.findall(r'freeze_start: ([\d.]+)', err), re.findall(r'freeze_end: ([\d.]+)', err)
    frozen = [(float(a), float(fe[i]) if i < len(fe) else None) for i, a in enumerate(fs)]   # None: frozen to the end
    diff, t = [], 0.0
    for ln in p.stdout.splitlines():
        m = re.search(r'pts_time:([\d.]+)', ln)
        if m: t = float(m.group(1))
        m = re.search(r'YAVG=([\d.]+)', ln)
        if m: diff.append((t, float(m.group(1))))
    summary = err[err.rfind('Summary:'):]
    lufs = re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', summary); tp = re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', summary)
    num = lambda m: float(m.group(1)) if m else None
    return dict(black=black, frozen=frozen, diff=diff, lufs=num(lufs), tp=num(tp))


def line_motion(diff, lines):
    """mean frame change inside each script line's time window: [(line index, start, end, motion)]"""
    out = []
    for ln in lines:
        v = [y for t, y in diff if ln['start'] <= t < ln['end']]
        out.append((ln['i'], ln['start'], ln['end'], sum(v) / len(v) if v else 0.0))
    return out


def judge(fmt, info, data, lines, srt_cues=None, script_lines=None, film_dur=None):
    """the pure part: returns [(ok, text)] so tests can feed measurements without a video. fmt: 'short' | 'wide'"""
    res, add = [], lambda ok, msg: res.append((bool(ok), msg))
    v, a = info.get('video'), info.get('audio')
    w, h = FORMATS[fmt]
    add(v and (v['w'], v['h']) == (w, h) and round(v['fps']) in FPS_OK,
        f'format: {v and v["w"]}x{v and v["h"]} at {v and round(v["fps"], 2)} fps (a {"long video" if fmt == "wide" else "Short"} is {w}x{h}, {"/".join(map(str, FPS_OK))} fps)')
    if not v or not a:
        add(False, 'sync: the file needs one video and one audio stream' + ('' if v else ' (no video)') + ('' if a else ' (no audio: data/mix.wav missing at render time?)'))
        return res
    dur = v['dur']
    add(abs(v['dur'] - a['dur']) <= DUR_TOL, f'sync: video {v["dur"]:.2f} s, audio {a["dur"]:.2f} s (within {DUR_TOL} s)')
    if film_dur: add(abs(dur - film_dur) <= FILM_VS_LINES, f'sync: film {dur:.2f} s vs timing in data/lines.json {film_dur:.2f} s (within {FILM_VS_LINES} s; a stale mix or lines.json?)')
    bad = [(s, e) for s, e in data['black'] if e - s >= BLACK_MIN and not (s >= dur - END_FADE and e >= dur - 0.1)]
    add(not bad, f'black: no black stretch over {BLACK_MIN} s (a fade to black at the very end is fine)'
        + ('' if not bad else '; found ' + ', '.join(f'{s:.1f}-{e:.1f} s' for s, e in bad[:4]) + ': a scene failed to draw, or a card faded without cause'))
    lim = FREEZE_MAX_S[fmt]
    froze = [(s, (e if e is not None else dur)) for s, e in data['frozen'] if (e if e is not None else dur) - s > lim]
    add(not froze, f'frozen: no still picture over {lim} s'
        + ('' if not froze else '; found ' + ', '.join(f'{s:.1f}-{e:.1f} s' for s, e in froze[:4]) + ': give that shot motion (camera move, action) or cut it shorter'))
    l, tp = data['lufs'], data['tp']
    add(l is not None and l > AUDIO_SILENT_LUFS and abs(l - LUFS_TARGET) <= LUFS_TOL,
        f'loudness: {l} LUFS integrated (target {LUFS_TARGET:.0f} +/- {LUFS_TOL:.0f}, as tools/mix.py normalises)' + ('' if l is None or l > AUDIO_SILENT_LUFS else ': the audio is silent'))
    add(tp is not None and tp <= TP_MAX, f'loudness: true peak {tp} dBTP (at most {TP_MAX}: mix.py aims at -1 and the AAC encode adds some)')
    if lines is not None:
        sl = script_lines or []
        empty = [ln['i'] for ln in lines if not str((sl[ln['i']] if ln['i'] < len(sl) else {}).get('text', ln.get('text', ''))).strip()]
        n_ok = not sl or len(lines) == len(sl)
        span = bool(lines) and lines[0]['start'] <= 2.0 and dur - lines[-1]['end'] <= 3.5 and lines[-1]['end'] <= dur + 0.1
        add(not empty and n_ok and span and (srt_cues is None or srt_cues == len(lines)),
            f'captions: {len(lines)} timed lines for {len(sl) or "?"} script lines'
            + (f', narration {lines[0]["start"]:.1f}-{lines[-1]["end"]:.1f} s of {dur:.1f} s' if lines else '')
            + (f', {srt_cues} cues in the .srt' if srt_cues is not None else '') + ('' if not empty else f'; empty text on line(s) {empty[:5]}')
            + ('' if span else '; narration does not span the film') + ('' if n_ok else '; line count differs from script.json'))
        mot = line_motion(data['diff'], lines)
        stat = [m for m in mot if m[3] < STATIC_MOTION]
        total = sum(e - s for _, s, e, _ in mot) or 1.0
        share = sum(e - s for _, s, e, _ in stat) / total
        add(share <= STATIC_SHARE[fmt],
            f'motion: {len(stat)} of {len(mot)} lines static (under {STATIC_MOTION}), {share:.0%} of the narration (a Short fails above {STATIC_SHARE["short"]:.0%})'
            + ('' if not stat else '; static: ' + ', '.join(f'line {i} ({m:.2f})' for i, _, _, m in stat[:8]) + ('...' if len(stat) > 8 else '')))
    return res


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--file', help='master to check (default renders/<name>.mp4)')
    ap.add_argument('--lines', action='store_true', help='print the motion score of every line')
    a = ap.parse_args(); P = Path(a.project).resolve()
    S = json.loads((P / 'script.json').read_text()); name = P.name
    f = Path(a.file) if a.file else P / 'renders' / f'{name}.mp4'
    if not f.exists(): sys.exit(f'RENDER FAILED: {f} not found (run the render step first)')
    fmt = 'wide' if S.get('format') == 'wide' else 'short'
    lp = P / 'data/lines.json'; L = json.loads(lp.read_text()) if lp.exists() else None
    srt = P / 'renders' / f'{name}.srt'
    # an .srt older than lines.json is a leftover of an earlier build (deliver.py rewrites it after this step): not compared
    cues = len(re.findall(r'-->', srt.read_text(encoding='utf-8'))) if srt.exists() and lp.exists() and srt.stat().st_mtime >= lp.stat().st_mtime else None
    data = analyse(f)
    res = judge(fmt, probe(f), data, L['lines'] if L else None, cues, S.get('lines'), L['duration'] if L else None)
    for ok, msg in res: print(('ok   ' if ok else 'FAIL ') + msg)
    if a.lines and L:
        print('motion per line (mean frame change; static lines are under %.2f):' % STATIC_MOTION)
        for i, s, e, m in line_motion(data['diff'], L['lines']): print(f'  line {i:>2} {s:6.1f}-{e:6.1f} s  {m:5.2f} {"#" * min(40, int(m * 8))}{"  STATIC" if m < STATIC_MOTION else ""}')
    failed = [m for ok, m in res if not ok]
    print('RENDER OK' if not failed else 'RENDER FAILED: ' + str(len(failed)) + ' check(s); fix the cause, re-render (build.py --from video)')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
