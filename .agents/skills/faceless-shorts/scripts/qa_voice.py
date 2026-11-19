"""Pronunciation check: does the narration say what the script says? (main venv: faster-whisper)

  scripts/py scripts/qa_voice.py <project>             prints each line with a changed or missing word, then VOICE OK / VOICE CHECK FAILED
  scripts/py scripts/qa_voice.py <project> --min 0.85  the similarity a line needs (default 0.8)

Run it after voice.py (it reads data/narration.wav + data/lines.json). Each line's audio is transcribed on its own and
compared with the script word by word, after both sides are normalised the way the take checker does it (numbers as one
token, currency words dropped), so "$297 billion" matches "two hundred and ninety seven billion dollars".
Why: the take checker only checks a sentence's first and last words, so a wrong word in the middle ("Companies" for
"Studies", "AII" for "A-I") went out unless someone listened. A flagged line is fixed by rewording it slightly in
script.json (only that line is re-spoken) or by spelling the word the way the voice should say it.
"""
import argparse, difflib, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voice import norm, collapse   # noqa: E402  the same normalisation as the take checker


def tokens(text):
    return [w for w, _, _ in collapse([(norm(w), 0, 0) for w in text.replace('-', ' ').split() if norm(w)])]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--min', type=float, default=0.8)
    a = ap.parse_args(); P = Path(a.project)
    S = json.loads((P / 'script.json').read_text()); L = json.loads((P / 'data/lines.json').read_text())['lines']
    from faster_whisper import WhisperModel
    lang = S.get('lang', 'en-us').split('-')[0]
    m = WhisperModel('small.en' if lang == 'en' else 'small', device='cpu', compute_type='int8')
    bad = 0
    for ln in L:
        segs, _ = m.transcribe(str(P / 'data/narration.wav'), language=lang, clip_timestamps=[max(0, ln['start'] - 0.05), ln['end'] + 0.15])
        heard = ' '.join(s.text for s in segs)
        exp, got = tokens(ln['text']), tokens(heard)
        sm = difflib.SequenceMatcher(None, exp, got, autojunk=False); r = sm.ratio() if exp else 1.0
        # one wrong word in a long line barely moves the ratio, so also flag any changed or missing word of 4+ letters
        # (short words like "a"/"the" are often misheard by Whisper itself; names that differ only after 4 letters pass)
        wrong = [(' '.join(exp[i1:i2]), ' '.join(got[j1:j2])) for op, i1, i2, j1, j2 in sm.get_opcodes()
                 if op in ('replace', 'delete') and any(len(w) >= 4 and not any(g[:4] == w[:4] for g in got[j1:j2]) for w in exp[i1:i2])]
        if r < a.min or wrong:
            bad += 1; print(f'line {ln["i"]:3d} ({r:.2f}) ' + '; '.join(f'"{e}" heard as "{g or "nothing"}"' for e, g in wrong)
                            + f'\n   script: {ln["text"]}\n   heard:  {heard.strip()}')
    print('VOICE OK' if not bad else f'VOICE CHECK FAILED: {bad} line(s) to reword and re-speak'); sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
