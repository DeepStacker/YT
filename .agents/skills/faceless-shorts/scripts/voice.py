"""Narration for $0 on this computer: Kokoro-82M text-to-speech (Apache-2.0) via kokoro-onnx. No account, no API.

  scripts/py scripts/voice.py <project>          script.json -> data/narration.wav + data/lines.json (exact line times)
  scripts/py scripts/voice.py --list             voices that narrate well
  scripts/py scripts/voice.py --download         only fetch the model files (~340 MB, once)

script.json: { "voice": "am_michael", "speed": 1.05, "lead": 0.45, "outro": 0.9, "gap": 0.32,
               "lines": [ { "text": "What if you swallow gum?", "caps": "...", "gap": 0.3 }, ... ] }
One line = one CUT, not one sentence: a sentence can run across several lines ("It slides down your throat and lands
in your stomach," / "where acid gets to work on it."). Lines are grouped into whole sentences and each sentence is
spoken in ONE pass, so the intonation flows naturally; then every cut inside a sentence is found in the audio (Kokoro:
by each line's measured length, snapped to the nearest pause; the slow engines: where Whisper hears the line's first
word, heard_cuts(), else by characters). "gap" (on a sentence's last line) = the pause after that sentence. "max_pause" (seconds, e.g. 0.22) shortens every pause inside a take to
at most that, for wall-to-wall Shorts narration.
Write numbers the way they're SAID. Then run words.py for the word timings.
Re-runs are cheap: sentences are cached in data/voice-cache/, so after editing a few lines only those are spoken again.

Languages: the voice's first letter picks the language (a/b English US/UK, e Spanish, f French, h Hindi, i Italian,
p Brazilian Portuguese, j Japanese, z Mandarin), or set "lang" in script.json. `--list` shows every voice by language.
Sentences end at . ? ! and also । (Hindi) and 。？！ (Chinese/Japanese).

Indic: "engine": "indic" (the Hindi channel since 2026-12-15) speaks with AI4Bharat IndicF5 (MIT, local, CPU;
~/.faceless-shorts/venv-indicf5, setup.sh --indic), cloning a native speaker from a "voice_ref" folder of mood clips plus
refs.json, the exact words each clip says (default: the owner's voice, ~/.faceless-shorts/voices/owner/hi). Same "emotion",
"take", "seed" and "speed" as below. About 5-7x real time on the CPU: a 50 s Short takes about 5 minutes.

Emotion: "engine": "emotion" uses Chatterbox (MIT, local; ~/.faceless-shorts/venv-emotion, set up by setup.sh --emotion)
instead of Kokoro. Each sentence can carry "emotion" on its first line: calm · neutral · warm · excited · dramatic ·
intense (and serious), or a number 0.25-2 (script-level "emotion" is the default). "voice_ref": "my_voice.wav" (5-15 s of clean
speech: the user's own voice, with their permission) clones that voice; a voice_ref FOLDER with calm/serious/warm/
surprise/urgent.wav picks, per sentence, the clip whose delivery matches its emotion (the Hindi narrator, 2026-11-27); "take": 2 (3, ...) on a
sentence's first line re-speaks just that sentence as a fresh take when VOICE OK flags a blurred word; "voice_ref": "kokoro:am_michael" uses a Kokoro
voice as the reference; without one, Chatterbox's built-in voice speaks. 23 languages ("lang": en, hi, es, fr, de, ...).
It's much slower than Kokoro (~6-10x real time on an Apple-silicon GPU: a 40 s narration takes ~5 min) and a little
random: "seed" keeps takes repeatable. It is told "ay eye", "G T A" etc. for words it misreads (SAY below; takes are still checked against the
written words), and a
video's own "say": {"word": "spelling"} map; only the speech changes.

Clone (owner's decision, 2026-11-22: the owner's own voice, "B4"): "engine": "clone", "clone": "owner" speaks every sentence in
a cloned voice with Qwen3-TTS Base (Apache-2.0, MLX; ~/.faceless-shorts/venv-clone, set up by setup.sh --clone) from the
profile ~/.faceless-shorts/voices/<name>/ (ref.wav: clean speech, profile.json: its exact transcript, model, languages;
kept out of the repo). English and 9 other languages, not Hindi (use Kokoro or the emotion engine there). About 1x real
time on the M4 Pro. Takes are cached at natural speed and "speed" is applied after, as with the emotion engine.

Directed voice (2026-12-06): "engine": "qwen", "voice": "aiden" | "ryan" speaks with Qwen3-TTS CustomVoice (Apache-2.0, MLX,
the clone engine's environment), English only, ~2x real time. Each pass takes an acting note: the first line's "tone" in
plain words ("building suspense, slower"), else its "emotion" mapped by TONE; "take": 2 asks for a fresh take.
Flow (2026-12-06): "flow": true speaks a whole thought (several sentences) in one pass; the pass ends at a line that sets
its own "gap" (or "break"), so give the last line of every thought a "gap" (0.1 tight, 0.5 before a reveal).

Speakers (2026-11-30): a conversation with two voices. script.json "speakers": { "china": { "voice": "hf_alpha", "speed": 1.0 } }
and "speaker": "china" on a line speak that line's sentence in that Kokoro voice (any language Kokoro has); lines without a
"speaker", or whose speaker has no "voice", use the script's own engine (e.g. the Hindi narrator on the emotion engine). A
change of speaker always starts a new sentence; data/lines.json keeps each line's "speaker" for the shots and qa_voice.py.

Finish: "voice_fx": "premium" (any engine) runs the whole narration through Resemble Enhance (MIT; restores the clarity a
laptop microphone loses; ~/.faceless-shorts/venv-enhance) and a broadcast chain (low cut, de-mud, presence, air, de-esser,
gentle compression). Lengths do not change, so line times stay exact. "voice_fx": "broadcast" skips the AI step.
"""
import argparse, hashlib, json, os, re, sys, unicodedata, urllib.request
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
EMOTION = {'calm': 0.3, 'serious': 0.4, 'neutral': 0.5, 'warm': 0.6, 'excited': 0.85, 'dramatic': 1.1, 'intense': 1.4}
# a voice_ref FOLDER holds one clip per mood (calm/serious/warm/surprise/urgent.wav); each sentence takes the clip whose
# delivery matches its emotion, because the clone copies the reference's tone as well as its timbre (2026-11-27)
MOOD_CLIP = {'calm': 'calm', 'serious': 'serious', 'surprise': 'surprise', 'urgent': 'urgent', 'talk': 'talk', 'neutral': 'calm', 'warm': 'warm', 'excited': 'surprise', 'dramatic': 'surprise', 'intense': 'urgent'}
RESTART_EVERY = 20  # emotion engine: generations per process before it restarts itself (MPS memory creep, 2026-12-10)
VENV_PY = ('Scripts', 'python.exe') if os.name == 'nt' else ('bin', 'python')  # Windows venvs keep python in Scripts/
EMO_PY = HOME.joinpath('venv-emotion', *VENV_PY)
INDIC_PY = HOME.joinpath('venv-indicf5', *VENV_PY)
CLONE_PY = HOME.joinpath('venv-clone', *VENV_PY)
ENH_PY = HOME / 'venv-enhance' / 'bin'
# What the emotion engine is told to say, when the written form reads wrong: it said "AI" as "eye" and "ChatGPT" as
# "Chajpee" (Nvidia and AI Shorts, 2026-11-20). Only the speech changes; captions, cues and the transcript keep the text.
# script.json "say": {"CoreWeave": "Core Weave"} adds a video's own spellings (whole words, case-sensitive).
# Dotted forms ("A.I.") still came out as "ASI" or "Tidus MSC", so the speech uses spaced letters or sounds.
SAY = {'ChatGPT': 'Chat G P T', 'OpenAI': 'Open ay eye', 'AI': 'ay eye', 'TSMC': 'T S M C', 'GTA': 'G T A', 'GPUs': 'G P Us',
       'GPU': 'G P U', 'AMD': 'A M D', 'OneDrive': 'One Drive'}


def spoken(text, S, base=True):
    """the text as it should be pronounced. base=False (Kokoro) uses only the video's own "say" map: Kokoro reads most
    abbreviations well, but not every name (it said "Asmel" for ASML and "Y" for Wei, tsmc 2026-11-21)"""
    for word, say in {**(SAY if base else {}), **S.get('say', {})}.items():
        text = re.sub(rf'(?<![\w.]){re.escape(word)}(?![\w])', say, text)
    return text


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
                'sixteenth seventeenth eighteenth nineteenth twentieth thirtieth '
                # decades: Whisper writes "the nineteen eighties" as "the 1980s" (2026-11-30, Statue of Liberty Short)
                'twenties thirties forties fifties sixties seventies eighties nineties'.split())


def take_checker(code, model=None):
    """hear(x) -> [[word, start, end]] via take_check.py in the main venv (Whisper lives there); None if unavailable.
    model: a Whisper model name; take_check.py's default (small) is quick enough for every take's first/last word"""
    import subprocess, tempfile
    py = HOME / 'venv' / 'bin' / 'python'
    if not py.exists(): return None
    proc = subprocess.Popen([str(py), '-I', str(Path(__file__).with_name('take_check.py'))], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    tmp = Path(tempfile.mkdtemp()) / 'take.wav'
    def hear(x):
        wavfile.write(tmp, SR, (x / (np.abs(x).max() + 1e-9) * 0.9 * 32767).astype(np.int16))
        proc.stdin.write(json.dumps({'wav': str(tmp), 'lang': code, **({'model': model} if model else {})}) + '\n'); proc.stdin.flush()
        return json.loads(proc.stdout.readline())
    return hear


def norm(s):
    # Python's \w leaves out Indic vowel signs (matras are combining marks), so a plain [^\w] turned "बत्तीस" into the
    # skeleton "बततस" and every Hindi line failed the voice check (2026-11-22, first Hindi Short). Keep Devanagari marks,
    # then fold the spellings Whisper swaps freely: nukta, anusvara/chandrabindu, ष/श, long/short ई and ऊ, the danda.
    s = unicodedata.normalize('NFD', s.lower()).translate(DEVA_FOLD)
    return re.sub(r'[^\wऀ-ॿ]', '', s)


DEVA_FOLD = str.maketrans({'़': None, 'ँ': None, 'ं': None, '।': None, '॥': None, 'ष': 'श', 'ी': 'ि', 'ू': 'ु'})
# Hindi number words: Whisper writes them as digits ("सोलह" -> "16"), so they collapse to "#" like English ones
NUM_WORDS |= {norm(w) for w in ('एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस '
    'इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस '
    'उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरेपन चौवन '
    'पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरेसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर '
    'तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी '
    'नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ हज़ार लाख करोड़ डेढ़ ढाई साढ़े सवा पौने').split()}
CURRENCY = {'dollar', 'dollars', 'cent', 'cents', 'percent'} | {norm(w) for w in 'डॉलर रुपये रुपए रुपया प्रतिशत परसेंट'.split()}


def collapse(toks):
    """Whisper writes "twenty five million dollars" as "$25 million": a run of number words or digits becomes one "#"
    token, and currency words are dropped. toks: [(normalised word, start, end)]; the script and the heard words are
    collapsed the same way before they are compared (clean_take here, qa_voice.py)."""
    isnum = lambda w: w in NUM_WORDS - {'million', 'billion'} or w[:1].isdigit()   # "12th", "25"
    out = []
    for w, s, e in toks:
        if w in CURRENCY: continue   # Whisper writes $0.59 / 65% / ₹50,000
        # "two hundred AND ninety seven", "eleven POINT seven": joiners inside a spoken number belong to it (Whisper
        # writes 297 / 11.7). Both sides collapse the same way, so absorbing is safe.
        if w in ('and', 'point', 'a', 'half') and out and out[-1][0] == '#': out[-1] = ('#', out[-1][1], e); continue   # "twenty two and a half" = 22.5
        if isnum(w):
            if out and out[-1][0] == '#': out[-1] = ('#', out[-1][1], e); continue
            w = '#'
        out.append((w, s, e))
    return out


def clean_take(x, text, heard, loose=False):
    """The emotion engine sometimes repeats a phrase or adds a stray word after the sentence, and the old fixed-threshold
    trim then chopped that junk mid-sound. Cut the take from just before its first word to just after the first point
    where the sentence's last words are heard, with short fades. None = first or last words missing (retake)."""
    dash = lambda t: re.sub(r'[-–—]', ' ', t).split()   # Whisper joins words across a dash ("belief—that")
    exp = [w for w, _, _ in collapse([(norm(w), 0, 0) for w in dash(text) if norm(w)])]
    hw = collapse([(norm(p), s, e) for w, s, e in heard for p in dash(w) if norm(p)])
    if not exp or not hw: return None
    same = lambda e, h: h == e or (len(e) >= 5 and h[:4] == e[:4])
    if loose:   # Hindi: Whisper writes पानि for पानी, चेदो for छेदों, है for हैं (IndicF5 takes, 2026-12-15)
        from difflib import SequenceMatcher
        strict = same; same = lambda e, h: strict(e, h) or SequenceMatcher(None, e, h).ratio() >= 0.6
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


def squeeze(x, cap):
    """shorten every pause inside a take to at most `cap` seconds: Kokoro and IndicF5 leave 0.3-1 s breaks at commas and
    between sentences, which kept voice share at 0.81-0.88 on the 19-20 Dec Shorts against the 0.9 target
    (docs/research/presentation-study.md); script.json "max_pause" turns it on"""
    keep, pos = [], 0
    for a, b in silences(x, min_len=cap + 0.02):
        a0, b0 = int((a + cap / 2) * SR), int((b - cap / 2) * SR)
        keep.append(x[pos:a0]); pos = b0
    keep.append(x[pos:])
    return np.concatenate(keep) if len(keep) > 1 else x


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


def kokoro_engine(P, voice, speed, lang, cache=None):
    """Kokoro → say(text) audio and length(text) samples, both through the cache. The model loads only on a miss.
    cache: share another engine's VoiceCache (a "speakers" voice next to the script's engine), since a cache deletes the
    entries its own run did not use"""
    cache, model = cache or VoiceCache(P), []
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
    elif ref: ref = str((P / Path(ref).expanduser()).resolve())   # "~/.faceless-shorts/..." is the documented owner-voice path
    def ref_for(emo):
        if not ref or not Path(ref).is_dir(): return ref
        return str(Path(ref) / f'{mood_clip(Path(ref), emo if emo is not None else S.get("emotion", "neutral"))}.wav')
    code = lang.split('-')[0].replace('cmn', 'zh')
    level = lambda e: float(EMOTION.get(e, e)) if e is not None else float(EMOTION.get(S.get('emotion', 'neutral'), S.get('emotion', 0.5)))
    # check every emotion before the first take: a bad name used to stop the run after minutes of finished lines
    bad = sorted({str(e) for e in [S.get('emotion')] + [ln.get('emotion') for ln in S['lines']]
                  if e is not None and e not in EMOTION and not isinstance(e, (int, float))})
    if bad: sys.exit(f'unknown "emotion" {", ".join(bad)}: use one of {", ".join(EMOTION)} or a number')
    def speak(text, ex, written, clip):
        m, hear = model()
        for attempt in range(4):
            w = m.generate(text, language_id=code, audio_prompt_path=clip, exaggeration=ex, cfg_weight=0.3 if ex >= 0.8 else 0.5)
            state['gens'] = state.get('gens', 0) + 1
            x = w.squeeze(0).cpu().numpy().astype(np.float64)
            # hand the take's working memory back after every take: on MPS the cache grew to 18 GB over a 2-minute Hindi
            # script and pushed the Mac into swap (2026-12-03); the audio is unchanged
            if dev == 'mps': torch.mps.empty_cache()
            if m.sr != SR: from scipy.signal import resample_poly; x = resample_poly(x, SR, m.sr)
            if not hear: return trim(x)
            cut = clean_take(x, written, hear(x))   # Whisper writes "AI", not "ay eye": check against the script's words
            if cut is not None: return cut
            print(f'   retake {attempt + 1}: "{text[:50]}" (first or last word missing)', flush=True)
        print(f'   WARNING: no clean take for "{text[:60]}"; listen to it', flush=True)
        return trim(x)
    def say(text, emo=None, written=None, take=0):
        ex = level(emo)
        # the take is cached at natural speed (key speed 1.0, as before), and "speed" is applied after, so changing the
        # pace re-uses every take instead of re-speaking the whole script
        clip = ref_for(emo)
        # "take": N on a sentence's first line asks for a fresh take of that sentence alone, without rewording it: the
        # engine varies take to take, and a number it blurred once ("साढ़े छह हज़ार") usually comes out clean in another
        # (2026-11-27). Take 0 keeps the old cache key, so existing takes are reused.
        key = cache.key('emotion', text, ex, S.get('seed', 7), S.get('voice_ref') if clip == ref else clip, 1.0, code, *([take] if take else []))
        def fresh():
            if take: torch.manual_seed(int(S.get('seed', 7)) * 1000 + int(take))
            return speak(text, ex, written or text, clip)
        x = cache.audio(key, fresh)
        # MPS memory creeps per process, outside the model: a 97-line Hindi script ran out after 23-35 takes three times
        # (2026-12-09/10, "other allocations" 25 GB), and neither empty_cache nor reloading the model gave it back.
        # Once this take is saved, a fresh process (same pid, so caffeinate keeps watching) resumes from the cache.
        if state.get('gens', 0) >= RESTART_EVERY:
            print(f'   restarting the voice process after {state["gens"]} generations (MPS memory)', flush=True)
            os.execv(sys.executable, [sys.executable, '-I', __file__, *sys.argv[1:]])
        return tempo(x, speed) if speed != 1.0 else x
    def release():   # free the model before the premium finish: Resemble Enhance needs the memory (2026-12-03: both held 29 GB)
        state.clear(); import gc; gc.collect()
        if dev == 'mps': torch.mps.empty_cache()
    say.release = release
    return say, cache, f"emotion engine ({S.get('emotion', 'neutral')}, {code}{', voice ' + S['voice_ref'] if S.get('voice_ref') else ''}) on {dev}"


def mood_clip(folder, e, have=None):
    """the clip name in a voice_ref folder for an emotion (a name or a number); calm when that mood's clip is missing"""
    name = MOOD_CLIP.get(e) if isinstance(e, str) else ('calm' if e < 0.45 else 'warm' if e < 0.7 else 'surprise' if e < 1.2 else 'urgent')
    ok = (folder / f'{name}.wav').exists() and (have is None or name in have)
    return name if ok else 'calm'


HINDI_LETTERS = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ए बी सी डी ई एफ़ जी एच आई जे के एल एम एन ओ पी क्यू आर एस टी यू वी डब्ल्यू एक्स वाई ज़ेड'.split()))


def indic_letters(text):
    """acronyms (2-5 capitals: AC, UPI, ATM) as Hindi letter names, the way people say them: "AC" → "एसी"""
    return re.sub(r'\b[A-Z]{2,5}\b', lambda m: ''.join(HINDI_LETTERS[c] for c in m.group()), text)


def indic_engine(P, S, lang, speed):
    """AI4Bharat IndicF5 (MIT, local, CPU) cloning a native speaker → say(text, emotion). The owner chose it with their own
    voice on 2026-12-15: our Chatterbox Hindi "feels like some foreigner is saying" (docs/decisions.md). It clones from a
    clip plus that clip's exact words, so the voice_ref folder carries refs.json {mood: text}. Own environment
    (~/.faceless-shorts/venv-indicf5, setup.sh --indic): re-launches this script there."""
    try:
        import torch
        from transformers import AutoModel
    except ImportError:
        if INDIC_PY.exists() and Path(sys.prefix).resolve() != INDIC_PY.parent.parent.resolve():
            os.execv(str(INDIC_PY), [str(INDIC_PY), '-I', __file__, *sys.argv[1:]])
        raise SystemExit('the indic engine is not installed: run  bash scripts/setup.sh --indic')
    ref = Path(S.get('voice_ref', '~/.faceless-shorts/voices/owner/hi')).expanduser()
    if not (ref / 'refs.json').exists(): raise SystemExit(f'{ref}/refs.json missing: {{"calm": "<the words calm.wav says>", ...}}')
    texts = {k: v for k, v in json.loads((ref / 'refs.json').read_text()).items() if not k.startswith('_')}
    code = lang.split('-')[0]; cache, state = VoiceCache(P), {}
    # IndicF5 knows only Indic letters: a Latin word came out silent in all 4 takes ("AC", 2026-12-15). Acronyms are spoken
    # as Hindi letter names; any other Latin word needs a Devanagari spelling in script.json "say", checked before any take
    latin = sorted({w for ln in S['lines'] for w in re.findall(r'[A-Za-z][A-Za-z\'-]*', indic_letters(spoken(ln['text'], S, base=False)))})
    if latin: sys.exit(f'the indic engine cannot read Latin letters: add "say" spellings for {", ".join(latin)} (e.g. "say": {{"{latin[0]}": "..."}})')
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'   # MPS 2.6x real time, CPU 6.2x (one sentence, 2026-12-15)
    def speak(text, written, mood, take):
        if 'm' not in state:
            state['m'] = AutoModel.from_pretrained('ai4bharat/IndicF5', trust_remote_code=True).to(dev); state['hear'] = take_checker(code, 'large-v3-turbo')
        m, hear = state['m'], state['hear']
        for attempt in range(4):
            torch.manual_seed(int(S.get('seed', 7)) * 100 + int(take) * 1000 + attempt)   # "take": N gives a fresh take
            a = m(text, ref_audio_path=str(ref / f'{mood}.wav'), ref_text=texts[mood])
            if dev == 'mps': torch.mps.empty_cache()
            x = (a.astype(np.float64) / 32768.0) if a.dtype == np.int16 else np.asarray(a, np.float64)
            from scipy.signal import resample_poly; x = resample_poly(x, SR, 24000)
            if not hear: return trim(x)
            # Whisper writes a spoken "एसी" as "AC": read its acronyms the same Hindi way before comparing
            cut = clean_take(x, written, [[indic_letters(w), a0, b0] for w, a0, b0 in hear(x)], loose=True)   # IndicF5 can drop opening words too
            if cut is not None: return cut
            print(f'   retake {attempt + 1}: "{text[:50]}" (first or last word missing)', flush=True)
        print(f'   WARNING: no clean take for "{text[:60]}"; listen to it', flush=True)
        return trim(x)
    def say(text, emo=None, written=None, take=0):
        text = indic_letters(text)
        mood = mood_clip(ref, emo if emo is not None else S.get('emotion', 'neutral'), texts)
        x = cache.audio(cache.key('indicf5', text, mood, str(ref), S.get('seed', 7), *([take] if take else [])),
                        lambda: speak(text, indic_letters(written or text), mood, take))
        return tempo(x, speed) if speed != 1.0 else x
    say.release = lambda: state.clear()
    return say, cache, f'indic engine (IndicF5, voice {ref}, {code})'


def clone_engine(P, S, lang, speed):
    """Qwen3-TTS Base voice clone → say(text). Runs in its own environment: re-launches this script there."""
    try:
        from mlx_audio.tts.utils import load_model
    except ImportError:
        if CLONE_PY.exists() and Path(sys.prefix).resolve() != CLONE_PY.parent.parent.resolve():
            os.execv(str(CLONE_PY), [str(CLONE_PY), '-I', __file__, *sys.argv[1:]])
        raise SystemExit('the clone engine is not installed: run  bash scripts/setup.sh --clone')
    name = S.get('clone', 'owner'); D = HOME / 'voices' / name
    if not (D / 'ref.wav').exists(): raise SystemExit(f'no voice profile {D}: ref.wav + profile.json (see voice.py "Clone")')
    prof = json.loads((D / 'profile.json').read_text()); code = lang.split('-')[0]
    if code not in prof.get('languages', ['en']): raise SystemExit(f'voice "{name}" is not set up for "{code}": use Kokoro or "engine": "emotion" for this language')
    LANG = {'en': 'English', 'zh': 'Chinese', 'ja': 'Japanese', 'ko': 'Korean', 'de': 'German', 'fr': 'French', 'ru': 'Russian', 'pt': 'Portuguese', 'es': 'Spanish', 'it': 'Italian'}
    cache, state = VoiceCache(P), {}
    def speak(text):
        if 'm' not in state: state['m'] = load_model(prof['model'])
        r = list(state['m'].generate(text=text, ref_audio=str(D / 'ref.wav'), ref_text=prof['ref_text'], lang_code=LANG.get(code, 'English').lower()))
        x = np.concatenate([np.asarray(c.audio, dtype=np.float64) for c in r]); sr = getattr(state['m'], 'sample_rate', SR)
        if sr != SR: from scipy.signal import resample_poly; x = resample_poly(x, SR, sr)
        return trim(x)
    def say(text, emo=None, written=None):
        x = cache.audio(cache.key('clone', name, prof['model'], text, 1.0, code), lambda: speak(text))
        return tempo(x, speed) if speed != 1.0 else x
    return say, cache, f'clone "{name}" ({prof["model"].split("/")[-1]}, {code})'


# Directed voice (2026-12-06): the owner found our narration "disconnected, not engaging". Measured on the gas pump Short,
# Kokoro kept every sentence within 8.6 semitones at one loudness; Qwen3-TTS CustomVoice, given an acting note per
# thought, moved 14.2 semitones and 16 dB like a storyteller (samples and numbers: docs/research/voice-engagement.md)
QWEN_VOICE_MODEL = 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit'
QWEN_VOICES = {'aiden': 'American male, sunny and clear', 'ryan': 'male, dynamic and punchy'}
TONE = {'calm': 'Calm and clear, unhurried.', 'serious': 'Serious and grounded, lower and slower.',
       'neutral': 'Warm, energetic storyteller explaining something cool, conversational.',
       'warm': 'Friendly and upbeat, inviting.', 'excited': 'Excited and surprised, like telling a friend something amazing.',
       'dramatic': 'Building suspense, slightly slower and lower.', 'intense': 'Punchy and urgent, strong emphasis.'}


def qwen_engine(P, S, lang, voice, speed):
    """Qwen3-TTS CustomVoice (Apache-2.0, MLX, local) → say(text, tone): a stock voice that takes an acting note per thought
    (a line's "tone" in plain words, else its "emotion" mapped by TONE; not "act", which is the 3D action plan). Same
    environment as the clone engine."""
    try:
        from mlx_audio.tts.utils import load_model
    except ImportError:
        if CLONE_PY.exists() and Path(sys.prefix).resolve() != CLONE_PY.parent.parent.resolve():
            os.execv(str(CLONE_PY), [str(CLONE_PY), '-I', __file__, *sys.argv[1:]])
        raise SystemExit('the qwen engine is not installed: run  bash scripts/setup.sh --clone')
    if voice not in QWEN_VOICES: raise SystemExit(f'"engine": "qwen" needs "voice" from {sorted(QWEN_VOICES)}, not "{voice}"')
    if lang.split('-')[0] != 'en': raise SystemExit('the qwen voices are set up for English only')
    cache, state = VoiceCache(P), {}
    def speak(text, note):
        if 'm' not in state: state['m'] = load_model(QWEN_VOICE_MODEL)
        r = state['m'].generate_custom_voice(text, speaker=voice, language='english', instruct=note, temperature=float(S.get('temperature', 0.7)))
        x = np.concatenate([np.asarray(c.audio, dtype=np.float64) for c in r]); sr = getattr(state['m'], 'sample_rate', SR)
        if sr != SR: from scipy.signal import resample_poly; x = resample_poly(x, SR, sr)
        return trim(x)
    def say(text, tone=None, written=None, take=0):
        note = TONE.get(tone, tone) if tone else TONE['neutral']
        # cached at natural speed; "take": 2 on the thought's first line asks for a fresh take when VOICE OK flags a word
        x = cache.audio(cache.key('qwen', voice, QWEN_VOICE_MODEL, text, note, take), lambda: speak(text, note))
        return tempo(x, speed) if speed != 1.0 else x
    return say, cache, f'qwen "{voice}" (Qwen3-TTS CustomVoice)'


def finish(wav, fx):
    """the premium finish: Resemble Enhance (AI clarity, own environment) then a broadcast chain; same length out as in"""
    import subprocess, tempfile, shutil
    n = len(wavfile.read(wav)[1])
    if fx == 'premium':
        if not (ENH_PY / 'resemble-enhance').exists(): raise SystemExit('voice_fx "premium" needs the enhancer: run  bash scripts/setup.sh --clone')
        with tempfile.TemporaryDirectory() as d:
            src, dst = Path(d) / 'in', Path(d) / 'out'; src.mkdir(); shutil.copy(wav, src / 'n.wav')
            subprocess.run([str(ENH_PY / 'resemble-enhance'), str(src), str(dst), '--run_dir', str(HOME / 'resemble-enhance/enhancer_stage2'),
                            '--device', 'cpu', '--lambd', '0.6', '--tau', '0.5'], check=True, capture_output=True)
            shutil.copy(dst / 'n.wav', Path(wav).with_suffix('.enh.wav'))
        src = Path(wav).with_suffix('.enh.wav')
    else: src = Path(wav)
    chain = ('highpass=f=75,equalizer=f=250:t=q:w=1.2:g=-2.5,equalizer=f=3500:t=q:w=1.0:g=4,treble=g=4:f=9000,deesser=i=0.35,'
             'acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB')
    out = Path(wav).with_suffix('.fx.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-af', chain, '-ar', str(SR), '-ac', '1', str(out)], check=True)
    sr, y = wavfile.read(out); y = y.astype(np.float64); y = np.pad(y, (0, max(0, n - len(y))))[:n]   # exact original length
    wavfile.write(wav, SR, (y / (np.abs(y).max() + 1e-9) * 0.9 * 32767).astype(np.int16))   # mix.py sets the final loudness
    for f in (out, Path(wav).with_suffix('.enh.wav')): f.unlink(missing_ok=True)


def heard_cuts(texts, words):
    """the cuts inside one spoken pass, from Whisper's word times: [(end of the word before, start of a line's first
    word)] for every line after the first, or None when the transcript cannot be lined up with the script.
    Why: cuts placed by each line's share of the characters drift late in long "flow" passes, since pauses and pace are
    not spread evenly: a Hindi line's first two words landed in the line before (1.2-1.5 s late, 2026-12-06 pilot and
    2026-12-10 flood Short), so the voice check, captions and pictures all followed the wrong words. The script and the
    heard text are lined up letter by letter (Whisper respells Hindi and writes "40 cm" for "चालीस सेंटीमीटर"); a line
    starts at the heard word holding its first letter, or the first letter matched after it."""
    import difflib
    ref = [norm(t) for t in texts]
    toks = [(w, a, b) for w, a, b in ((norm(w), a, b) for w, a, b in words) if w]
    if not toks or not all(ref): return None
    heard = ''.join(w for w, _, _ in toks); owner = [k for k, (w, _, _) in enumerate(toks) for _ in w]
    blocks = difflib.SequenceMatcher(None, ''.join(ref), heard, autojunk=False).get_matching_blocks()
    cuts, pos = [], 0
    for r in ref[:-1]:
        pos += len(r)
        h = next((b + max(0, pos - a) for a, b, n in blocks if n and a + n > pos), None)
        if h is None or h >= len(heard) or owner[h] == 0: return None
        k = owner[h]; cuts.append((toks[k - 1][2], toks[k][1]))
    if any(nxt[1] <= cur[1] for cur, nxt in zip(cuts, cuts[1:])): return None   # every line must start after the one before
    return cuts


def sentence_groups(lines, flow=False):
    """script lines -> [[i, ...]], one list per spoken pass: a line ending in . ? ! । closes one, "break": true forces a
    close, and a change of "speaker" always starts a new one (each speaker's sentence is spoken in its own voice).
    flow (script.json "flow": true, 2026-12-06): a whole thought is spoken in one pass, so the voice carries its energy
    from sentence to sentence instead of restarting flat each time; a pass then closes only on a line that sets its own
    "gap" (the pause after the thought), "break", or a change of speaker."""
    groups, cur = [], []
    for i, ln in enumerate(lines):
        if cur and ln.get('speaker') != lines[cur[-1]].get('speaker'): groups.append(cur); cur = []
        cur.append(i)
        ends = 'gap' in ln if flow else re.search(SENT_END, ln['text'].strip())
        if ends or ln.get('break') or i == len(lines) - 1: groups.append(cur); cur = []
    return groups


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
    slow = S.get('engine') in ('emotion', 'clone', 'qwen', 'indic')   # engines too slow to measure every line separately
    length = None
    if S.get('engine') == 'emotion':
        say, cache, label = emotion_engine(P, S, lang, voice, speed)
    elif S.get('engine') == 'clone':
        say, cache, label = clone_engine(P, S, lang, speed)
    elif S.get('engine') == 'indic':
        say, cache, label = indic_engine(P, S, lang, speed)
    elif S.get('engine') == 'qwen':
        say, cache, label = qwen_engine(P, S, lang, voice, speed)
    else:
        say, length, cache = kokoro_engine(P, voice, speed, lang)
        label = f'{voice} x{speed}'
    # Speakers (2026-11-30, the Hindi channel's "countries in conversation" Shorts): script.json "speakers": { "china":
    # { "voice": "hf_alpha", "speed": 1.0 } } and a line's "speaker": "china" speak that line's sentence in its own Kokoro
    # voice; lines without a speaker, or whose speaker has no "voice", use the script's engine (the narrator)
    speakers = S.get('speakers') or {}
    unknown = sorted({str(ln['speaker']) for ln in S['lines'] if ln.get('speaker') and ln['speaker'] not in speakers})
    if unknown: sys.exit(f'unknown "speaker" {", ".join(unknown)}: define it in script.json "speakers"')
    own = {}
    for name, sp in speakers.items():
        if sp.get('voice'):
            v = sp['voice']; own[name] = kokoro_engine(P, v, float(sp.get('speed', 1.0)), sp.get('lang') or LANGS.get(v[0], lang), cache=cache)[:2]
            label += f' + {name}: {v}'
    out = [np.zeros(int(S.get('lead', 0.4) * SR))]; t = len(out[0]) / SR; lines = [None] * len(S['lines']); pass_ear = {}
    for g in sentence_groups(S['lines'], flow=bool(S.get('flow'))):
        text = ' '.join(S['lines'][i]['text'] for i in g)
        who = S['lines'][g[0]].get('speaker')
        mood = S['lines'][g[0]].get('emotion')
        if S.get('engine') == 'qwen': mood = S['lines'][g[0]].get('tone') or mood   # a free-text acting note ("act" is the 3D action plan)
        if who in own:   # Kokoro is fast and steady: its lines are measured like a Kokoro script's
            g_say, g_len = own[who]; x = g_say(spoken(text, S, base=False)); g_slow = False
        else:
            g_len, g_slow = length, slow
            x = say(spoken(text, S, base=S.get('engine') == 'emotion'), mood, written=text, **({'take': S['lines'][g[0]]['take']} if S['lines'][g[0]].get('take') and S.get('engine') in ('emotion', 'qwen', 'indic') else {})) if slow else say(spoken(text, S, base=False), mood)   # the clone reads "AI" right: only a video's own "say" spellings
        if S.get('max_pause'): x = squeeze(x, float(S['max_pause']))
        cuts = [0.0]
        if len(g) > 1:                                    # find each cut inside the sentence
            # Kokoro is fast and steady, so each line's own length is measured; the emotion engine is slow and varies
            # take to take, so it estimates by characters instead
            lens = np.array([len(S['lines'][i]['text']) if g_slow else g_len(S['lines'][i]['text']) for i in g], dtype=float)
            pauses = silences(x)
            # slow engines: where Whisper hears each line begin (cached with the take); else by the characters, as before
            heard = None
            if g_slow:
                ck = cache.key('cuts', text, len(x)); cache.used.add(ck)
                if ck not in cache.lens:
                    if 'hear' not in pass_ear: pass_ear['hear'] = take_checker(lang.split('-')[0].replace('cmn', 'zh'), None if lang.startswith('en') else 'large-v3-turbo')
                    cache.lens[ck] = heard_cuts([S['lines'][i]['text'] for i in g], pass_ear['hear'](x)) if pass_ear['hear'] else None
                heard = cache.lens[ck]
            for e, s0 in heard or []:   # the pause between the two words, if the audio has one there
                near = [p for p in pauses if p[0] < s0 + 0.15 and p[1] > e - 0.15]
                cuts.append(max(near, key=lambda p: min(p[1], s0 + 0.15) - max(p[0], e - 0.15)) if near else (e, max(e, s0)))
            for c in ([] if heard else np.cumsum(lens)[:-1] / lens.sum() * len(x) / SR):
                near = [p for p in pauses if abs((p[0] + p[1]) / 2 - c) < 0.4]
                if near: p = min(near, key=lambda p: abs((p[0] + p[1]) / 2 - c)); cuts.append((p[0], p[1]))
                else: cuts.append((c, c))
        n = len(x) / SR
        for j, i in enumerate(g):
            a = 0.0 if j == 0 else cuts[j][1]; b = n if j == len(g) - 1 else cuts[j + 1][0]
            lines[i] = {'i': i, 'text': S['lines'][i]['text'], 'start': round(t + a, 3), 'end': round(t + b, 3), **({'speaker': who} if who else {})}
            print(f'{i:2d} {lines[i]["start"]:6.2f}-{lines[i]["end"]:6.2f}  {S["lines"][i]["text"]}', flush=True)
        gap = np.zeros(int(float(S['lines'][g[-1]].get('gap', S.get('gap', 0.3))) * SR))
        out += [x, gap]; t += (len(x) + len(gap)) / SR
    outro = np.zeros(int(float(S.get('outro', 0.9)) * SR)); out.append(outro)
    y = np.concatenate(out); y = y / (np.abs(y).max() + 1e-9) * 0.9
    (P / 'data').mkdir(exist_ok=True)
    wavfile.write(P / 'data/narration.wav', SR, (y * 32767).astype(np.int16))
    if hasattr(say, 'release'): say.release()
    if S.get('voice_fx') in ('premium', 'broadcast'): finish(P / 'data/narration.wav', S['voice_fx']); label += f' + {S["voice_fx"]} finish' 
    dur = len(y) / SR
    (P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'voice': voice, 'speed': speed, 'lang': lang, 'lines': lines}, indent=1, ensure_ascii=False))
    print(cache.finish())
    print(f'data/narration.wav ({dur:.2f} s, {label}) + data/lines.json. Next: words.py')


if __name__ == '__main__':
    main()
