"""Thumbnail variety gate and history (stdlib only). Owner, 2026-11-23: "you are creating that thumbnail every time in
the same way, which feels repeated."

  scripts/py scripts/thumbs.py check <video>                  each problem, then THUMBS OK or THUMBS FAILED (exit 1)
  scripts/py scripts/thumbs.py record <video> [--date DATE]   add the video's thumbnail to channel/thumb-history.json
                                                              (youtube.py upload does it; by hand after a Studio upload)

Rules for a long (wide) video; build.py's thumb step checks them before it renders:
  - "thumb" plus "thumb_variants" give at least 3 thumbnails in 3 different layouts (YouTube's Test & compare);
  - "thumb" reuses neither the layout nor the dominant colour of any of the channel's last 3 long videos in
    channel/thumb-history.json. The dominant colour is the spec's "palette" (the shared layouts' colour families,
    FAMILIES below, kept equal to PALETTES in shared/src/core/thumbs.js by a test), else the family of its "bg";
  - each thumbnail has at most 5 words of feed text (decorations such as a document title or masthead don't count),
    every "photo" is credited in data/photos.json (deliver.py writes those credits into the description) and every
    "image" exists.
Shorts are skipped: the Shorts feed shows a frame of the video, not a designed thumbnail.
"""
import argparse, colorsys, datetime, json, sys
from pathlib import Path

FAMILIES = ('red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'black', 'white')
OLD_BG = {'money': '#0E3B24', 'xcheck': '#141821', 'poster': '#1D5FB4', 'vs': '#D7263D', 'picture': '#0E1A2B', 'host': '#0E1A2B'}   # main.js defaults
TEXT = {'big', 'sub', 'tag', 'top', 'wrong', 'right', 'line', 'stamp', 'label', 'text', 'start', 'end'}   # read in the feed
MAX_WORDS, RECENT, MIN_VARIANTS = 5, 3, 3


def history_file(v):
    return v.parent.parent / 'channel/thumb-history.json'   # videos/<name> -> the workspace's channel/


def family(hexcol):
    """the colour family of a #RRGGBB colour: one of FAMILIES"""
    r, g, b = (int(hexcol.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if s < 0.2 or l < 0.12 or l > 0.92: return 'black' if l < 0.55 else 'white'
    deg = h * 360
    return next((name for edge, name in ((15, 'red'), (40, 'orange'), (65, 'yellow'), (160, 'green'), (195, 'teal'),
                                         (255, 'blue'), (290, 'purple'), (345, 'pink')) if deg < edge), 'red')


def layout_of(spec):
    return spec.get('layout') or ('picture' if spec.get('scene') else 'host')


def palette_of(spec):
    if spec.get('palette'): return spec['palette']
    return family(spec.get('bg') or spec.get('rightBg') or OLD_BG[layout_of(spec)])


def feed_words(spec):
    n = 0
    for k, v in spec.items():
        if k in ('scene', 'inset'): continue   # a scene's own labels are drawing, not the thumbnail's text
        if isinstance(v, dict): n += feed_words(v)
        elif isinstance(v, str) and k in TEXT: n += len(v.replace('|', ' ').split())
    return n


def channel_of(S):
    return 'hi' if S.get('lang', 'en').lower().startswith('hi') else 'en'


def problems(v):
    """what breaks the rules for video folder v (empty: fine)"""
    S = json.loads((v / 'script.json').read_text())
    if S.get('format') != 'wide': return []
    th = S.get('thumb')
    if not th: return ['no "thumb": a long video needs a designed thumbnail (see STYLE.md, Thumbnails)']
    specs, out = [th] + list(S.get('thumb_variants') or []), []
    if len(specs) < MIN_VARIANTS or len({layout_of(s) for s in specs}) < MIN_VARIANTS:
        out.append(f'"thumb" + "thumb_variants" must give {MIN_VARIANTS} thumbnails in {MIN_VARIANTS} different layouts (now: {", ".join(layout_of(s) for s in specs)})')
    hf = history_file(v); hist = json.loads(hf.read_text()) if hf.exists() else []
    recent = sorted((h for h in hist if h.get('channel', 'en') == channel_of(S) and h['video'] != v.name), key=lambda h: h['date'])[-RECENT:]
    for h in recent:
        if h['layout'] == layout_of(th): out.append(f'layout "{layout_of(th)}" was used by {h["video"]} ({h["date"]}): pick another for "thumb"')
        if h['palette'] == palette_of(th): out.append(f'dominant colour "{palette_of(th)}" was used by {h["video"]} ({h["date"]}): pick another "palette"')
    pj = v / 'data/photos.json'; credited = json.loads(pj.read_text()) if pj.exists() else {}
    for k, s in enumerate(specs):
        name = '"thumb"' if k == 0 else f'"thumb_variants"[{k - 1}]'
        if s.get('palette') and s['palette'] not in FAMILIES: out.append(f'{name}: palette "{s["palette"]}" is not one of {", ".join(FAMILIES)}')
        if feed_words(s) > MAX_WORDS: out.append(f'{name}: {feed_words(s)} words; at most {MAX_WORDS} read at 168x94')
        for p in [s] + [s[x] for x in ('inset', 'before', 'after') if isinstance(s.get(x), dict)]:
            if p.get('photo') and p['photo'] not in credited: out.append(f'{name}: photo {p["photo"]} has no credit in data/photos.json (fetch it with photos.py)')
            if p.get('image') and not (v / p['image']).exists(): out.append(f'{name}: image {p["image"]} not found')
    return out


def record(v, date=None):
    """add (or replace) video v's thumbnail in the channel history; long videos only"""
    S = json.loads((v / 'script.json').read_text()); th = S.get('thumb') or {}
    if S.get('format') != 'wide': return None
    hf = history_file(v); hist = json.loads(hf.read_text()) if hf.exists() else []
    row = {'video': v.name, 'channel': channel_of(S), 'date': date or datetime.date.today().isoformat(), 'layout': layout_of(th), 'palette': palette_of(th),
           'variants': [layout_of(s) for s in S.get('thumb_variants') or []]}
    hist = sorted([h for h in hist if h['video'] != v.name] + [row], key=lambda h: h['date'])
    hf.parent.mkdir(parents=True, exist_ok=True); hf.write_text(json.dumps(hist, indent=1) + '\n')
    return row


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['check', 'record']); ap.add_argument('video'); ap.add_argument('--date')
    a = ap.parse_args(); v = Path(a.video).resolve()
    if a.cmd == 'record':
        row = record(v, a.date); print(f'recorded {row}' if row else 'not a long video: nothing recorded'); return
    bad = problems(v)
    for p in bad: print(f'✖ {p}')
    print('THUMBS FAILED' if bad else 'THUMBS OK'); sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
