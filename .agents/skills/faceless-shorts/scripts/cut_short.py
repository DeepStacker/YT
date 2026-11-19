"""Cut a Short from a long scripted video (stdlib only).

  scripts/py scripts/cut_short.py <long-video> <short-id> <new-folder> [--title "..."]

In the long video's script.json, tag the lines that make the Short with "short": "<id>" (or a list of ids), in order;
the first tagged line becomes the hook, so tag the most surprising line first even if it comes later in the long video
(the tool sorts by an optional "short_order" number, otherwise by line order). The tool writes <new-folder>/ with a
9:16 script.json (same style, look, engine and voice; Short pacing), the long video's src/shots.js, its sources and its
strategy pointed at the long video, plus a mid comment question and an end line that sends viewers to the full video.
Then run engage.py --estimate on it and adjust: the hook must end by 4 s and every line needs a scene within 5 s.
Why: each long video should feed 2-3 Shorts (Shorts bring ~90% of views, 2026-11-20 read), and writing each by hand
was slow.
"""
import argparse, copy, json, shutil, sys
from pathlib import Path


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('long'); ap.add_argument('sid'); ap.add_argument('out'); ap.add_argument('--title')
    a = ap.parse_args(); L = Path(a.long); O = Path(a.out)
    if O.exists(): sys.exit(f'{O} exists: pick a new folder (never overwrite a project)')
    S = json.loads((L / 'script.json').read_text())
    has = lambda ln: a.sid in ([ln['short']] if isinstance(ln.get('short'), str) else ln.get('short', []))
    picked = [(ln.get('short_order', i), i, ln) for i, ln in enumerate(S['lines']) if has(ln)]
    if not picked: sys.exit(f'no line in {L}/script.json has "short": "{a.sid}"')
    picked.sort(key=lambda x: (x[0], x[1]))
    lines, last_scene = [], None
    for _, i, ln in picked:
        # a tagged line without its own scene inherits the scene it played under in the long video
        prev = next((S['lines'][j]['scene'] for j in range(i, -1, -1) if S['lines'][j].get('scene')), None)
        n = {k: copy.deepcopy(v) for k, v in ln.items() if k in ('text', 'caps', 'emotion', 'beat', 'scene')}
        if 'scene' not in n and prev is not last_scene: n['scene'] = copy.deepcopy(prev)
        last_scene = prev; lines.append(n)
    lines[0]['hook'] = True; lines[0].setdefault('beat', 'surprise'); lines[0].setdefault('scene', copy.deepcopy(last_scene))
    mid = len(lines) // 2 + 1
    lines.insert(mid, {"text": "Did you know that? Tell me in the comments.", "cta": "mid", "emotion": "neutral",
                       "scene": {"type": "cta", "mood": "point", "text": "I had no idea...", "on": "comments"}})
    lines.append({"text": "The full story is on my channel. Subscribe if you want more explained like this.", "cta": "end", "emotion": "neutral",
                  "scene": {"type": "cta", "kind": "subscribe", "mood": "point", "next": "FULL VIDEO ON THE CHANNEL", "on": "Subscribe"}})
    T = {k: S[k] for k in ('style', 'look', 'lang', 'engine', 'emotion', 'seed', 'music', 'voice', 'voice_ref') if k in S}
    T.update({"title": a.title or f"{S.get('short_title', S['title'])} #shorts", "lead": 0.2, "outro": 0.8, "gap": 0.2,
              "strategy": {**S.get('strategy', {}), "next": f"the long video '{S['title']}' (Related video link)"},
              "sources": S.get('sources', []), "cut_from": L.name, "lines": lines})
    T['strategy'].pop('shorts', None)
    (O / 'src').mkdir(parents=True); shutil.copy(L / 'src/shots.js', O / 'src/shots.js')
    (O / 'script.json').write_text(json.dumps(T, indent=1, ensure_ascii=False))
    print(f'{O}/script.json: {len(lines)} lines cut from {L.name} ("{a.sid}"). Next: engage.py {O} --estimate')


if __name__ == '__main__':
    main()
