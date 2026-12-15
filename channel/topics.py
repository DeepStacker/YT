"""Weekly topic signals for the channel (Python standard library, no keys or accounts).

  python3 channel/topics.py radar      daily breakout radar (channel/radar.py): channel/radar/<today>.md
  python3 channel/topics.py            writes channel/topics/<today>.md and prints its path

Three free signals, all read-only:
  ASK    what people type into YouTube search (autocomplete for each stem in topics.json "ask")
  WATCH  videos uploaded this month that got the most views for each "watch" search, with views per day
         (demand already proven by someone else's video; long videos only, Shorts and courses are skipped)
  NEWS   this week's most-upvoted Hacker News stories matching "news" (what tech people are talking about)
The file is raw material: Claude scores it against docs/content-plan.md (section 8) and proposes topics. YouTube's
pages are parsed without an API, so a layout change can empty the WATCH section; ASK and NEWS use stable endpoints.
"""
import datetime, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36', 'Accept-Language': 'en-US'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r: return r.read().decode('utf-8', 'replace')


def ask(stem):
    return json.loads(get('https://suggestqueries.google.com/complete/search?' + urllib.parse.urlencode({'client': 'firefox', 'ds': 'yt', 'hl': 'en', 'gl': 'US', 'q': stem})))[1]


def number(text):   # "16,709 views" / "1.2M views" -> 16709 / 1200000
    m = re.search(r'([\d.,]+)\s*([KMB]?)', text or '');
    return int(float(m.group(1).replace(',', '')) * {'': 1, 'K': 1e3, 'M': 1e6, 'B': 1e9}[m.group(2)]) if m else 0


def days(text):     # "4d ago" / "3 weeks ago" / "1mo ago" -> days
    m = re.search(r'(\d+)\s*(h|d|w|mo|y|hour|day|week|month|year)', text or '')
    return max(1, int(m.group(1)) * {'h': 0, 'd': 1, 'w': 7, 'mo': 30, 'y': 365}[{'hour': 'h', 'day': 'd', 'week': 'w', 'month': 'mo', 'year': 'y'}.get(m.group(2), m.group(2))]) if m else 30


def watch(query):
    """this month's most-viewed long videos for a search: [(views per day, views, age, length, title, channel, id)]"""
    html = get('https://www.youtube.com/results?' + urllib.parse.urlencode({'search_query': query, 'sp': 'CAMSAggE'}))   # sp: sort by views, uploaded this month
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S); out = []
    def walk(o):
        if isinstance(o, dict):
            v = o.get('videoRenderer')
            if v:
                length = v.get('lengthText', {}).get('simpleText', ''); parts = [int(x) for x in length.split(':')] if length else []
                secs = sum(p * 60 ** i for i, p in enumerate(reversed(parts)))
                if 120 <= secs <= 2400:   # 2 to 40 minutes: our format, not Shorts, streams or courses
                    views, age = number(v.get('viewCountText', {}).get('simpleText')), v.get('publishedTimeText', {}).get('simpleText', '')
                    out.append((round(views / days(age)), views, age, length, v['title']['runs'][0]['text'], v.get('ownerText', {}).get('runs', [{}])[0].get('text', ''), v['videoId']))
            for x in o.values(): walk(x)
        elif isinstance(o, list):
            for x in o: walk(x)
    if m: walk(json.loads(m.group(1)))
    return sorted(out, reverse=True)[:5]


def news(term):
    since = int(time.time()) - 7 * 86400
    d = json.loads(get('https://hn.algolia.com/api/v1/search?' + urllib.parse.urlencode({'query': term, 'tags': 'story', 'hitsPerPage': 8, 'numericFilters': f'points>150,created_at_i>{since}'})))
    return [(h['points'], h['title'], h.get('url') or f"https://news.ycombinator.com/item?id={h['objectID']}") for h in d['hits']]


def main():
    cfg = json.loads((HERE / 'topics.json').read_text()); skip = cfg.get('skip', []); today = datetime.date.today().isoformat()
    L = [f'# Topic signals, {today}', '', 'Raw signals from `channel/topics.py`; scoring and choices are in `docs/content-plan.md`.', '', '## ASK: what people type into YouTube search', '']
    for stem in cfg['ask']:
        try: got = [q for q in ask(stem) if q != stem and not any(s in q for s in skip)]
        except Exception as e: got = [f'(failed: {e})']
        L.append(f'- **{stem} …** ' + ' · '.join(got))
    L += ['', '## WATCH: most-viewed long videos uploaded this month', '', '| Search | Views/day | Views | Age | Length | Title | Channel |', '|---|---|---|---|---|---|---|']
    for q in cfg['watch']:
        try:
            for vpd, views, age, length, title, ch, vid in watch(q): L.append(f'| {q} | {vpd:,} | {views:,} | {age} | {length} | [{title.replace("|", "/")}](https://youtu.be/{vid}) | {ch} |')
        except Exception as e: L.append(f'| {q} | (failed: {e}) | | | | | |')
        time.sleep(1)
    L += ['', '## NEWS: Hacker News, last 7 days (points)', '']; seen = set()
    for term in cfg['news']:
        try:
            for pts, title, url in news(term):
                if title not in seen: seen.add(title); L.append(f'- {pts} · [{title}]({url})')
        except Exception as e: L.append(f'- (failed for {term}: {e})')
    out = HERE / 'topics' / f'{today}.md'; out.parent.mkdir(exist_ok=True); out.write_text('\n'.join(L) + '\n'); print(out)


if __name__ == '__main__':
    if sys.argv[1:2] == ['radar']:   # daily breakout radar: channel/radar.py
        import radar; radar.main(sys.argv[2:])
    else: main()
