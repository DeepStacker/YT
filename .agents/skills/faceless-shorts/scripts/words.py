"""Word timings -> data/words.json [{w, line, s, e}]: local Whisper (faster-whisper small.en, MIT) hears the words, then
a forced aligner (Qwen3-ForcedAligner-0.6B on MLX, Apache-2.0) re-times each line against its known text.

  scripts/py scripts/words.py <project>                       after voice.py (uses data/narration.wav + data/lines.json)
  scripts/py scripts/words.py <project> --audio my_vo.m4a      YOUR OWN recording: becomes data/narration.wav, and the
                                                               line times (data/lines.json) are rebuilt from what you said

The words keep the SCRIPT's spelling with the times Whisper heard. Words Whisper heard differently ("7" vs "seven")
or missed share the time between their matched neighbours, by length. Also writes data/words.txt to eyeball.

Any language: English uses small.en; other languages ("lang" in script.json, or the voice's language from voice.py)
use the multilingual small model (~0.5 GB, downloaded once on first use). "whisper": "large-v3-turbo" overrides it.

Forced alignment (2026-11-22): Whisper's word starts ran 170-260 ms late at line starts on the Maps Short; the aligner,
given each line's audio and its script text, put them within 10 ms (39 s of narration in 1.4 s on the M4 Pro). It covers
English, Chinese, Cantonese, French, German, Italian, Japanese, Korean, Portuguese, Russian and Spanish; other languages
(Hindi) keep Whisper's times. Not installed or failing? Whisper's times stand, with a note.

No Whisper (not installed, or its model can't download)? After voice.py the line times are exact anyway, so each
line's words are spread inside it by length, with pauses at commas and full stops (within ~0.1-0.2 s of the speech).
"""
import argparse, json, re, subprocess, unicodedata
from difflib import SequenceMatcher
from pathlib import Path


def norm(w):
    """a word's letters, marks and digits only (any script), lower case — what Whisper and the script are matched on"""
    return ''.join(c for c in unicodedata.normalize('NFC', w.lower()) if unicodedata.category(c)[0] in 'LMN')


CJK = re.compile(r'[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]')
def tokens(text):
    """script words; Chinese/Japanese have no spaces, so each of their characters is a word"""
    out = []
    for w in text.split():
        out += [c for c in w if norm(c)] if CJK.search(w) else [w]
    return [w for w in out if norm(w)]


def whisper_setup(S, P):
    """(model name, language) from script.json "lang" / data/lines.json, e.g. English -> small.en, Hindi -> small + 'hi'"""
    lang = S.get('lang')
    if not lang and (P / 'data/lines.json').exists(): lang = json.loads((P / 'data/lines.json').read_text()).get('lang')
    code = (lang or 'en').split('-')[0].replace('cmn', 'zh')
    return S.get('whisper') or ('small.en' if code == 'en' else 'small'), code


def align(script_words, heard, t0, t1):
    """script_words: [str]; heard: [(word, s, e)] → [(s, e)] per script word, inside [t0, t1]"""
    a = [norm(w) for w in script_words]; b = [norm(h[0]) for h in heard]
    times = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    # fill gaps between matched neighbours, split by word length
    i = 0
    while i < len(a):
        if times[i] is not None: i += 1; continue
        j = i
        while j < len(a) and times[j] is None: j += 1
        lo = times[i - 1][1] if i > 0 else t0; hi = times[j][0] if j < len(a) else t1
        if hi <= lo: hi = lo + 0.05 * (j - i)
        L = [max(1, len(a[k])) for k in range(i, j)]; tot = sum(L); c = lo
        for k, l in zip(range(i, j), L): d = (hi - lo) * l / tot; times[k] = (c, c + d * 0.9); c += d
        i = j
    return times


ALIGNER_LANGS = {'en': 'English', 'zh': 'Chinese', 'yue': 'Cantonese', 'fr': 'French', 'de': 'German', 'it': 'Italian',
                 'ja': 'Japanese', 'ko': 'Korean', 'pt': 'Portuguese', 'ru': 'Russian', 'es': 'Spanish'}


def force_align(P, S, words, code):
    """re-time each line's words with the forced aligner, inside the line's window; returns a note for the summary"""
    if code not in ALIGNER_LANGS: return f'Whisper times ({code}: no aligner model for it)'
    try:
        import numpy as np
        from mlx_qwen3_asr import ForcedAligner
        fa = ForcedAligner()
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(P / 'data/narration.wav'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        a16 = np.frombuffer(raw, dtype=np.float32); L = json.loads((P / 'data/lines.json').read_text())['lines']
        for ln in L:
            s0 = max(0.0, ln['start'] - 0.15); seg = a16[int(s0 * 16000):int((ln['end'] + 0.15) * 16000)]
            got = [(w.text, s0 + w.start_time, s0 + w.end_time) for w in fa.align(seg, S['lines'][ln['i']]['text'], ALIGNER_LANGS[code])]
            mine = [w for w in words if w['line'] == ln['i']]
            for w, (st, en) in zip(mine, align([w['w'] for w in mine], got, ln['start'], ln['end'])):
                w['s'] = round(min(max(st, ln['start']), ln['end']), 3); w['e'] = round(min(max(en, w['s']), ln['end']), 3)
        return 'forced-aligned per line (Qwen3-ForcedAligner)'
    except Exception as e:
        return f'Whisper times (aligner unavailable: {type(e).__name__}: {e})'


def spread(toks, i, lo, hi):
    """a line's words spread inside its window by length, with pauses at commas and full stops"""
    wts = [len(norm(w)) + 2.5 + (2.5 if w.endswith(',') else 4.5 if re.search(r'[.?!]$', w) and k < len(toks) - 1 else 0) for k, w in enumerate(toks)]
    out = []; c = lo; tot = sum(wts)
    for w, wt in zip(toks, wts):
        d = (hi - lo) * wt / tot; speak = d - (hi - lo) * (wt - len(norm(w)) - 2.5) / tot
        out.append({'w': w, 'line': i, 's': round(c, 3), 'e': round(c + speak * 0.92, 3)}); c += d
    return out


def collapsed(ws, lo, hi):
    """Whisper matched the line's words to speech outside it and the clamp piled them on one edge (Hindi, 2026-11-26:
    all 12 words of a line at one timestamp)"""
    if len(ws) < 3: return False
    starts = [w['s'] for w in ws]
    return len(set(starts)) < len(ws) / 2 or starts[-1] - starts[0] < 0.3 * (hi - lo)


def inline_fallback(P, S):
    L = json.loads((P / 'data/lines.json').read_text())['lines']; words = []
    for i, ln in enumerate(S['lines']): words += spread(tokens(ln['text']), i, L[i]['start'], L[i]['end'])
    (P / 'data/words.json').write_text(json.dumps(words, indent=1, ensure_ascii=False))
    (P / 'data/words.txt').write_text('\n'.join(f"{w['s']:7.2f} {w['e']:7.2f}  L{w['line']:<2d} {w['w']}" for w in words))
    print(f'data/words.json: {len(words)} words (spread inside the voice line times)')


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--audio'); a = ap.parse_args()
    P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    try:
        from faster_whisper import WhisperModel
        mname, code = whisper_setup(S, P)
        model = WhisperModel(mname, device='cpu', compute_type='int8')
    except Exception as e:
        if a.audio or not (P / 'data/lines.json').exists():
            raise SystemExit(f'Whisper is needed for your own recording and could not load: {e}')
        print(f'Whisper unavailable ({type(e).__name__}); spreading words inside the exact line times instead')
        return inline_fallback(P, S)
    if a.audio:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.audio, '-ac', '1', '-ar', '24000', str(P / 'data/narration.wav')], check=True)
    try:   # decode with ffmpeg ourselves (avoids PyAV version problems), 16 kHz mono float32
        import numpy as np
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(P / 'data/narration.wav'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        segs, _ = model.transcribe(np.frombuffer(raw, dtype=np.float32), word_timestamps=True, vad_filter=False, language=code)
        heard = [(c, w.start + 0.04, w.end) for s in segs for w in s.words for c in tokens(w.word)]   # CJK: one entry per character   # Whisper starts run a little early
    except Exception as e:
        if a.audio or not (P / 'data/lines.json').exists():
            raise SystemExit(f'Whisper could not transcribe the recording: {e}')
        print(f'Whisper failed ({type(e).__name__}: {e}); spreading words inside the exact line times instead')
        return inline_fallback(P, S)
    toks = [(w, i) for i, ln in enumerate(S['lines']) for w in tokens(ln['text'])]
    dur_audio = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(P / 'data/narration.wav')], capture_output=True, text=True).stdout)
    own = a.audio or not (P / 'data/lines.json').exists()
    if own:   # no line times yet: match the whole recording at once
        times = align([w for w, _ in toks], heard, 0.0, dur_audio)
        words = [{'w': w, 'line': i, 's': round(s, 3), 'e': round(e, 3)} for (w, i), (s, e) in zip(toks, times)]
    else:   # the TTS line times are exact: match each line only against what was heard inside it, so a word can't
        # latch onto a look-alike in another line (Hindi spellings differ from Whisper's, 2026-11-26)
        L = json.loads((P / 'data/lines.json').read_text())['lines']; words = []; spreadn = 0
        for i, ln in enumerate(S['lines']):
            lo, hi = L[i]['start'], L[i]['end']; tk = tokens(ln['text'])
            near = [h for h in heard if lo - 0.15 <= (h[1] + h[2]) / 2 <= hi + 0.15]
            ws = [{'w': w, 'line': i, 's': round(s, 3), 'e': round(e, 3)} for w, (s, e) in zip(tk, align(tk, near, lo, hi))]
            for w in ws: w['s'] = round(min(max(w['s'], lo), hi), 3); w['e'] = round(min(max(w['e'], w['s']), hi), 3)
            if collapsed(ws, lo, hi): ws = spread(tk, i, lo, hi); spreadn += 1
            words += ws
        if spreadn: print(f'  {spreadn} line(s) Whisper could not place: their words were spread by length inside the line')
    if own:
        lines = []
        for i, ln in enumerate(S['lines']):
            ws = [w for w in words if w['line'] == i]; lines.append({'i': i, 'text': ln['text'], 'start': ws[0]['s'], 'end': ws[-1]['e']})
        (P / 'data/lines.json').write_text(json.dumps({'duration': round(dur_audio, 3), 'lang': code, 'lines': lines}, indent=1, ensure_ascii=False))
    how = force_align(P, S, words, code)
    (P / 'data/words.json').write_text(json.dumps(words, indent=1, ensure_ascii=False))
    (P / 'data/words.txt').write_text('\n'.join(f"{w['s']:7.2f} {w['e']:7.2f}  L{w['line']:<2d} {w['w']}" for w in words))
    print(f'data/words.json: {len(words)} words (Whisper {mname}, {code}, heard {len(heard)}; {how})')


if __name__ == '__main__':
    main()
