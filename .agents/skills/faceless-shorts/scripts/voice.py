"""Narration for $0 on this computer: Kokoro-82M text-to-speech (Apache-2.0) via kokoro-onnx. No account, no API.

  scripts/py scripts/voice.py <project>          script.json -> data/narration.wav + data/lines.json (exact line times)
  scripts/py scripts/voice.py --list             voices that narrate well
  scripts/py scripts/voice.py --download         only fetch the model files (~340 MB, once)

script.json: { "voice": "am_michael", "speed": 1.05, "lead": 0.45, "outro": 0.9, "gap": 0.32,
               "lines": [ { "text": "What if you swallow gum?", "caps": "...", "gap": 0.3 }, ... ] }
One line = one CUT, not one sentence: a sentence can run across several lines ("It slides down your throat and lands
in your stomach," / "where acid gets to work on it."). Lines are grouped into whole sentences and each sentence is
spoken in ONE pass, so the intonation flows naturally; then every cut inside a sentence is found in the audio (snapped
to the nearest pause, else placed by length). "gap" (on a sentence's last line) = the pause after that sentence.
Write numbers the way they're SAID. Then run words.py for the word timings.
Re-runs are cheap: sentences are cached in data/voice-cache/, so after editing a few lines only those are spoken again.

Languages: the voice's first letter picks the language (a/b English US/UK, e Spanish, f French, h Hindi, i Italian,
p Brazilian Portuguese, j Japanese, z Mandarin), or set "lang" in script.json. `--list` shows every voice by language.
Sentences end at . ? ! and also । (Hindi) and 。？！ (Chinese/Japanese).

Emotion: "engine": "emotion" uses Chatterbox (MIT, local; ~/.faceless-shorts/venv-emotion, set up by setup.sh --emotion)
instead of Kokoro. Each sentence can carry "emotion" on its first line: calm · neutral · warm · excited · dramatic ·
intense, or a number 0.25-2 (script-level "emotion" is the default). "voice_ref": "my_voice.wav" (5-15 s of clean
speech: the user's own voice, with their permission) clones that voice; "voice_ref": "kokoro:am_michael" uses a Kokoro
voice as the reference; without one, Chatterbox's built-in voice speaks. 23 languages ("lang": en, hi, es, fr, de, ...).
It's much slower than Kokoro (~6-10x real time on an Apple-silicon GPU: a 40 s narration takes ~5 min) and a little
random: "seed" keeps takes repeatable.
"""
import argparse, hashlib, json, os, re, sys, urllib.request
from pathlib import Path
import numpy as np
from scipy.io import wavfile

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
KDIR = HOME / 'kokoro'
FILES = {
    'kokoro-v1.0.onnx': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx',
    'voices-v1.0.bin': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
}
GOOD = {
    'am_michael': 'US male, steady explainer (default)', 'am_puck': 'US male, lively, playful', 'am_fenrir': 'US male, deeper',
    'am_onyx': 'US male, low', 'af_heart': 'US female, warm (best overall)', 'af_bella': 'US female, bright',
    'af_nicole': 'US female, soft and close', 'bm_george': 'UK male, documentary', 'bm_fable': 'UK male, storyteller',
    'bf_emma': 'UK female, calm',
    'ef_dora': 'Spanish female', 'em_alex': 'Spanish male', 'ff_siwis': 'French female',
    'hf_alpha': 'Hindi female', 'hf_beta': 'Hindi female, softer', 'hm_omega': 'Hindi male', 'hm_psi': 'Hindi male, lighter',
    'if_sara': 'Italian female', 'im_nicola': 'Italian male', 'pf_dora': 'Portuguese (BR) female', 'pm_alex': 'Portuguese (BR) male',
    'jf_alpha': 'Japanese female', 'jm_kumo': 'Japanese male', 'zf_xiaoxiao': 'Mandarin female', 'zm_yunxi': 'Mandarin male',
}
# Kokoro voice prefix -> espeak language; the same letters name the language for script.json "lang"
LANGS = {'a': 'en-us', 'b': 'en-gb', 'e': 'es', 'f': 'fr-fr', 'h': 'hi', 'i': 'it', 'p': 'pt-br', 'j': 'ja', 'z': 'cmn'}
SENT_END = r'[.?!।。？！]["\')”」]*$'
SR = 24000
EMOTION = {'calm': 0.3, 'neutral': 0.5, 'warm': 0.6, 'excited': 0.85, 'dramatic': 1.1, 'intense': 1.4}
EMO_PY = HOME / 'venv-emotion' / 'bin' / 'python'


def ensure_models():
    KDIR.mkdir(parents=True, exist_ok=True)
    for name, url in FILES.items():
        p = KDIR / name
        if p.exists() and p.stat().st_size > 1_000_000: continue
        print(f'downloading {name} (once)...', flush=True)
        tmp = p.with_suffix('.part'); urllib.request.urlretrieve(url, tmp); tmp.rename(p)


def trim(x, thr=0.008):
    """cut leading/trailing silence so line start/end times are exact"""
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    a = max(0, idx[0] - int(0.01 * SR)); b = min(len(x), idx[-1] + int(0.03 * SR)); return x[a:b]


NUM_WORDS = set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen '
                'eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion '
                'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth '
                'sixteenth seventeenth eighteenth nineteenth twentieth thirtieth'.split())


def take_checker(code):
    """hear(x) -> [[word, start, end]] via take_check.py in the main venv (Whisper lives there); None if unavailable"""
    import subprocess, tempfile
    py = HOME / 'venv' / 'bin' / 'python'
    if not py.exists(): return None
    proc = subprocess.Popen([str(py), '-I', str(Path(__file__).with_name('take_check.py'))], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    tmp = Path(tempfile.mkdtemp()) / 'take.wav'
    def hear(x):
        wavfile.write(tmp, SR, (x / (np.abs(x).max() + 1e-9) * 0.9 * 32767).astype(np.int16))
        proc.stdin.write(json.dumps({'wav': str(tmp), 'lang': code}) + '\n'); proc.stdin.flush()
        return json.loads(proc.stdout.readline())
    return hear


def norm(s):
    return re.sub(r'[^\w]', '', s.lower())


def collapse(toks):
    """Whisper writes "twenty five million dollars" as "$25 million": a run of number words or digits becomes one "#"
    token, and currency words are dropped. toks: [(normalised word, start, end)]; the script and the heard words are
    collapsed the same way before they are compared (clean_take here, qa_voice.py)."""
    isnum = lambda w: w in NUM_WORDS - {'million', 'billion'} or w[:1].isdigit()   # "12th", "25"
    out = []
    for w, s, e in toks:
        if w in ('dollar', 'dollars', 'cent', 'cents', 'percent'): continue   # Whisper writes $0.59 / 65%
        # "two hundred AND ninety seven", "eleven POINT seven": joiners inside a spoken number belong to it (Whisper
        # writes 297 / 11.7). Both sides collapse the same way, so absorbing is safe.
        if w in ('and', 'point') and out and out[-1][0] == '#': out[-1] = ('#', out[-1][1], e); continue
        if isnum(w):
            if out and out[-1][0] == '#': out[-1] = ('#', out[-1][1], e); continue
            w = '#'
        out.append((w, s, e))
    return out


def clean_take(x, text, heard):
    """The emotion engine sometimes repeats a phrase or adds a stray word after the sentence, and the old fixed-threshold
    trim then chopped that junk mid-sound. Cut the take from just before its first word to just after the first point
    where the sentence's last words are heard, with short fades. None = first or last words missing (retake)."""
    exp = [w for w, _, _ in collapse([(norm(w), 0, 0) for w in text.split() if norm(w)])]
    hw = collapse([(norm(w), s, e) for w, s, e in heard if norm(w)])
    if not exp or not hw: return None
    same = lambda e, h: h == e or (len(e) >= 5 and h[:4] == e[:4])
    # Whisper may split a name ("JPMorgan" -> "J", "P", "Morgan"): also try the first few heard pieces joined
    joined = ''.join(h[0] for h in hw[:3])
    if not (any(same(exp[0], h[0]) for h in hw[:2]) or joined.startswith(exp[0])): return None
    k = min(3, len(exp)); tail = exp[-k:]
    for i in range(max(0, len(exp) - k - 4), len(hw) - k + 1):
        if all(same(tail[j], hw[i + j][0]) for j in range(k)):
            first = next((h for h in hw[:2] if same(exp[0], h[0])), hw[0])
            # a sentence ending in "dollars" was matched without that word (Whisper writes "$800"): keep room to say it
            tail_pad = 0.5 if norm(text.split()[-1]) in ('dollar', 'dollars') else 0.12
            a = max(0, int((first[1] - 0.08) * SR)); b = min(len(x), int((hw[i + k - 1][2] + tail_pad) * SR))
            y = x[a:b].copy(); fi, fo = int(0.015 * SR), int(0.07 * SR)
            y[:fi] *= np.linspace(0, 1, fi); y[-fo:] *= np.linspace(1, 0, fo)
            return y
    return None


def silences(x, thr=0.012, min_len=0.06):
    """pauses inside speech: [(start_s, end_s)] where the 10 ms RMS stays under thr for >= min_len"""
    hop = int(0.01 * SR); n = len(x) // hop
    rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1)); quiet = rms < thr * np.abs(x).max()
    out, st = [], None
    for f, q in enumerate(quiet):
        if q and st is None: st = f
        if (not q or f == n - 1) and st is not None:
            if (f - st) * 0.01 >= min_len: out.append((st * 0.01, f * 0.01))
            st = None
    return out


class VoiceCache:
    """data/voice-cache/: every spoken sentence (audio) and every measured line (its length), keyed by voice, speed,
    language and text. A re-run after an edit speaks only what changed; the audio is stored exactly as Kokoro made it
    (same dtype), so the narration is bit-identical to an uncached run. Entries this run didn't use are deleted."""
    def __init__(self, P):
        self.dir = P / 'data' / 'voice-cache'; self.dir.mkdir(parents=True, exist_ok=True)
        self.lens_file = self.dir / 'line-lengths.json'
        self.lens = json.loads(self.lens_file.read_text()) if self.lens_file.exists() else {}
        self.used, self.hits, self.made = set(), 0, 0

    @staticmethod
    def key(*parts): return hashlib.sha1(json.dumps(parts, ensure_ascii=False).encode('utf-8')).hexdigest()[:20]

    def audio(self, key, make):
        f = self.dir / f'{key}.npy'; self.used.add(f.name)
        if f.exists(): self.hits += 1; return np.load(f).astype(np.float64)
        x = make(); self.made += 1; np.save(f, x); return x.astype(np.float64)

    def length(self, key, make):
        self.used.add(key)
        if key not in self.lens: self.lens[key] = int(make()); self.made += 1
        else: self.hits += 1
        return self.lens[key]

    def finish(self):
        for f in self.dir.glob('*.npy'):
            if f.name not in self.used: f.unlink()
        self.lens_file.write_text(json.dumps({k: v for k, v in self.lens.items() if k in self.used}))
        return f'voice cache: {self.made} spoken, {self.hits} reused'


def kokoro_engine(P, voice, speed, lang):
    """Kokoro → say(text) audio and length(text) samples, both through the cache. The model loads only on a miss."""
    cache, model = VoiceCache(P), []
    def raw(text):
        if not model:
            from kokoro_onnx import Kokoro
            model.append(Kokoro(str(KDIR / 'kokoro-v1.0.onnx'), str(KDIR / 'voices-v1.0.bin')))
        x = np.asarray(model[0].create(text, voice=voice, speed=speed, lang=lang)[0])
        return trim(x.astype(np.float64)).astype(x.dtype)     # trim on float64 as before; keep Kokoro's dtype for storage
    say = lambda text, emo=None: cache.audio(cache.key('audio', voice, speed, lang, text), lambda: raw(text))
    length = lambda text: cache.length(cache.key('len', voice, speed, lang, text), lambda: len(raw(text)))
    return say, length, cache


def tempo(x, speed):
    """speed up / slow down without changing the pitch (ffmpeg atempo)"""
    import subprocess
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={speed}', '-f', 'f32le', '-'],
                         input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def emotion_engine(P, S, lang, voice, speed):
    """Chatterbox (multilingual) → say(text, emotion). Runs in its own environment: re-launches this script there."""
    try:
        import torch
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    except ImportError:
        # compare environments, not interpreters: both venvs can symlink to the same python binary
        if EMO_PY.exists() and Path(sys.prefix).resolve() != EMO_PY.parent.parent.resolve():
            os.execv(str(EMO_PY), [str(EMO_PY), '-I', __file__, *sys.argv[1:]])
        raise SystemExit('the emotion engine is not installed: run  bash scripts/setup.sh --emotion')
    dev = 'mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu'
    # the checkpoints were saved on CUDA: load every tensor on the CPU first (from_local then moves the model to dev)
    _load = torch.load; torch.load = lambda *x, **k: _load(*x, **{**k, 'map_location': k.get('map_location') or 'cpu'})
    # the model and the take checker load on the first sentence that is not in data/voice-cache/
    cache, state = VoiceCache(P), {}
    def model():
        if 'm' not in state:
            torch.manual_seed(int(S.get('seed', 7)))
            state['m'] = ChatterboxMultilingualTTS.from_pretrained(device=torch.device(dev)); state['hear'] = take_checker(code)
        return state['m'], state['hear']
    ref = S.get('voice_ref')
    if ref and ref.startswith('kokoro:'):                 # a Kokoro voice as the timbre reference
        from kokoro_onnx import Kokoro
        ensure_models(); kv = ref.split(':', 1)[1]; k = Kokoro(str(KDIR / 'kokoro-v1.0.onnx'), str(KDIR / 'voices-v1.0.bin'))
        sample = ' '.join(ln['text'] for ln in S['lines'])[:400]
        w, sr = k.create(sample, voice=kv, lang=LANGS.get(kv[0], 'en-us')); ref = str(P / 'data' / 'voice_ref.wav'); (P / 'data').mkdir(exist_ok=True)
        wavfile.write(ref, sr, (np.asarray(w) * 32767).astype(np.int16))
    elif ref: ref = str((P / ref).resolve())
    code = lang.split('-')[0].replace('cmn', 'zh')
    level = lambda e: float(EMOTION.get(e, e)) if e is not None else float(EMOTION.get(S.get('emotion', 'neutral'), S.get('emotion', 0.5)))
    # check every emotion before the first take: a bad name used to stop the run after minutes of finished lines
    bad = sorted({str(e) for e in [S.get('emotion')] + [ln.get('emotion') for ln in S['lines']]
                  if e is not None and e not in EMOTION and not isinstance(e, (int, float))})
    if bad: sys.exit(f'unknown "emotion" {", ".join(bad)}: use one of {", ".join(EMOTION)} or a number')
    def speak(text, ex):
        m, hear = model()
        for attempt in range(4):
            w = m.generate(text, language_id=code, audio_prompt_path=ref, exaggeration=ex, cfg_weight=0.3 if ex >= 0.8 else 0.5)
            x = w.squeeze(0).cpu().numpy().astype(np.float64)
            if m.sr != SR: from scipy.signal import resample_poly; x = resample_poly(x, SR, m.sr)
            if not hear: return trim(x)
            cut = clean_take(x, text, hear(x))
            if cut is not None: return cut
            print(f'   retake {attempt + 1}: "{text[:50]}" (first or last word missing)', flush=True)
        print(f'   WARNING: no clean take for "{text[:60]}"; listen to it', flush=True)
        return trim(x)
    def say(text, emo=None):
        ex = level(emo)
        # the take is cached at natural speed (key speed 1.0, as before), and "speed" is applied after, so changing the
        # pace re-uses every take instead of re-speaking the whole script
        x = cache.audio(cache.key('emotion', text, ex, S.get('seed', 7), S.get('voice_ref'), 1.0, code), lambda: speak(text, ex))
        return tempo(x, speed) if speed != 1.0 else x
    return say, cache, f"emotion engine ({S.get('emotion', 'neutral')}, {code}{', voice ' + S['voice_ref'] if S.get('voice_ref') else ''}) on {dev}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project', nargs='?'); ap.add_argument('--list', action='store_true'); ap.add_argument('--download', action='store_true')
    ap.add_argument('--voice'); ap.add_argument('--speed', type=float)
    a = ap.parse_args()
    if sys.platform == 'darwin':   # a long run must not stall when the Mac sleeps (a 2-hour stall on 2026-11-19); ends with this process
        import subprocess; subprocess.Popen(['caffeinate', '-i', '-s', '-w', str(os.getpid())], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if a.list:
        for k, v in GOOD.items(): print(f'{k:12s} {v}')
        return
    ensure_models()
    if a.download: return
    if not a.project: ap.error('project folder missing')
    P = Path(a.project); S = json.loads((P / 'script.json').read_text())
    voice = a.voice or S.get('voice', 'am_michael'); speed = a.speed or S.get('speed', 1.0)
    lang = S.get('lang') or LANGS.get(voice[0], 'en-us')
    if S.get('engine') == 'emotion':
        say, cache, label = emotion_engine(P, S, lang, voice, speed)
    else:
        say, length, cache = kokoro_engine(P, voice, speed, lang)
        label = f'{voice} x{speed}'
    # group the lines into whole sentences (a line ending in . ? ! closes one; "break": true forces a close)
    groups, cur = [], []
    for i, ln in enumerate(S['lines']):
        cur.append(i)
        if re.search(SENT_END, ln['text'].strip()) or ln.get('break') or i == len(S['lines']) - 1: groups.append(cur); cur = []
    out = [np.zeros(int(S.get('lead', 0.4) * SR))]; t = len(out[0]) / SR; lines = [None] * len(S['lines'])
    for g in groups:
        x = say(' '.join(S['lines'][i]['text'] for i in g), S['lines'][g[0]].get('emotion'))
        cuts = [0.0]
        if len(g) > 1:                                    # find each cut inside the sentence
            # Kokoro is fast and steady, so each line's own length is measured; the emotion engine is slow and varies
            # take to take, so it estimates by characters instead
            lens = np.array([length(S['lines'][i]['text']) if S.get('engine') != 'emotion' else len(S['lines'][i]['text']) for i in g], dtype=float)
            pauses = silences(x)
            for c in np.cumsum(lens)[:-1] / lens.sum() * len(x) / SR:
                near = [p for p in pauses if abs((p[0] + p[1]) / 2 - c) < 0.4]
                if near: p = min(near, key=lambda p: abs((p[0] + p[1]) / 2 - c)); cuts.append((p[0], p[1]))
                else: cuts.append((c, c))
        n = len(x) / SR
        for j, i in enumerate(g):
            a = 0.0 if j == 0 else cuts[j][1]; b = n if j == len(g) - 1 else cuts[j + 1][0]
            lines[i] = {'i': i, 'text': S['lines'][i]['text'], 'start': round(t + a, 3), 'end': round(t + b, 3)}
            print(f'{i:2d} {lines[i]["start"]:6.2f}-{lines[i]["end"]:6.2f}  {S["lines"][i]["text"]}', flush=True)
        gap = np.zeros(int(float(S['lines'][g[-1]].get('gap', S.get('gap', 0.3))) * SR))
        out += [x, gap]; t += (len(x) + len(gap)) / SR
    outro = np.zeros(int(float(S.get('outro', 0.9)) * SR)); out.append(outro)
    y = np.concatenate(out); y = y / (np.abs(y).max() + 1e-9) * 0.9
    (P / 'data').mkdir(exist_ok=True)
    wavfile.write(P / 'data/narration.wav', SR, (y * 32767).astype(np.int16))
    dur = len(y) / SR
    (P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'voice': voice, 'speed': speed, 'lang': lang, 'lines': lines}, indent=1, ensure_ascii=False))
    print(cache.finish())
    print(f'data/narration.wav ({dur:.2f} s, {label}) + data/lines.json. Next: words.py')


if __name__ == '__main__':
    main()
