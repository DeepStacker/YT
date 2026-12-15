"""Pronunciation check: does the narration say what the script says? (main venv: faster-whisper)

  scripts/py scripts/qa_voice.py <project>             prints each line with a changed or missing word, then VOICE OK / VOICE CHECK FAILED
  scripts/py scripts/qa_voice.py <project> --min 0.85  the similarity a line needs (default 0.8)

Run it after voice.py (it reads data/narration.wav + data/lines.json). Each line's audio (each sentence's, in languages
other than English: see groups()) is transcribed on its own and
compared with the script word by word, after both sides are normalised the way the take checker does it (numbers as one
token, currency words dropped), so "$297 billion" matches "two hundred and ninety seven billion dollars".
Known spellings: script.json "qa_accept": ["Sinegal", "Dark File"] skips words a person has listened to and judged right.
Hinglish (2026-12-03, Mechanism): Whisper writes the English words of a Hindi narration in Latin letters ("UPI", "app",
"payment") while the script spells them in Devanagari so the voice says them right (यूपीआई, ऐप, पेमेंट); script.json
"qa_alias": {"UPI": "यूपीआई", "app": "ऐप"} rewrites those heard words (whole words, any case) to the script's spelling
before comparing. Only spellings: a word spoken wrong still differs.
Why: the take checker only checks a sentence's first and last words, so a wrong word in the middle ("Companies" for
"Studies", "AII" for "A-I") went out unless someone listened. A flagged line is fixed by rewording it slightly in
script.json (only that line is re-spoken) or by spelling the word the way the voice should say it.
"""
import argparse, difflib, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice import norm, collapse   # noqa: E402  the same normalisation as the take checker


def tokens(text):
    return [w for w, _, _ in collapse([(norm(w), 0, 0) for w in re.sub(r'[-–—]', ' ', text).split() if norm(w)])]


def compare(script_text, heard_text, lang='en', accept=frozenset()):
    """(similarity, [(script words, heard words)] judged wrong). English is compared word by word. Other languages are
    compared letter by letter with spaces removed (2026-11-22, first Hindi Short): Whisper small splits and joins
    Devanagari words freely ("सब्सक्राइब" -> "सब सक्राइब", "कीजिए" -> "की जीए"), so word matching failed every line of a
    correct narration; a real garble ("सौ से दो सौ" spoken as "तो तो तो") still drops the letter similarity."""
    exp, got = tokens(script_text), tokens(heard_text)
    if lang != 'en':
        a, b = ''.join(exp), ''.join(got)
        return (difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() if a else 1.0), []
    sm = difflib.SequenceMatcher(None, exp, got, autojunk=False); r = sm.ratio() if exp else 1.0
    # one wrong word in a long line barely moves the ratio, so also flag any changed or missing word of 4+ letters
    # (short words like "a"/"the" are often misheard by Whisper itself; names that differ only after 4 letters pass)
    wrong = [(' '.join(exp[i1:i2]), ' '.join(got[j1:j2])) for op, i1, i2, j1, j2 in sm.get_opcodes()
             if op in ('replace', 'delete') and ' '.join(exp[i1:i2]) not in accept and any(len(w) >= 4 and not any(g[:4] == w[:4] for g in got[j1:j2]) for w in exp[i1:i2])]
    return r, wrong


def alias(heard, table):
    """heard text with Whisper's Latin spellings of loanwords replaced by the script's own spelling ("qa_alias")"""
    for latin, written in sorted(table.items(), key=lambda kv: -len(kv[0])):   # longest first: "UPI PIN" before "UPI"
        heard = re.sub(rf'(?<![\w]){re.escape(latin)}(?![\w])', written, heard, flags=re.I)
    return heard


END = ('.', '?', '!', '।', '॥')


def groups(lines, lang):
    """the audio windows to transcribe: one per line in English; one per sentence elsewhere (2026-11-27, Hindi 11 kV
    Short). A sentence is spoken in one take, and its cut points inside it come from Whisper word times (Hindi has no
    aligner model), so a word near a cut lands in the wrong line's window ("बिना छुए" heard at the end of line 0 and
    missing from line 1): the same correct take failed and passed by turns. Whole sentences have exact edges. A change of
    "speaker" (voice.py "speakers") also ends one, as voice.py speaks it."""
    if lang == 'en': return [[ln] for ln in lines]
    out, cur = [], []
    for ln in lines:
        if cur and ln.get('speaker') != cur[-1].get('speaker'): out.append(cur); cur = []
        cur.append(ln)
        if ln['text'].rstrip().rstrip('"\'”’').endswith(END): out.append(cur); cur = []
    if cur: out.append(cur)
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--min', type=float, default=0.8)
    a = ap.parse_args(); P = Path(a.project)
    S = json.loads((P / 'script.json').read_text()); L = json.loads((P / 'data/lines.json').read_text())['lines']
    from faster_whisper import WhisperModel
    lang = S.get('lang', 'en-us').split('-')[0]
    # Hindi (and other non-English) takes are judged with large-v3-turbo: the multilingual "small" model misspelled correct
    # Hindi ("तेरह हज़ार" as "तेरा हैजार"), so clean sentences hovered at the 0.8 bar and passed or failed with the window's
    # edges (2026-11-27, 11 kV Short); script.json "qa_whisper" overrides it
    m = WhisperModel('small.en' if lang == 'en' else S.get('qa_whisper', 'large-v3-turbo'), device='cpu', compute_type='int8')
    # names Whisper always spells its own way ("Sinegal" -> "Senegal", "Dark File" -> "Darkphile"): script.json
    # "qa_accept": ["sinegal", "dark file"] skips those words only after someone has listened and judged them right
    accept = {' '.join(tokens(w)) for w in S.get('qa_accept', [])}
    bad = 0
    for g in groups(L, lang):
        text = ' '.join(ln['text'] for ln in g)
        # temperature 0 only: faster-whisper's default falls back to sampling on hard audio, so the same take passed and
        # failed by turns (2026-11-27); a check must give the same answer twice
        segs, _ = m.transcribe(str(P / 'data/narration.wav'), language=lang, temperature=0.0, clip_timestamps=[max(0, g[0]['start'] - 0.05), g[-1]['end'] + 0.15])
        heard = alias(' '.join(s.text for s in segs), S.get('qa_alias', {}))
        r, wrong = compare(text, heard, lang, accept)
        if r < a.min or wrong:
            name = f'line {g[0]["i"]:3d}' + (f'-{g[-1]["i"]}' if len(g) > 1 else '')
            bad += 1; print(f'{name} ({r:.2f}) ' + '; '.join(f'"{e}" heard as "{h or "nothing"}"' for e, h in wrong)
                            + f'\n   script: {text}\n   heard:  {heard.strip()}')
    print('VOICE OK' if not bad else f'VOICE CHECK FAILED: {bad} line(s) or sentence(s) to reword and re-speak'); sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
