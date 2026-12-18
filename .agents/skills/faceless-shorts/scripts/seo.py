"""YouTube SEO for one video (stdlib only): keywords, hashtags, tags and description blocks, then deliver.py again.

  scripts/py scripts/seo.py <video-folder> [--offline] [--no-deliver]

Run by build.py right after `deliver`. Reads script.json (title, strategy.search, chapters, lines, upload) and YouTube's search
autocomplete (free, one request per second, cached in <video>/data/seo-cache.json; --offline or a network failure uses the
cache only). Writes script.json "upload": "seo" { primary, secondary, questions, faq, in_video, reels_hashtags }, "hashtags"
(3-5: broad, topic, series/brand, then extras; Shorts also carry #shorts) and "tags" (10-15, at most 500 characters), then
re-runs deliver.py so renders/<name>.description.txt picks them up. It checks (warns, never rewrites) the title and the opening of
the description for the primary keyword, and warns when "upload.localizations" (hi, es titles and descriptions, written by
whoever builds the video: this tool never machine-translates) is missing. "upload.seo.locked": true keeps hand-written SEO as is
(checks still run). Limits come from YouTube: title 100 characters (we keep 60), description 5000, tags 500 in total, hashtags
ignored past 15, and its spam policy penalises keyword stuffing, so the description only gets natural sentences.
"""
import argparse, json, re, subprocess, sys, time, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
STOP = set('a an the of to in on for and or is are was were be do does did why how what who when which will can would should it its '
           'this that these those my your you we our i with from by at as vs not no so than then into about after before'.split())
# Hinglish function words: Hindi-channel searches are typed in Latin script ("car pani me doob jaye to kya kare"), and without
# these a hashtag could be built from filler pairs such as #KyaKare (2026-11-26)
STOP |= set('kya kaise kyu kyun kare karen karna karte karta hai hain ho hota hoga me mein main se ka ki ke ko par aur agar '
            'jaye jaaye jab tab toh bhi ye yeh wo woh apna apni aap'.split())
QUESTION_WORDS = ('why', 'how', 'what', 'who', 'is', 'are', 'does', 'do', 'did', 'will', 'can', 'should', 'when', 'which')
# a broad hashtag per series (the first of the three YouTube shows above the title), discovery tags for Reels; series.json may
# override with "broad_hashtag", "brand_hashtag" and "reels_hashtags"
BROAD = {'ai-unmasked': '#AI', 'makes-money': '#Money', 'dark-files': '#Tech', 'game-money': '#Gaming', 'internet-breakdowns': '#Internet', 'worth-it': '#Tech'}
DISCOVERY = {'ai-unmasked': ['#ArtificialIntelligence', '#TechNews'], 'makes-money': ['#PersonalFinance', '#MoneyTips'],
             'dark-files': ['#TechNews', '#Cybersecurity'], 'game-money': ['#GamingNews', '#Gamers'],
             'internet-breakdowns': ['#TechNews', '#Internet'], 'worth-it': ['#TechDeals', '#BuyingGuide']}
# common misspellings and spellings people type, turned into extra tags
MISSPELL = {'electricity': 'electricty', 'center': 'centre', 'centers': 'centres', 'nvidia': 'nividia', 'cybersecurity': 'cyber security',
            'semiconductor': 'semi conductor', 'semiconductors': 'semi conductors', 'chips': 'chip', 'tsmc': 'taiwan semiconductor'}
MAX_HASHTAGS, MAX_TAG_CHARS, MAX_TITLE = 15, 500, 60


# ---------- pure helpers (tested offline) ----------
def stem(w):
    w = w.lower().replace('centre', 'center')
    w = w[:-3] + 'y' if w.endswith('ies') and len(w) > 4 else w
    return (w[:-1] if w.endswith('s') and len(w) > 3 else w)[:6]


def stems(text):
    return {stem(w) for w in re.findall(r"[a-z0-9$%]+", text.lower().replace("'", '')) if w not in STOP}


FILLER = {'explained', 'explain', 'meaning', 'today', 'news', 'update', 'latest', 'new', '2024', '2025', '2026', '2027'}   # search modifiers a script need not repeat
# the verb that ends a question search ("how do undersea cables work"): without this the head pair was #CablesWork (2026-11-28)
QUESTION_VERBS = {'work', 'works', 'working', 'happen', 'happens', 'happened', 'make', 'made', 'get', 'go', 'start', 'started', 'end'}


def coverage(phrase, text_stems):
    """share of the phrase's content words (loosely stemmed) that the text uses; search modifiers such as "explained" or "2026" are ignored"""
    ps = stems(' '.join(w for w in phrase.lower().split() if w not in FILLER))
    return len(ps & text_stems) / len(ps) if ps else 0.0


def clean_title(title):
    return re.sub(r'\s*#\w+', '', title).strip()


def camel(words):
    return '#' + ''.join(w[:1].upper() + w[1:] for w in words)


def valid_hashtag(h):
    return bool(re.fullmatch(r'#[A-Za-z0-9_]*[A-Za-z][A-Za-z0-9_]*', h)) and len(h) <= 30


def cap_hashtags(tags, limit=MAX_HASHTAGS):
    """unique (case-insensitive) hashtags in order, at most `limit`: YouTube ignores every hashtag when a video has more than 15"""
    seen, out = set(), []
    for h in (tags.split() if isinstance(tags, str) else tags):
        if h.startswith('#') and valid_hashtag(h) and h.lower() not in seen:
            seen.add(h.lower()); out.append(h)
    return out[:limit]


def tag_chars(tags):
    """YouTube's count: the characters of every tag (+2 quotes when it has a space) and the commas between them"""
    return sum(len(t) + (2 if ' ' in t else 0) for t in tags) + max(0, len(tags) - 1)


def build_tags(primary, existing, secondary, channel, series, variants, limit=MAX_TAG_CHARS):
    """10-15 tags within `limit` characters: primary first, then the builder's own, the secondary phrases, and reserved slots
    for the channel, the series and misspellings; the lowest-priority core tags drop first when over the limit"""
    seen, core = set(), []
    for t in [primary] + list(existing) + list(secondary):
        t = t.strip()
        if t and t.lower() not in seen: seen.add(t.lower()); core.append(t)
    reserved = []
    for t in [channel, series] + list(variants):
        if t and t.lower() not in seen: seen.add(t.lower()); reserved.append(t)
    reserved = reserved[:4]
    tags = core[:15 - len(reserved)] + reserved
    while tag_chars(tags) > limit and len(tags) > 1:
        tags.pop(len(tags) - len(reserved) - 1 if len(tags) > len(reserved) + 1 else len(tags) - 1)
    return tags


def description_opening(desc, n=150):
    """what shows above '...more' and in search: the first ~150 characters of the first prose line (links are skipped)"""
    for line in desc.splitlines():
        if line.strip() and not line.startswith(('▶', '🔔', 'http')): return line.strip()[:n]
    return ''


def parse_suggestions(raw):
    try: data = json.loads(raw)
    except ValueError: return []
    return [s for s in data[1] if isinstance(s, str)] if isinstance(data, list) and len(data) > 1 and isinstance(data[1], list) else []


def fetch_autocomplete(q):
    url = 'https://suggestqueries.google.com/complete/search?' + urllib.parse.urlencode({'client': 'firefox', 'ds': 'yt', 'q': q})
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=15) as r:
        return parse_suggestions(r.read().decode('utf-8', 'replace'))


def research(queries, cache, fetch=fetch_autocomplete, offline=False, pause=1.0):
    """suggestions per query: from the cache, else the network (one request a second); a failed request is warned about, not fatal"""
    out, warns, last, missed = {}, [], 0.0, 0
    for q in queries:
        if q in cache: out[q] = cache[q]; continue
        if offline: missed += 1; continue
        wait = pause - (time.time() - last)
        if wait > 0 and last: time.sleep(wait)
        try:
            out[q] = fetch(q)
            if out[q]: cache[q] = out[q]   # an empty answer may be a hiccup: not cached
        except Exception as e: warns.append(f'autocomplete failed for "{q}": {e}')
        last = time.time()
    if missed: warns.append(f'offline: {missed} queries have no cached suggestions')
    return out, warns


def score_phrases(seeds, suggestions):
    """phrase -> score: a suggestion earns more the higher it ranks and the more queries show it; a seed phrase (from the
    hand-researched strategy.search) earns a base point, since it is a query we found people use"""
    sc = {}
    for s in seeds: sc[s.lower()] = sc.get(s.lower(), 0) + 2
    for sugg in suggestions.values():
        for r, p in enumerate(sugg):
            p = p.lower().strip()
            if 2 <= len(p.split()) <= 8: sc[p] = sc.get(p, 0) + max(1, 10 - r)
    return sc


def pick_keywords(sc, text_stems, seeds):
    """primary = the highest-scoring phrase the script really covers (>= 75% of its words); secondary = up to 10 more, covered
    >= 60% and not a near-copy of one already chosen; questions = covered suggestions that start with a question word"""
    ranked = sorted(sc, key=lambda p: (-sc[p], len(p)))
    covered = [p for p in ranked if coverage(p, text_stems) >= 0.85]
    primary = covered[0] if covered else (seeds[0].lower() if seeds else '')
    chosen, secondary = [stems(primary)], []
    for p in ranked:
        if p == primary or p.split()[0] in QUESTION_WORDS or coverage(p, text_stems) < 0.85 or len(p.split()) > 6: continue
        ps = stems(p)
        if any(len(ps & c) / max(1, len(ps | c)) >= 0.4 for c in chosen): continue
        chosen.append(ps); secondary.append(p)
        if len(secondary) == 10: break
    questions = [p for p in ranked if p.split()[0] in QUESTION_WORDS and coverage(p, text_stems) >= 0.85 and len(p.split()) >= 5][:6]
    return primary, secondary, questions


def question_queries(seeds):
    """'why' and 'how' plus the first content words of the first two seeds: the questions people ask about the topic"""
    out = []
    for x in seeds[:2]:
        w = [t for t in re.findall(r'[a-z]+', x.lower()) if t not in STOP and t not in QUESTION_WORDS][:2]
        out += [f'{q} {" ".join(w)}' for q in ('why', 'how') if w]
    return out


def sentences(text):
    return [s.strip() for s in re.split(r'(?<=[.?!])\s+', re.sub(r'\s+', ' ', text)) if len(s.strip()) > 25]


def answer_for(question, sents, avoid=''):
    """the narration sentence that shares the most words with the question (>= 2), preferring one not already in the intro"""
    qs, best = stems(question), (0, '')
    for s in sents:
        n = len(qs & stems(s)) - (1 if s in avoid else 0)
        if n > best[0] and not s.endswith('?'): best = (n, s)
    a = best[1]
    need = max(2, -(-len(qs) * 6 // 10))   # at least 60% of the question's words, so the answer really answers it
    return (a if len(a) <= 230 else a[:227].rsplit(' ', 1)[0] + '...') if best[0] >= need else ''


def make_faq(questions, sents, intro='', n=3):
    faq = []
    for q in questions:
        a = answer_for(q, sents, intro)
        if a and a not in [f['a'] for f in faq]: faq.append({'q': acronyms(re.sub(r'\s+(19|20)\d\d$', '', q.rstrip('?'))[:1].upper() + re.sub(r'\s+(19|20)\d\d$', '', q.rstrip('?'))[1:]) + '?', 'a': a})
        if len(faq) == n: break
    return faq if len(faq) >= 2 else []   # one lonely answer is not a FAQ


def acronyms(text):
    return re.sub(r'\b(ai|pjm|tsmc|gpu|cpu|ram|ssd|usb)\b', lambda m: m.group(1).upper(), text)


def in_video_text(U, primary):
    """the "In this video" paragraph is written by the video's producer in "upload.summary" (2026-11-23: sentences built from
    autocomplete fragments read like a robot wrote them, e.g. "This video explains ai data centers electricity bills"); it is
    used only when it names the primary keyword (or its words), and left out when missing: none beats a robotic one"""
    text = (U.get('summary') or '').strip(); words = [w for w in primary.lower().split() if len(w) > 3]
    if not text: return '', ['upload.summary missing: write 2-3 natural sentences that use the primary keyword (no paragraph is added without it)']
    hit = primary.lower() in text.lower() or sum(w in text.lower() for w in words) >= max(1, len(words) - 1)
    return text, ([] if hit else [f'upload.summary does not use the primary keyword "{primary}"'])


def topic_hashtags(existing, broad, brand, primary, secondary, suggestions, text_stems, short=False):
    """topic hashtags: the builder's own first, then CamelCase pairs from the primary and secondary phrases that people also type
    (they appear in autocomplete) and the script really covers; none that the script does not mention"""
    skip = {broad.lower(), brand.lower(), '#shorts'}
    out = [h for h in existing if h.lower() not in skip and valid_hashtag(h)]
    seen_text = ' '.join(p.lower() for s in suggestions.values() for p in s)
    cands = []
    for ph in [primary] + secondary:
        w = [x for x in re.findall(r'[a-z0-9]+', ph) if x not in STOP and x not in FILLER]
        if ph.split()[:1] and ph.split()[0] in QUESTION_WORDS:
            while w and w[-1] in QUESTION_VERBS: w.pop()
        if len(w) >= 2 and ' '.join(w[-2:]) in seen_text and coverage(' '.join(w[-2:]), text_stems) == 1 and w[-2] != 'ai':
            cands.append(camel(w[-2:]))   # the head noun phrase ("data centers"), not an arbitrary pair
    words = lambda h: stems(' '.join(re.findall(r'[A-Z]+(?![a-z])|[A-Z][a-z0-9]*|[a-z0-9]+', h)))
    final = []
    for h in dict.fromkeys(out + cands):   # drop near-duplicates (#ElectricBill and #ElectricityBills)
        if h.lower() in skip or not valid_hashtag(h) or any(len(words(h) & words(f)) / len(words(h) | words(f)) >= 0.5 for f in final): continue
        final.append(h)
    return final


def variants_of(phrases):
    out = []
    for ph in phrases:
        for w, v in MISSPELL.items():
            if re.search(rf'\b{w}\b', ph): out.append(re.sub(rf'\b{w}\b', v, ph, count=1))
        m = re.search(r'\b([a-z]+) (center|centers)\b', ph)
        if m: out.append(ph.replace(m.group(0), m.group(1) + m.group(2)))
    return list(dict.fromkeys(out))


def check_title(title, primary, opening):
    """(where the primary keyword or a close variant shows, warnings)"""
    warns, ts = [], stems(clean_title(title))
    where = 'title' if coverage(primary, ts) >= 0.6 else ('description opening' if coverage(primary, stems(opening[:60])) >= 0.6 else '')
    if len(title) > MAX_TITLE: warns.append(f'title is {len(title)} characters (keep it at {MAX_TITLE} or fewer)')
    if not where: warns.append(f'primary keyword "{primary}" is not in the title or the first 60 characters of the description; consider working it into the title or intro (the shock title is not rewritten)')
    return where, warns


def check_localizations(U, lang):
    """a translated title only for a language the video can be heard in ("upload.audio_langs"): youtube.py sends no other, because a
    title the viewer can read over audio they cannot follow brings the wrong audience (owner, 2026-12-03)"""
    loc, heard, warns = U.get('localizations') or {}, set(U.get('audio_langs') or []), []
    for k, v in loc.items():
        if k.split('-')[0] != lang[:2] and k.split('-')[0] not in heard:
            warns.append(f'localization "{k}" is not sent: the video has no {k} audio (add it to upload.audio_langs only with a dubbed track)')
        if not v.get('title') or len(v['title']) > 100 or len(v.get('description', '')) > 5000: warns.append(f'localization "{k}" needs a title of at most 100 characters and a description of at most 5000')
    return warns


# ---------- the step ----------
def load_series(P, key):
    reg = P.resolve().parents[1] / 'channel/series.json'
    SJ = json.loads(reg.read_text()) if reg.exists() else {}
    return (SJ.get('series') or {}).get(key, {}), (SJ.get('channel') or {})


def channel_name(P, key):
    """the channel's own name for its tag: script.json "channel" names one in channel/series.json "channels" (Mechanism's
    first Short was tagged "Peel the Stack", 2026-12-03); the English channel otherwise"""
    reg = P.resolve().parents[1] / 'channel/series.json'
    SJ = json.loads(reg.read_text()) if reg.exists() else {}
    return ((SJ.get('channels') or {}).get(key or '') or {}).get('name') or 'Peel the Stack'


def run(P, offline=False, fetch=fetch_autocomplete, deliver=True, pause=1.0):
    S = json.loads((P / 'script.json').read_text()); U = S.setdefault('upload', {}); short = S.get('format') != 'wide'
    ser, ch = load_series(P, S.get('series', '')); key = S.get('series', ''); warns = []
    narration = ' '.join(ln['text'] for ln in S.get('lines', [])); title = S.get('title', P.name)
    text_stems = stems(narration + ' ' + clean_title(title) + ' ' + U.get('intro', ''))   # what the video itself says: a phrase the script never uses is not "answered" 
    seeds = [x.strip() for x in ((S.get('strategy') or {}).get('search') or '').split(';') if x.strip()]
    # long queries get few suggestions, so each seed is also asked as its first 3 words
    queries = list(dict.fromkeys(sum([[x, ' '.join(x.split()[:3])] for x in seeds[:4]], []) + [clean_title(title)] + question_queries(seeds)))
    cj = P / 'data/seo-cache.json'; cache = {k: v for k, v in json.loads(cj.read_text()).items() if v} if cj.exists() else {}
    sugg, w = research(queries, cache, fetch, offline, pause); warns += w
    if cache and (not cj.exists() or json.loads(cj.read_text()) != cache):
        cj.parent.mkdir(exist_ok=True); cj.write_text(json.dumps(cache, indent=1, ensure_ascii=False) + '\n')
    seo = U.get('seo') or {}
    if not seo.get('locked'):
        if not sugg: warns.append('no autocomplete data: keywords come from strategy.search only (run online once)')
        primary, secondary, questions = pick_keywords(score_phrases(seeds, sugg), text_stems, seeds or [clean_title(title)])
        intro = U.get('intro') or ''
        seo = {'primary': primary, 'secondary': secondary, 'questions': questions, 'faq': make_faq(questions, sentences(narration), intro),
               'in_video': in_video_text(U, primary)[0]}
    primary = seo['primary']
    broad = ser.get('broad_hashtag') or BROAD.get(key, '#Tech')
    name = ser.get('playlist', '').split(':')[0]
    brand = ser.get('brand_hashtag') or (camel(re.findall(r'[A-Za-z0-9]+', name)) if name and len(name) <= 20 else '#PeelTheStack')
    existing = [h for h in (U.get('hashtags') or '').split()]
    topics = topic_hashtags(existing, broad, brand, primary, seo.get('secondary', []), sugg, text_stems, short)
    tags_h = [broad] + topics[:1] + [brand] + topics[1:3] + (['#shorts'] if short and '#shorts' not in title.lower() else [])
    hashtags = cap_hashtags(tags_h)[:5]
    if seo.get('locked') and existing: hashtags = cap_hashtags(existing)[:5]   # locked SEO keeps the builder's own hashtags (they were rewritten on every run, 19 Dec)
    if short and '#shorts' not in title.lower() and '#shorts' not in [h.lower() for h in hashtags]: hashtags = hashtags[:4] + ['#shorts']
    if len(hashtags) < 3: warns.append('fewer than 3 hashtags')
    reels = cap_hashtags([topics[0] if topics else '', broad] + (ser.get('reels_hashtags') or DISCOVERY.get(key, [])) + topics[1:2])[:5] if short else []
    seo['reels_hashtags'] = reels
    variants = variants_of([primary] + seo.get('secondary', []))
    tags = build_tags(primary, U.get('tags') or [], seo.get('secondary', []), channel_name(P, S.get('channel')), name, variants)
    if len(tags) < 10: warns.append(f'only {len(tags)} tags (aim for 10-15)')
    U['seo'] = {**seo, 'checked': time.strftime('%Y-%m-%d')}
    U['hashtags'] = ' '.join(hashtags); U['tags'] = tags
    where, tw = check_title(title, primary, U.get('intro') or narration[:150]); warns += tw
    opening = (U.get('intro') or narration)[:150]
    if coverage(primary, stems(opening)) < 0.6: warns.append(f'the first 150 characters of the description (upload.intro) do not use "{primary}"; start the intro with it, naturally')
    if not short and len(seo.get('faq', [])) < 2: warns.append('fewer than 2 FAQ answers found in the script for the suggested questions; write upload.seo.faq by hand (then set "locked": true)')
    warns += check_localizations(U, S.get('lang', 'en-us'))
    warns += in_video_text(U, primary)[1]
    if len(U['intro'] if U.get('intro') else '') > 1500: warns.append('upload.intro is very long')
    raw = (P / 'script.json').read_text()
    (P / 'script.json').write_text(json.dumps(S, indent=1, ensure_ascii=False) + ('\n' if raw.endswith('\n') else ''))   # keep the file's own ending
    if deliver:
        r = subprocess.run([sys.executable, str(HERE / 'deliver.py'), str(P)], capture_output=True, text=True)
        if r.returncode: print(r.stdout + r.stderr); raise SystemExit('SEO stopped: deliver.py failed')
    print(f'SEO {P.name}: primary "{primary}" in {where or "NOT in title/opening"} · {len(hashtags)} hashtags ({" ".join(hashtags)}) · '
          f'{len(tags)} tags, {tag_chars(tags)} characters · {len(seo.get("secondary", []))} secondary · {len(seo.get("faq", []))} FAQ answers')
    for x in warns: print(f'WARNING: {x}')
    print(f'SEO OK ({len(warns)} warnings)')
    return warns


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--offline', action='store_true'); ap.add_argument('--no-deliver', action='store_true')
    a = ap.parse_args(); run(Path(a.project), a.offline, deliver=not a.no_deliver)


if __name__ == '__main__':
    main()
