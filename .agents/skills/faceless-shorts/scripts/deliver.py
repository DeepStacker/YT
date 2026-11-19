"""Upload extras from the finished timing (Python standard library only), written next to the MP4 in renders/:

  scripts/py scripts/deliver.py <project> [--name <basename>]

  <name>.srt / <name>.vtt   closed captions, one cue per script line (the cut lines), wrapped at ~42 characters, so viewers
                            can switch them on/off and YouTube can auto-translate them (the burned-in captions can't)
  <name>.transcript.txt     the full narration as plain paragraphs (one per sentence group)
  <name>.upload.txt         title, narration, the script's sources (and stock-footage credits)
  <name>.description.txt    the YouTube description: script.json "upload.intro" (or the opening), chapters, source links, next, hashtags

Run it after voice.py + words.py (or estimate.py); it reads script.json and data/lines.json. Any language.
"""
import argparse, json, re, textwrap
from pathlib import Path

SENT_END = re.compile(r'[.?!।。？！]["\')”」]*$')


def stamp(t, sep):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}'


def wrap(text, width=42):
    """at most two lines per cue; CJK text has no spaces, so it is wrapped by characters"""
    lines = textwrap.wrap(text, width) if ' ' in text else [text[i:i + 18] for i in range(0, len(text), 18)]
    return '\n'.join(lines if len(lines) <= 2 else [' '.join(lines[:len(lines) // 2]), ' '.join(lines[len(lines) // 2:])])


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--name'); a = ap.parse_args()
    P = Path(a.project); S = json.loads((P / 'script.json').read_text()); L = json.loads((P / 'data/lines.json').read_text())['lines']
    name = a.name or P.resolve().name; out = P / 'renders'; out.mkdir(exist_ok=True)
    cues = [(ln['start'], ln['end'], wrap(S['lines'][ln['i']]['text'])) for ln in L]
    # keep each cue up until the next one starts (short gaps flicker), but never past 1.2 s of silence
    cues = [(s, min(cues[k + 1][0], e + 1.2) if k + 1 < len(cues) else e + 0.5, txt) for k, (s, e, txt) in enumerate(cues)]
    (out / f'{name}.srt').write_text('\n'.join(f'{k + 1}\n{stamp(s, ",")} --> {stamp(e, ",")}\n{txt}\n' for k, (s, e, txt) in enumerate(cues)), encoding='utf-8')
    (out / f'{name}.vtt').write_text('WEBVTT\n\n' + '\n'.join(f'{stamp(s, ".")} --> {stamp(e, ".")}\n{txt}\n' for s, e, txt in cues), encoding='utf-8')
    paras, cur = [], []
    for ln in S['lines']:
        cur.append(ln['text'].strip())
        if SENT_END.search(ln['text'].strip()) and len(' '.join(cur)) > 140: paras.append(' '.join(cur)); cur = []
    if cur: paras.append(' '.join(cur))
    (out / f'{name}.transcript.txt').write_text('\n\n'.join(paras) + '\n', encoding='utf-8')
    src = S.get('sources', [])
    # YouTube chapters for long videos: script.json "chapters": [{ "title", "line" }] → "0:00 Title" lines (first must be 0:00)
    mmss = lambda t: f'{int(t) // 60}:{int(t) % 60:02d}'
    chapters = [f"{mmss(0 if k == 0 else L[c['line']]['start'])} {c['title']}" for k, c in enumerate(S.get('chapters', []))]
    starts = [0 if k == 0 else L[c['line']]['start'] for k, c in enumerate(S.get('chapters', []))] + [L[-1]['end']]
    short = [S['chapters'][k]['title'] for k in range(len(starts) - 1) if starts[k + 1] - starts[k] < 10]
    if short or 0 < len(chapters) < 3: print(f'WARNING: YouTube needs at least 3 chapters of 10 s or more; too short: {short}')
    fj = P / 'data/footage.json'   # Real Footage style: credit the clips' authors
    clips = [c for c in json.loads(fj.read_text()) if c.get('author')] if fj.exists() else []
    (out / f'{name}.upload.txt').write_text(f"TITLE\n{S.get('title', name)}\n\nNARRATION\n" + '\n\n'.join(paras) +
                                           ('\n\nCHAPTERS\n' + '\n'.join(chapters) if chapters else '') +
                                           ('\n\nSOURCES\n' + '\n'.join(f'- {x}' for x in src) if src else '') +
                                           ('\n\nFOOTAGE\n' + '\n'.join(f"- {c['provider']}: {c['author']} ({c['page']})" for c in clips) if clips else '') + '\n', encoding='utf-8')
    # the ready-to-paste YouTube description (also what youtube.py uploads): script.json "upload": { "intro", "hashtags" }
    # (intro defaults to the opening narration), chapters, sources as "name: link", what comes next, hashtags; max 5000 chars
    U = S.get('upload', {})
    links = [f"{re.split(r'[,(:]', x)[0].strip()}: {u}" for x in src for u in re.findall(r'https?://\S+[^\s.,;)]', x)]
    nxt = (S.get('strategy') or {}).get('next', '')
    desc = '\n\n'.join(p for p in [U.get('intro') or paras[0], ('Chapters\n' + '\n'.join(chapters)) if chapters else '',
                                   ('Sources\n' + '\n'.join(dict.fromkeys(links))) if links else '',
                                   'Animations and reconstructions are illustrations.', f'Next: {nxt}' if nxt else '', U.get('hashtags', '')] if p)
    (out / f'{name}.description.txt').write_text(desc[:4990] + '\n', encoding='utf-8')
    print(f'{out}/{name}.srt · .vtt · .transcript.txt · .upload.txt · .description.txt ({len(cues)} caption cues)')


if __name__ == '__main__':
    main()
