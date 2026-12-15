"""Daily trend and breakout radar (Python standard library; no keys, no logins, never the channel's YouTube API quota).

  python3 channel/radar.py            (or: python3 channel/topics.py radar)
  python3 channel/radar.py --offline  re-rank from today's cache only, no network

Writes channel/radar/<date>.md and .json: the 15 topics with the best chance of a breakout this week.

Signals (all read-only, spaced requests, hard request cap, stops at the first rate limit; raw responses cached per
day in channel/radar/.cache/, gitignored):
  YOUTUBE  search pages (ytInitialData, as docs/research/youtube-demand.md) for each seed in topics.json "radar",
           sorted by views, uploaded this month (and this week for news-driven topics). Subscriber counts come from
           the channel pages of the freshest top results (capped).
  NEWS     Google News RSS (US, last 48 h) for "news_queries"; headlines with no seed become topics of their own.
  TRENDS   Google Trends daily trending searches (US and UK RSS feeds); skipped if a feed fails. A trend that
           matches a topic adds to its news signal.
  WIKI     Wikipedia's most-read English articles of the previous day (Wikimedia pageviews API, official and
           free): what people are trying to understand right now. A match counts like a Trends match.

Score of a topic (higher = better; see score_topic):
  outlier   for each video of the last 30 days with views >= 5x its channel's subscribers:
              log2(1 + views/subs/5), x1.5 when the channel has under 100K subscribers; summed, capped at 6
  pace      log10(1 + median views/day of the 3 freshest-top results / 100), capped at 3
  news      1.5 * (1 - headline age / 48 h) for the newest matching headline, +0.5 if 3+ headlines or a Trends match
  stakes    1.5 * share of US/UK keywords hit (words in "us_uk_words", max 1), judged on the topic and its headlines
  crowding  divide by (1 + 0.5 * results from channels over 1M subscribers among the fresh top results)
  score = (2 * outlier + pace + news + stakes) / crowding
Channels with hidden subscribers are unknown: they add no outlier points and no crowding. Search shows only a
snapshot (an Indian IP, hl=en gl=US), so treat the ranking as a shortlist for Claude's judgement, not a verdict.
Titles and angles are drafts built from templates and the real numbers found; the coordinator sharpens them
against AGENTS.md "Shock and curiosity first" before use.
"""
import datetime, hashlib, json, math, re, statistics, sys, time
import urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE / 'radar'
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9'}
YT_COOKIE = {'Cookie': 'CONSENT=YES+1; SOCS=CAI'}
WIKI_UA = {'User-Agent': 'PeelTheStackRadar/1.0 (daily topic research; python urllib)'}   # Wikimedia asks API clients to identify themselves
WIKI_SKIP = re.compile(r'^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Talk:|Category:|Template:|User:|-$|XXX)')   # consent wall bypass, YouTube only: Google News answers 429 to it
SP_MONTH, SP_WEEK = 'CAMSAggE', 'CAMSAggD'   # sort by views + uploaded this month / this week
MAX_CHANNEL_FETCHES = 45


class RateLimited(Exception):
    pass


class Fetcher:
    """Cached, spaced, capped HTTP GET. Raises RateLimited at 429/403 or when the budget is spent."""
    def __init__(self, cache, delay, budget, offline=False):
        self.cache, self.delay, self.budget, self.offline, self.used, self.last = cache, delay, budget, offline, 0, 0.0
        cache.mkdir(parents=True, exist_ok=True)

    def get(self, url):
        f = self.cache / (hashlib.sha1(url.encode()).hexdigest() + '.txt')
        if f.exists(): return f.read_text()
        if self.offline: raise RateLimited('offline and not cached')
        if self.used >= self.budget: raise RateLimited(f'request cap {self.budget} reached')
        wait = self.delay - (time.time() - self.last)
        if wait > 0: time.sleep(wait)
        self.used += 1; self.last = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=WIKI_UA if 'wikimedia.org' in url else {**UA, **(YT_COOKIE if 'youtube.com' in url else {})}), timeout=30) as r: text = r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (429, 403, 503): raise RateLimited(f'HTTP {e.code} from {urllib.parse.urlparse(url).netloc}')
            raise
        f.write_text(text); return text


def number(text):
    m = re.search(r'([\d.,]+)\s*([KMB]?)', text or '')
    return int(float(m.group(1).replace(',', '')) * {'': 1, 'K': 1e3, 'M': 1e6, 'B': 1e9}[m.group(2)]) if m else 0


def age_days(text):
    m = re.search(r'(\d+)\s*(second|minute|hour|day|week|month|year)', text or '')
    if not m: return 30.0
    return max(0.04, int(m.group(1)) * {'second': 1 / 86400, 'minute': 1 / 1440, 'hour': 1 / 24, 'day': 1, 'week': 7, 'month': 30, 'year': 365}[m.group(2)])


def search_videos(html):
    """Long videos (2-40 min) from a results page: dicts with title, views, age_days, channel, channel_id, id."""
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S); out = []
    def walk(o):
        if isinstance(o, dict):
            v = o.get('videoRenderer')
            if v:
                length = v.get('lengthText', {}).get('simpleText', ''); parts = [int(x) for x in length.split(':')] if length else []
                if 120 <= sum(p * 60 ** i for i, p in enumerate(reversed(parts))) <= 2400:
                    own = (v.get('ownerText') or v.get('longBylineText') or {}).get('runs', [{}])[0]
                    out.append({'title': v['title']['runs'][0]['text'], 'views': number(v.get('viewCountText', {}).get('simpleText')),
                                'age_days': age_days(v.get('publishedTimeText', {}).get('simpleText')), 'channel': own.get('text', ''),
                                'channel_id': own.get('navigationEndpoint', {}).get('browseEndpoint', {}).get('browseId', ''), 'id': v['videoId']})
            for x in o.values(): walk(x)
        elif isinstance(o, list):
            for x in o: walk(x)
    if m: walk(json.loads(m.group(1)))
    return out


def subscribers(html):
    m = re.search(r'([\d.,]+[KMB]?)\s+subscribers', html)
    return number(m.group(1)) if m else None


def rss_items(xml_text):
    try: root = ET.fromstring(xml_text)
    except ET.ParseError: return []
    return [{c.tag.split('}')[-1]: (c.text or '').strip() for c in it} for it in root.iter('item')]


def headlines(fetcher, queries, now):
    out = []
    for q in queries:
        url = 'https://news.google.com/rss/search?' + urllib.parse.urlencode({'q': q + ' when:2d', 'hl': 'en-US', 'gl': 'US', 'ceid': 'US:en'})
        for it in rss_items(fetcher.get(url))[:6]:
            try: hours = (now - parsedate_to_datetime(it['pubDate'])).total_seconds() / 3600
            except (KeyError, TypeError, ValueError): hours = 24
            title = re.sub(r'\s+-\s+[^-]+$', '', it.get('title', ''))   # drop " - Publisher"
            out.append({'title': title, 'hours': max(0, hours), 'source': it.get('source', ''), 'query': q})
    return out


def trends(fetcher, geo='US'):
    try: return [{'title': it['title'], 'traffic': it.get('approx_traffic', ''), 'geo': geo} for it in rss_items(fetcher.get(f'https://trends.google.com/trending/rss?geo={geo}'))]
    except (RateLimited, urllib.error.URLError, KeyError): return []


def wiki_articles(json_text, limit=30):
    """Top English Wikipedia articles from a pageviews 'top' response, minus site pages. Pure: no network."""
    try: arts = json.loads(json_text)['items'][0]['articles']
    except (ValueError, KeyError, IndexError, TypeError): return []
    return [{'title': a['article'].replace('_', ' '), 'views': a.get('views', 0)} for a in arts if not WIKI_SKIP.match(a.get('article', ''))][:limit]


def wiki_top(fetcher, now):
    """Yesterday's list, or the day before's when Wikimedia has not published yesterday yet (early UTC hours)."""
    for back in (1, 2):
        day = (now - datetime.timedelta(days=back)).strftime('%Y/%m/%d')
        try: arts = wiki_articles(fetcher.get(f'https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/{day}'))
        except RateLimited: return []
        except urllib.error.URLError: continue
        if arts: return arts
    return []


STOP = set('the a an of to in on for and or is are was how why what who when with from by at as it its this that new says say will could may after over about into vs'.split())
SERIES_WORDS = {'ai-unmasked': 'ai openai chatgpt nvidia chip gpu data center model llm anthropic', 'makes-money': 'price prices subscription fee fees revenue profit costco amazon walmart shrinkflation',
                'internet-breakdowns': 'outage cloudflare aws cable breach down cloud', 'dark-files': 'hack hacker hacked cyberattack ransomware scam deepfake stolen leak',
                'game-money': 'gta game games steam xbox playstation nintendo studio', 'worth-it': 'iphone ram ssd tariff laptop worth phone',
                'invented': 'invented invention built impossible engineering biggest inside how made'}


def words(text): return {w for w in re.findall(r"[a-z0-9$£]+", text.lower()) if w not in STOP and len(w) > 2}


def match(title, topic_words):
    return len(words(title) & topic_words) >= max(2, min(3, len(topic_words) // 2))


def guess_series(text):
    w = words(text); best = max(SERIES_WORDS, key=lambda s: len(w & set(SERIES_WORDS[s].split())))
    return best if w & set(SERIES_WORDS[best].split()) else 'ai-unmasked'


def stakes_share(text, us_words):
    t = ' ' + text.lower() + ' '
    return min(1.0, sum(1 for w in us_words if w in t) / 2)


def score_topic(t, us_words):
    """t: {'name', 'videos': [{views, age_days, subs|None, ...}], 'news': [{title, hours}], 'trend': bool}.
    Returns (score, parts) following the formula in the module docstring. Pure: no network, no clock."""
    fresh = [v for v in t['videos'] if v['age_days'] <= 30]
    outliers = [v for v in fresh if v.get('subs') and v['views'] >= 5 * v['subs']]
    outlier = min(6.0, sum(math.log2(1 + v['views'] / v['subs'] / 5) * (1.5 if v['subs'] < 100_000 else 1) for v in outliers))
    top = sorted(fresh, key=lambda v: v['views'] / v['age_days'], reverse=True)[:3]
    pace = min(3.0, math.log10(1 + statistics.median([v['views'] / v['age_days'] for v in top]) / 100)) if top else 0.0
    news = 0.0
    if t['news']:
        news = 1.5 * max(0.0, 1 - min(h['hours'] for h in t['news']) / 48) + (0.5 if len(t['news']) >= 3 or t.get('trend') else 0)
    elif t.get('trend'): news = 0.5
    stakes = 1.5 * stakes_share(' '.join([t['name']] + [h['title'] for h in t['news']]), us_words)
    big = sum(1 for v in top if (v.get('subs') or 0) >= 1_000_000)
    crowding = 1 + 0.5 * big
    parts = {'outlier': round(outlier, 2), 'pace': round(pace, 2), 'news': round(news, 2), 'stakes': round(stakes, 2), 'crowding': crowding, 'outliers': len(outliers), 'big': big}
    return round((2 * outlier + pace + news + stakes) / crowding, 3), parts


def money(texts):
    for s in texts:
        m = re.search(r'[$£]\s?\d[\d,.]*\s?(?:billion|million|trillion|[bmk]\b)?|\d[\d,.]*\s?(?:%|percent)', s, re.I)
        if m: return m.group(0).strip()
    return None


def ideas(t):
    """Draft angle, 60-char title, format and staleness from templates and the real numbers found. Claude sharpens them."""
    name = t['name'].title(); num = money([h['title'] for h in t['news']] + [v['title'] for v in t['videos'][:5]])
    series = t['series']
    angle = {'ai-unmasked': 'Open on the cost or consequence for the viewer, then reveal who really controls it.',
             'makes-money': 'Open on the number the company hopes you never add up, then show where the money really comes from.',
             'internet-breakdowns': 'Open on what broke and how many people lost it, then show the single point of failure nobody planned for.',
             'dark-files': 'Open on the loss (money, data, trust), then rewind to the one mistake that allowed it.',
             'game-money': 'Open on the price or payout that sounds impossible, then show who actually gets paid.',
             'worth-it': 'Open on the gap between price and real cost, then give the viewer a clear verdict.',
             'invented': 'Open on the thing that looks impossible, in 3D, then build it piece by piece until the viewer sees how it works.'}[series]
    title = f'{num} and {name}: What They Are Not Telling You' if num else f'{name}: The Part Nobody Is Telling You'
    while len(title) > 60 and ' ' in name:   # shorten the topic name, never cut mid-word
        name = name.rsplit(' ', 1)[0]; title = f'{num} and {name}: The Part Nobody Says' if num else f'{name}: The Part Nobody Says'
    fresh_news = bool(t['news']) and min(h['hours'] for h in t['news']) <= 48
    long_ok = series in ('makes-money', 'internet-breakdowns', 'worth-it') or t['parts']['outliers'] >= 2
    fmt = 'both' if long_ok and fresh_news else ('long' if long_ok else 'Short')
    stale = 5 if fresh_news and not t['parts']['outliers'] else (10 if fresh_news else 21)
    return {'angle': angle, 'title': title, 'format': fmt, 'stale_in_days': stale}


def build(cfg, fetcher, now, log=print):
    rc = cfg['radar']; us = rc['us_uk_words']; topics = []; notes = []
    try:
        news = headlines(fetcher, rc['news_queries'], now)
    except RateLimited as e: news = []; notes.append(f'NEWS stopped: {e}')
    tr = trends(fetcher, 'US') + trends(fetcher, 'GB')
    if not tr: notes.append('TRENDS: feeds unavailable, skipped')
    wk = wiki_top(fetcher, now)
    if not wk: notes.append('WIKI: pageviews unavailable, skipped')
    for s in rc['seeds']: topics.append({'name': s['q'], 'series': s['series'], 'seed': True, 'videos': [], 'news': [], 'trend': False, 'week': False})
    taken = set()
    for h in news:   # headlines no seed matches become their own topics
        if any(match(h['title'], words(t['name'])) for t in topics) or h['title'] in taken: continue
        taken.add(h['title']); key = ' '.join(sorted(words(h['title']), key=len, reverse=True)[:4])
        topics.append({'name': key, 'series': guess_series(h['title']), 'seed': False, 'videos': [], 'news': [], 'trend': False, 'week': True, 'headline': h['title']})
    topics = topics[:len(rc['seeds']) + 14]
    for t in topics:
        tw = words(t['name']) | (words(t.get('headline', '')) if not t['seed'] else set())
        t['news'] = [h for h in news if match(h['title'], tw)]
        t['trend'] = any(match(x['title'], tw) for x in tr) or any(match(x['title'], tw) for x in wk)
        t['wiki'] = any(match(x['title'], tw) for x in wk)
        t['week'] = t['week'] or bool(t['news'])
    try:
        for t in sorted(topics, key=lambda t: (t['seed'], -len(t['news']))):   # news-driven first: the cap never starves them
            q = t.get('headline') or t['name']; q = ' '.join(q.split()[:8]) if not t['seed'] else q
            for sp in ([SP_WEEK, SP_MONTH] if t['week'] and not t['seed'] else [SP_MONTH]):
                html = fetcher.get('https://www.youtube.com/results?' + urllib.parse.urlencode({'search_query': q, 'sp': sp, 'hl': 'en', 'gl': 'US'}))
                t['videos'] += [v for v in search_videos(html) if v['id'] not in {x['id'] for x in t['videos']}]
        notes.append(f'YOUTUBE: {fetcher.used} requests')
    except RateLimited as e: notes.append(f'YOUTUBE stopped: {e}')
    subs, fetches = {}, 0   # subscriber counts for the freshest top results only
    try:
        for t in topics:
            for v in sorted([v for v in t['videos'] if v['age_days'] <= 30], key=lambda v: v['views'] / v['age_days'], reverse=True)[:5]:
                cid = v['channel_id']
                if not cid or cid in subs: continue
                if fetches >= MAX_CHANNEL_FETCHES: raise RateLimited('channel fetch cap reached')
                fetches += 1; subs[cid] = subscribers(fetcher.get('https://www.youtube.com/channel/' + cid))
    except RateLimited as e: notes.append(f'SUBSCRIBERS stopped: {e}')
    for t in topics:
        for v in t['videos']: v['subs'] = subs.get(v['channel_id'])
        t['score'], t['parts'] = score_topic(t, us); t.update(ideas(t))
    topics = [t for t in topics if t['videos'] or t['news']]
    topics.sort(key=lambda t: t['score'], reverse=True)
    return topics[:15], notes, tr, wk


def fmt_n(n): return f'{n / 1e6:.1f}M' if n >= 1e6 else (f'{n / 1e3:.1f}K' if n >= 1e3 else str(n))


def render(top, notes, tr, today, wk=()):
    L = [f'# Trend and breakout radar, {today}', '', 'Generated by `channel/radar.py`. Titles and angles are drafts: sharpen them with AGENTS.md "Shock and curiosity first"; verify every fact before use.', '']
    L += [f'- Run notes: {n}' for n in notes] + ['']
    for i, t in enumerate(top, 1):
        p = t['parts']
        L += [f'## {i}. {t["name"]} (score {t["score"]})', '', f'- **Series:** {t["series"]} · **Format:** {t["format"]} · **Goes stale in:** about {t["stale_in_days"]} days',
              f'- **Title idea:** {t["title"]}', f'- **Angle:** {t["angle"]}',
              f'- **Signals:** outliers {p["outliers"]} (pts {p["outlier"]}), pace pts {p["pace"]}, news pts {p["news"]}, US/UK stakes pts {p["stakes"]}, big channels in the fresh top {p["big"]}']
        for h in t['news'][:2]: L.append(f'- **News:** {h["title"]} ({h["hours"]:.0f} h old)')
        if t['trend']: L.append('- **Trending:** matches a Google Trends (US/UK) search or a most-read Wikipedia article today')
        top_v = sorted([v for v in t['videos'] if v['age_days'] <= 30], key=lambda v: (bool(v.get('subs') and v['views'] >= 5 * v['subs']), v['views'] / v['age_days']), reverse=True)[:3]
        for v in top_v:
            sub = v.get('subs'); ratio = f' · {v["views"] / sub:.0f}x' if sub else ''
            L.append(f'- **Video:** [{v["title"]}](https://youtu.be/{v["id"]}) · {fmt_n(v["views"])} views · {fmt_n(sub) + " subs" if sub else "subs unknown"}{ratio} · {v["age_days"]:.0f} d old · {v["channel"]}')
        L.append('')
    for geo, label in (('US', 'US'), ('GB', 'UK')):
        g = [x for x in tr if x.get('geo', 'US') == geo]
        if g: L += [f'## Google Trends, {label} (today)', ''] + [f'- {x["title"]} ({x["traffic"]})' for x in g[:15]] + ['']
    if wk: L += ['## Wikipedia, most-read articles yesterday (English)', '', 'What people are trying to understand right now: a famous subject here plus a "how it really works" angle is a candidate topic.', ''] + [f'- {x["title"]} ({fmt_n(x["views"])} views)' for x in wk[:20]] + ['']
    return '\n'.join(L)


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    cfg = json.loads((HERE / 'topics.json').read_text()); rc = cfg['radar']; now = datetime.datetime.now(datetime.timezone.utc); today = now.date().isoformat()
    f = Fetcher(OUT / '.cache' / today, rc['delay_s'], rc['max_requests'], offline='--offline' in argv)
    top, notes, tr, wk = build(cfg, f, now)
    OUT.mkdir(exist_ok=True)
    (OUT / f'{today}.md').write_text(render(top, notes, tr, today, wk) + '\n')
    (OUT / f'{today}.json').write_text(json.dumps({'date': today, 'notes': notes, 'topics': top}, indent=1) + '\n')
    print(OUT / f'{today}.md')


if __name__ == '__main__':
    main()
