#!/usr/bin/env python3
"""Measures how a Short is presented: voice pace and pauses, pitch movement (how alive the voice sounds), loudness, the bed of
music and effects under the voice, cut rhythm, and a contact sheet of the first 3 s and of every second.

    study.py <youtube url | local .mp4> [--label name] [--lang hi|en]

Another creator's video is downloaded into a temporary folder that is deleted when the measurement ends (docs/decisions.md
2026-12-14: study only; nothing from it goes into our videos). The numbers, the timed transcript and the contact sheets are
kept in ~/.faceless-shorts/study/, outside the repo; conclusions go in docs/research/presentation-study.md. Run our own
masters through it too, so every comparison is measured the same way."""
import argparse, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

import numpy as np

OUT = Path.home() / '.faceless-shorts' / 'study'
SR = 16000
num = lambda o: o.item() if hasattr(o, 'item') else str(o)   # numpy scalars into JSON


def fetch(url, tmp):
    """the video (720p at most) and its public metadata; yt-dlp from Homebrew, run inside the temporary folder"""
    tpl = str(tmp / 'v.%(ext)s')
    subprocess.run(['yt-dlp', '-q', '--no-playlist', '--write-info-json', '-f', 'bv*[height<=720]+ba/b[height<=720]/b',
                    '--merge-output-format', 'mp4', '-o', tpl, url], check=True)
    info = json.loads((tmp / 'v.info.json').read_text())
    meta = {k: info.get(k) for k in ('id', 'title', 'channel', 'channel_follower_count', 'view_count', 'like_count',
                                     'comment_count', 'upload_date', 'duration', 'language')}
    return next(tmp.glob('v.mp4')), meta


def audio(mp4):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp4), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def loudness(mp4):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(mp4), '-af', 'ebur128', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    tail = err[err.rfind('Summary:'):]
    grab = lambda k: float(re.search(rf'{k}:\s+(-?[\d.]+)', tail).group(1))
    return {'lufs': grab('I'), 'lra': grab('LRA')}


def cuts(mp4, thr=0.3):
    """hard cuts from ffmpeg's scene score; slow 3D camera moves stay under the threshold"""
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(mp4), '-vf', f"select='gt(scene,{thr})',showinfo", '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    return [round(float(t), 2) for t in re.findall(r'pts_time:([\d.]+)', err)]


def words(wav_path, lang):
    from faster_whisper import WhisperModel
    m = WhisperModel('small', device='cpu', compute_type='int8')
    segs, info = m.transcribe(str(wav_path), language=lang, word_timestamps=True, vad_filter=True, beam_size=5)
    return [(w.word.strip(), round(w.start, 2), round(w.end, 2)) for s in segs for w in s.words], info.language


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def pitch(y, ws):
    """median F0 and its spread in semitones over the spoken frames: a flat read sits near 1-2, an acted one 3-5"""
    f0 = []; n = int(0.04 * SR); lo, hi = SR // 400, SR // 70
    for _, a, b in ws:
        seg = y[int(a * SR):int(b * SR)]
        for i in range(0, len(seg) - n, n):
            fr = seg[i:i + n] - seg[i:i + n].mean()
            if rms_db(fr) < -40: continue
            ac = np.correlate(fr, fr, 'full')[n - 1:]
            k = lo + int(np.argmax(ac[lo:hi]))
            if ac[k] > 0.45 * ac[0]: f0.append(SR / k)
    if len(f0) < 20: return {}
    st = 12 * np.log2(np.array(f0) / np.median(f0))
    return {'f0_median_hz': round(float(np.median(f0))), 'pitch_spread_st': round(float(1.4826 * np.median(np.abs(st))), 2)}   # MAD: octave slips don't inflate it


def measure(mp4, lang):
    y = audio(mp4); dur = len(y) / SR
    with tempfile.TemporaryDirectory() as t:
        wav = Path(t) / 'a.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp4), '-ac', '1', '-ar', str(SR), str(wav)], check=True)
        ws, heard = words(wav, lang)
    m = {'duration_s': round(dur, 1), 'language_heard': heard, **loudness(mp4)}
    if ws:
        speech = sum(b - a for _, a, b in ws)
        gaps = [ws[i + 1][1] - ws[i][2] for i in range(len(ws) - 1)]
        first3 = [w for w in ws if w[1] < 3]
        m.update(words=len(ws), first_word_s=ws[0][1], words_per_s=round(len(ws) / (ws[-1][2] - ws[0][1]), 2),
                 words_first_3s=len(first3), speech_share=round(speech / dur, 2),
                 pauses_over_0_3s=sum(g > 0.3 for g in gaps), longest_pause_s=round(max(gaps, default=0), 2),
                 last_word_s=ws[-1][2])
        in_words = np.concatenate([y[int(a * SR):int(b * SR)] for _, a, b in ws])
        between = [y[int(ws[i][2] * SR) + 800:int(ws[i + 1][1] * SR) - 800] for i in range(len(ws) - 1) if gaps[i] > 0.3]
        between = np.concatenate(between) if between else np.array([])
        # sound under the voice: with no music or effects the gaps fall 35-50 dB below speech; a bed sits 10-25 dB under
        m['bed_below_voice_db'] = round(rms_db(in_words) - rms_db(between), 1) if between.size > SR // 4 else None
        win = int(0.5 * SR); blocks = [rms_db(y[i:i + win]) for i in range(0, len(y) - win, win)]
        m['energy_spread_db'] = round(float(np.std([b for b in blocks if b > -50])), 1)
        m.update(pitch(y, ws))
    cs = cuts(mp4)
    m.update(cuts=len(cs), first_cut_s=cs[0] if cs else None, mean_shot_s=round(dur / (len(cs) + 1), 2),
             cuts_first_10s=sum(c < 10 for c in cs), cut_times=cs)
    return m, ws


def sheets(mp4, label):
    """a strip of the first 3 s at 0.5 s steps and a sheet of one frame per second, small: enough to read framing,
    captions and pace; no drawtext in this ffmpeg build, so frames run left to right, top to bottom"""
    strip, sheet = OUT / f'{label}.first3s.jpg', OUT / f'{label}.sheet.jpg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-t', '3', '-i', str(mp4), '-vf', 'fps=2,scale=220:-2,tile=6x1',
                    '-frames:v', '1', str(strip)], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp4), '-vf', 'fps=1,scale=150:-2,tile=10x9',
                    '-frames:v', '1', str(sheet)], check=True)
    return [str(strip), str(sheet)]


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('src'); ap.add_argument('--label'); ap.add_argument('--lang')
    a = ap.parse_args()
    if not shutil.which('yt-dlp') and not Path(a.src).exists(): sys.exit('yt-dlp not found (brew install yt-dlp)')
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='study-') as t:
        if Path(a.src).exists(): mp4, meta = Path(a.src), {'title': Path(a.src).stem, 'source': 'ours'}
        else: mp4, meta = fetch(a.src, Path(t))
        label = a.label or meta.get('id') or Path(a.src).stem
        m, ws = measure(mp4, a.lang)
        files = sheets(mp4, label)
    rec = {'label': label, 'src': a.src, 'meta': meta, 'measures': m, 'transcript': ws, 'sheets': files}
    (OUT / f'{label}.json').write_text(json.dumps(rec, ensure_ascii=False, indent=1, default=num))
    show = {k: v for k, v in m.items() if k != 'cut_times'}
    print(json.dumps({'label': label, 'title': meta.get('title'), 'views': meta.get('view_count'), **show}, ensure_ascii=False, default=num))


if __name__ == '__main__':
    main()
