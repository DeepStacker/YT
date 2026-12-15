"""Upload extras from the finished timing (Python standard library only), written next to the MP4 in renders/:

  scripts/py scripts/deliver.py <project> [--name <basename>]

  <name>.srt / <name>.vtt   closed captions, one cue per script line (the cut lines), wrapped at ~42 characters, so viewers
                            can switch them on/off and YouTube can auto-translate them (the burned-in captions can't)
  <name>.transcript.txt     the full narration as plain paragraphs (one per sentence group)
                            (captions and transcript show script.json "written" spellings, e.g. {"यूपीआई": "UPI"}: see written())
  <name>.upload.txt         title, narration, the script's sources (and stock-footage and 3D-model credits)
  <name>.reels.txt          Shorts only: Instagram and Facebook Reels captions (IG points to the bio, FB carries links)
  <name>.description.txt    the YouTube description: script.json "upload.intro" (or the opening) and "upload.disclaimer" (e.g. a
                            dramatised conversation says so), then the growth links (watch next
                            from "upload.related": { title, url }, the series playlist and a subscribe link, from channel/series.json),
                            "upload.products" (affiliate links with the disclosure, Amazon tag from channel/series.json),
                            chapters, source links, credits (photos, models, data/credits.json lines such as mapdata.py's map sources), hashtags ("upload.hashtags", else the series' default three); "upload.seo" (seo.py) adds an "In this
                            video" paragraph and a "Quick answers" FAQ after the opening, and a Short's description starts with the full-video link

Run it after voice.py + words.py (or estimate.py); it reads script.json and data/lines.json. Any language.
"""
import argparse, json, os, re, sys, textwrap
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I does not put the script's folder on the path
import seo   # hashtag cap (YouTube ignores every hashtag past 15)
import aiclip   # AI illustrations: the model credit (stdlib part only)

SENT_END = re.compile(r'[.?!।。？！]["\')”」]*$')


def stamp(t, sep):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}'


def written(text, S):
    """the line as viewers read it. A Hindi narrator must be given technical words in Devanagari to say them right ("यूपीआई",
    spaced "एन पी सी आई"), but Hinglish viewers read them in Latin, as every Indian tech channel writes them (owner,
    2026-12-03: "writing UPI in Hindi feels odd"). script.json "written" maps the spoken spelling to the written one,
    whole words only. The danda (\u0964, \u0965) ends a word like a full stop: inside the Devanagari range it kept a sentence's
    last word from matching (2026-12-05, "\u092E\u094B\u0928\u094B\u0911\u0915\u094D\u0938\u093E\u0907\u0921\u0964")."""
    for said, shown in S.get('written', {}).items():
        text = re.sub(rf'(?<![\w\u0900-\u0963\u0966-\u097F]){re.escape(said)}(?![\w\u0900-\u0963\u0966-\u097F])', shown, text)
    return text


def wrap(text, width=42):
    """at most two lines per cue; CJK text has no spaces, so it is wrapped by characters"""
    lines = textwrap.wrap(text, width) if ' ' in text else [text[i:i + 18] for i in range(0, len(text), 18)]
    return '\n'.join(lines if len(lines) <= 2 else [' '.join(lines[:len(lines) // 2]), ' '.join(lines[len(lines) // 2:])])


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--name'); a = ap.parse_args()
    P = Path(a.project); S = json.loads((P / 'script.json').read_text()); L = json.loads((P / 'data/lines.json').read_text())['lines']
    name = a.name or P.resolve().name; out = P / 'renders'; out.mkdir(exist_ok=True)
    cues = [(ln['start'], ln['end'], wrap(written(S['lines'][ln['i']]['text'], S))) for ln in L]
    # keep each cue up until the next one starts (short gaps flicker), but never past 1.2 s of silence
    cues = [(s, min(cues[k + 1][0], e + 1.2) if k + 1 < len(cues) else e + 0.5, txt) for k, (s, e, txt) in enumerate(cues)]
    (out / f'{name}.srt').write_text('\n'.join(f'{k + 1}\n{stamp(s, ",")} --> {stamp(e, ",")}\n{txt}\n' for k, (s, e, txt) in enumerate(cues)), encoding='utf-8')
    (out / f'{name}.vtt').write_text('WEBVTT\n\n' + '\n'.join(f'{stamp(s, ".")} --> {stamp(e, ".")}\n{txt}\n' for s, e, txt in cues), encoding='utf-8')
    paras, cur = [], []
    for ln in S['lines']:
        cur.append(written(ln['text'].strip(), S))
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
    pj = P / 'data/photos.json'   # photo scenes: credit the photographers (not required by Pexels/Pixabay, but fair)
    photos = list(json.loads(pj.read_text()).values()) if pj.exists() else []
    fj = P / 'data/footage.json'   # Real Footage style: credit the clips' authors
    clips = [c for c in json.loads(fj.read_text()) if c.get('author')] if fj.exists() else []
    # Studio 3D: every library model the video's code names (as '<name>') is credited; CC BY requires it
    lib = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts')) / 'models'
    code = ' '.join(f.read_text(errors='ignore') for f in (P / 'src').rglob('*.js')) if (P / 'src').exists() else ''
    engine = Path(__file__).resolve().parents[1] / 'styles' / S.get('style', '') / 'example/src/core'   # engine modules the video imports (e.g. city.js loads the vehicle packs)
    code += ' '.join((engine / m).read_text(errors='ignore') for m in set(re.findall(r"from '\./core/([\w-]+\.js)'", code)) if not (P / 'src/core' / m).exists() and (engine / m).exists())
    ai_used = aiclip.used(S)   # AI clips, plates or stills (aiclip.py): credited, and disclosed on upload
    used = P / 'data/models-used.json'   # scripted 3D: the models the video really loads (capture.mjs check), not the whole LIBRARY list
    named = set(json.loads(used.read_text())) if used.exists() else None
    models = [json.loads(m.read_text()) for m in sorted(lib.glob('*/model.json')) if (m.parent.name in named if named is not None else f"'{m.parent.name}'" in code)]
    models = list({(m['author'], m['license'], m['url']) if m.get('uid', '').startswith('rocketbox:') else m.get('uid') or m['name']: m for m in models}.values())   # one credit line for a library's many parts (15 Rocketbox avatars and their clips)
    for m in models:
        if m.get('uid', '').startswith('rocketbox:'): m['name'] = 'Microsoft Rocketbox avatars and animations'
    (out / f'{name}.upload.txt').write_text(f"TITLE\n{S.get('title', name)}\n\nNARRATION\n" + '\n\n'.join(paras) +
                                           ('\n\nCHAPTERS\n' + '\n'.join(chapters) if chapters else '') +
                                           ('\n\nSOURCES\n' + '\n'.join(f'- {x}' for x in src) if src else '') +
                                           ('\n\nFOOTAGE\n' + '\n'.join(f"- {c['provider']}: {c['author']} ({c['page']})" for c in clips) if clips else '') +
                                           ('\n\n3D MODELS\n' + '\n'.join(f"- {m['name']} by {m['author']} ({m['license']}): {m['url']}" for m in models) if models else '') +
                                           (f"\n\nAI ILLUSTRATIONS\n- {aiclip.MODEL['name']}, generated locally; {aiclip.MODEL['licence']} ({aiclip.MODEL['licence_url']})\n- Tick YouTube's altered or synthetic content box (youtube.py does)" if ai_used else '') + '\n', encoding='utf-8')
    # the ready-to-paste YouTube description (also what youtube.py uploads): script.json "upload": { "intro", "hashtags" }
    # (intro defaults to the opening narration), chapters, sources as "name: link", what comes next, hashtags; max 5000 chars
    U = S.get('upload', {})
    links = [f"{re.split(r'[,(:]', x)[0].strip()}: {u}" for x in src for u in re.findall(r'https?://\S+[^\s.,;)]', x)]
    # growth links (2026-11-22, owner: "deploy videos strategically for reach, growth and earning"): what a viewer sees above
    # "...more" decides the next click, so the opening is followed by the next video, the series playlist and a subscribe link
    reg = next((d for d in [P.resolve().parents[1] / 'channel/series.json'] if d.exists()), None)
    SJ = json.loads(reg.read_text()) if reg else {}; ser = (SJ.get('series') or {}).get(S.get('series', ''), {}); ch = (((SJ.get('channels') or {}).get(S.get('channel', '')) or {}).get('handle')   # a Hindi upload subscribes to @PeeltheStackHindi
          or (SJ.get('channel') or {}).get('handle', ''))
    # another channel's video links that channel's own playlist ("hi": {...} under the series, as youtube.py files it): the
    # Hindi Shorts linked the English channel's playlist until 2026-11-30
    ser_all = ser
    if S.get('channel') and S['channel'] != 'en': ser = ser.get(S['channel']) or {}
    HI = str(S.get('lang', ''))[:2] == 'hi'   # Hindi links read in Roman Hinglish, as viewers type (owner, 2026-12-03)
    rel = U.get('related') or {}
    SEO = U.get('seo') or {}   # written by seo.py (run it after this): in-video paragraph, FAQ, Reels hashtags
    is_short = S.get('format') != 'wide'
    lead_first = is_short and bool(SEO) and bool(rel.get('url'))   # once seo.py has run, a Short's description carries the full video first
    lead = f"▶ Full video: {rel['title']}: {rel['url']}" if lead_first else ''
    grow = '\n'.join(x for x in [f"▶ Watch next: {rel['title']}: {rel['url']}" if rel.get('url') and not lead_first else '',
                                  f"▶ {'Poori series' if HI else 'The series'}, {ser['playlist']}: https://www.youtube.com/playlist?list={ser['playlist_id']}" if ser.get('playlist_id') else '',
                                  f"🔔 {'Subscribe karein' if HI else 'Subscribe for more'}: https://www.youtube.com/{ch}?sub_confirmation=1" if ch else ''] if x)
    tags = ' '.join(seo.cap_hashtags(U.get('hashtags') or ser_all.get('hashtags', '')))
    # affiliate links (owner's decision, 2026-11-22: earn from the same work before ads switch on): script.json
    # "upload.products": [{ "name", "asin" (Amazon US) | "url" }]; the Amazon tag lives in channel/series.json
    # "channel.amazon_tag" (a public ID, not a secret). Amazon and the FTC require the disclosure line.
    tag_id = (SJ.get('channel') or {}).get('amazon_tag', '')
    if U.get('products') and not tag_id: print('WARNING: upload.products set but channel/series.json has no channel.amazon_tag: links carry no affiliate tag (the owner signs up for Amazon Associates and sends the tag)')
    prods = [(p['name'], p.get('url') or (f"https://www.amazon.com/dp/{p['asin']}" + (f'?tag={tag_id}' if tag_id else ''))) for p in U.get('products', []) if p.get('url') or p.get('asin')]
    # India (2026-11-22): "asin_in" adds the Amazon.in listing with the India tag (channel.amazon_tag_in), for Indian viewers
    tag_in = (SJ.get('channel') or {}).get('amazon_tag_in', '')
    prods += [(f"{p['name']} (India)", f"https://www.amazon.in/dp/{p['asin_in']}" + (f'?tag={tag_in}' if tag_in else '')) for p in U.get('products', []) if p.get('asin_in')]
    shop = ('Products mentioned\n' + '\n'.join(f'{n}: {u}' for n, u in prods) + ('\nAs an Amazon Associate we earn from qualifying purchases.' if tag_id and any('amazon.' in u for _, u in prods) else '')) if prods else ''
    links = list(dict.fromkeys(links))
    # a cloned narrator from a licensed voice corpus carries its own credit (CC BY needs it; the Hindi narrator, 2026-11-27)
    vr = Path(str(S.get('voice_ref', ''))).expanduser() if S.get('voice_ref') and not str(S['voice_ref']).startswith('kokoro:') else None
    vsrc = next((q for q in ([vr / 'source.json', vr.parent / 'source.json'] if vr else []) if q.exists()), None)
    voice_credit = json.loads(vsrc.read_text()).get('credit', '') if vsrc else ''
    faq = '\n\n'.join(f"{f['q']}\n{f['a']}" for f in SEO.get('faq', [])[:3])
    # data/credits.json: credit lines other tools write (mapdata.py: the satellite picture and the borders' source)
    cj = P / 'data/credits.json'; extra = json.loads(cj.read_text()) if cj.exists() else []
    # "upload.disclaimer" sits right under the opening, above "...more" (a dramatised conversation says so there, 2026-11-30)
    compose = lambda: '\n\n'.join(p for p in [lead, U.get('intro') or paras[0], U.get('disclaimer', ''), SEO.get('in_video', ''), ('Quick answers\n\n' + faq) if faq else '', grow, shop, ('Chapters\n' + '\n'.join(chapters)) if chapters else '',
                                   ('Sources\n' + '\n'.join(links)) if links else '',
                                   ('Photos: ' + ', '.join(sorted({f"{x['author']} ({x['provider']})" for x in photos if x.get('author')}))) if photos else '',
                                   '\n'.join(extra),
                                   ('3D models and skies\n' + '\n'.join(f"{m['name']} by {m['author']}, {m['license']}: {m['url']}" for m in models)) if models else '',
                                   aiclip.CREDIT + ' (labelled "AI illustration" on screen).' if ai_used else '', voice_credit,
                                   'Animations and reconstructions are illustrations.', tags] if p)   # YouTube shows the first three hashtags above the title
    # YouTube's limit is 5000 characters: drop source links from the end, never the credits, links or hashtags (a plain cut
    # at 4990 chopped the airlines video's photo credits and hashtags, 2026-11-22)
    desc = compose()
    while len(desc) > 4990 and len(links) > 3: links.pop(); desc = compose()
    (out / f'{name}.description.txt').write_text(desc[:4990] + '\n', encoding='utf-8')   # the cut only bites if even 3 sources do not fit
    # Reels reposts (owner's decision, 2026-11-22: every Short also goes to Instagram and Facebook Reels): Instagram captions
    # can't hold links, so they point to the bio; Facebook captions can, so they carry the YouTube link and the products
    reels = ''
    if S.get('format') != 'wide':
        head = re.sub(r'\s*#shorts\b', '', S.get('title', name), flags=re.I).strip()
        base = (SEO.get('reels_hashtags') or [t for t in tags.split() if t.lower() != '#shorts'])[:4]   # seo.py picks discovery tags for Reels
        yt = rel.get('url') or (f'https://www.youtube.com/{ch}' if ch else '')
        # the Page had 0 followers after ~500 Reel plays (2026-12-06): Stars and content monetisation count followers, so ask
        follow = 'Aisi aur videos ke liye Page ko Follow karein.' if HI else 'Follow the Page for more on how things really work.'
        reels = '\n\n'.join(p for p in ['INSTAGRAM', head, U.get('intro') or paras[0], f'Full story on YouTube: {ch} (link in bio)' if ch else '',
                                        ' '.join(base + ['#reels']), 'FACEBOOK', head, U.get('intro') or paras[0],
                                        f"▶ {rel['title'] if rel.get('url') else 'More on YouTube'}: {yt}" if yt else '', follow, shop, ' '.join(base[:3])] if p)
        (out / f'{name}.reels.txt').write_text(reels + '\n', encoding='utf-8')
    print(f'{out}/{name}.srt · .vtt · .transcript.txt · .upload.txt · .description.txt' + (' · .reels.txt' if reels else '') + f' ({len(cues)} caption cues)')


if __name__ == '__main__':
    main()
