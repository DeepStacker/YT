"""Daily growth watch: how the fastest-growing channels in our lanes are doing, and what they posted that is working.

  .agents/skills/faceless-shorts/scripts/py channel/growth_watch.py

Reads the watchlist in channel/growth-watch.json (English and Hindi channels, plus our own for comparison) through the
YouTube Data API with the English channel's sign-in. Read-only and cheap: about 1 quota unit per channel a day
(channels.list in batches of 50, one playlistItems.list per channel, videos.list in batches of 50), so it never
crowds out uploads (docs/research/growth-watch.md).

Writes channel/growth/<date>.md (the day's report) and appends today's numbers to channel/growth/history.json, so each
report shows subscriber gains since the previous run and over 7 days.

Breakouts: the "searches" in growth-watch.json are also run each day (search.list, newest week, by views: 100 units per
search, so keep about 12 in all). They find videos blowing up on channels we don't watch yet. The owner's rule
(2026-12-21): topics follow what people actually watch, not what is good for them, so the searches are broad on purpose.
"""
import datetime, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / '.agents/skills/faceless-shorts/scripts'))
import youtube as Y  # noqa: E402  (the shared sign-in and API helpers)

OUT = HERE / 'growth'
WATCH = HERE / 'growth-watch.json'
RECENT_DAYS = 7      # a video counts as new for this many days
TOP_VIDEOS = 12      # per language, ranked by views per hour since upload
TOP_BREAKOUTS = 15   # per language, from the "searches"
REGION = {'en': ('US', 'en'), 'hi': ('IN', 'hi')}


def seconds(iso):
    m = re.fullmatch(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', iso or '')
    if not m: return 0
    d, h, mi, s = (int(x or 0) for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + s


def batches(xs, n=50):
    for i in range(0, len(xs), n): yield xs[i:i + n]


def fetch(yt, ids):
    chans = {}
    for b in batches(ids):
        for it in yt.channels().list(part='snippet,statistics,contentDetails', id=','.join(b)).execute().get('items', []):
            st = it['statistics']
            chans[it['id']] = {'title': it['snippet']['title'], 'subs': int(st.get('subscriberCount', 0)),
                               'views': int(st.get('viewCount', 0)), 'videos': int(st.get('videoCount', 0)),
                               'uploads': it['contentDetails']['relatedPlaylists']['uploads']}
    vids = {}
    for cid, c in chans.items():
        items = yt.playlistItems().list(part='contentDetails', playlistId=c['uploads'], maxResults=10).execute().get('items', [])
        for it in items: vids[it['contentDetails']['videoId']] = cid
    out = []
    for b in batches(list(vids)):
        for it in yt.videos().list(part='snippet,statistics,contentDetails', id=','.join(b)).execute().get('items', []):
            st, sn = it['statistics'], it['snippet']
            out.append({'id': it['id'], 'channel': vids[it['id']], 'title': sn['title'], 'published': sn['publishedAt'],
                        'seconds': seconds(it['contentDetails']['duration']), 'views': int(st.get('viewCount', 0)),
                        'likes': int(st.get('likeCount', 0)), 'comments': int(st.get('commentCount', 0))})
    return chans, out


def breakouts(yt, searches):
    """the most-viewed videos of the last RECENT_DAYS days for each search, with their channel's size"""
    since = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=RECENT_DAYS)).strftime('%Y-%m-%dT%H:%M:%SZ')
    found = {}
    for lang, qs in searches.items():
        region, rel = REGION[lang]
        for q in qs:
            r = yt.search().list(part='id', q=q, type='video', order='viewCount', publishedAfter=since, regionCode=region,
                                 relevanceLanguage=rel, maxResults=25).execute()
            for it in r.get('items', []): found.setdefault(it['id']['videoId'], (lang, q))
    vids = []
    for b in batches(list(found)):
        for it in yt.videos().list(part='snippet,statistics,contentDetails', id=','.join(b)).execute().get('items', []):
            sn = it['snippet']; lang, q = found[it['id']]
            # relevanceLanguage only ranks, so English hits fill the Hindi searches: keep Devanagari titles or Hindi audio
            if lang == 'hi' and not (re.search('[\u0900-\u097F]', sn['title']) or sn.get('defaultAudioLanguage', '')[:2] == 'hi'): continue
            vids.append({'id': it['id'], 'lang': lang, 'query': q, 'title': sn['title'], 'channel': sn['channelId'],
                         'channel_title': sn['channelTitle'], 'published': sn['publishedAt'],
                         'seconds': seconds(it['contentDetails']['duration']), 'views': int(it['statistics'].get('viewCount', 0))})
    subs = {}
    for b in batches(list({v['channel'] for v in vids})):
        for it in yt.channels().list(part='snippet,statistics', id=','.join(b)).execute().get('items', []):
            subs[it['id']] = (int(it['statistics'].get('subscriberCount', 0)), it['snippet']['publishedAt'][:10])
    for v in vids: v['subs'], v['born'] = subs.get(v['channel'], (0, ''))
    return vids


def breakout_lines(vids, lang, now):
    rows = []
    for v in vids:
        if v['lang'] != lang: continue
        age_h = (now - datetime.datetime.fromisoformat(v['published'].replace('Z', '+00:00'))).total_seconds() / 3600
        rows.append((v['views'] / max(age_h, 1), v))
    rows.sort(key=lambda x: -x[0])
    out = ['', f'**Breaking out anywhere** (top {TOP_BREAKOUTS} from the searches; x subs = views / the channel\'s subscribers):', '',
           '| Views/h | Views | x subs | Length | Channel (subs, started) | Title | Search |', '|---|---|---|---|---|---|---|']
    for vph, v in rows[:TOP_BREAKOUTS]:
        title = v['title'].replace('|', '/')
        out.append(f"| {vph:,.0f} | {v['views']:,} | {v['views'] / max(v['subs'], 1):,.0f} | {v['seconds']} s | "
                   f"{v['channel_title'].replace('|', '/')} ({v['subs']:,}, {v['born'][:7]}) | [{title}](https://youtu.be/{v['id']}) | {v['query']} |")
    return out


def report(watch, chans, videos, hist, today, found=()):
    now = datetime.datetime.now(datetime.timezone.utc)
    prev = hist[-1] if hist and hist[-1]['date'] != today else (hist[-2] if len(hist) > 1 else None)
    week = next((h for h in reversed(hist) if h['date'] <= (datetime.date.fromisoformat(today) - datetime.timedelta(days=7)).isoformat()), None)
    gain = lambda h, cid: (chans[cid]['subs'] - h['subs'][cid]) if h and cid in h['subs'] else None
    fmt = lambda n: '' if n is None else (f'{n:+,}')
    lines = [f'# Growth watch {today}', '',
             'Fastest-growing channels in our lanes (channel/growth-watch.json). "New" = published in the last '
             f'{RECENT_DAYS} days, ranked by views per hour since upload. Engagement = (likes + comments) / views.', '']
    for lang, label in (('en', 'English (US/UK and other high-paying countries)'), ('hi', 'Hindi (India)')):
        ids = [c['id'] for c in watch[lang]] + [watch['ours'][lang]]
        lines += [f'## {label}', '', '| Channel | Subs | Since last run | 7 days | Videos |', '|---|---|---|---|---|']
        for cid in sorted((i for i in ids if i in chans), key=lambda i: -chans[i]['subs']):
            c = chans[cid]; name = c['title'] + (' **(ours)**' if cid == watch['ours'][lang] else '')
            lines.append(f"| {name} | {c['subs']:,} | {fmt(gain(prev, cid))} | {fmt(gain(week, cid))} | {c['videos']} |")
        new = []
        for v in videos:
            if v['channel'] not in ids: continue
            age_h = (now - datetime.datetime.fromisoformat(v['published'].replace('Z', '+00:00'))).total_seconds() / 3600
            if age_h > RECENT_DAYS * 24 or age_h <= 0: continue
            new.append((v['views'] / max(age_h, 1), age_h, v))
        new.sort(key=lambda x: -x[0])
        lines += ['', f'**Working this week** (top {TOP_VIDEOS} new videos):', '',
                  '| Views/h | Views | Age | Length | Engagement | Channel | Title |', '|---|---|---|---|---|---|---|']
        for vph, age_h, v in new[:TOP_VIDEOS]:
            eng = (v['likes'] + v['comments']) / v['views'] if v['views'] else 0
            title = v['title'].replace('|', '/')
            lines.append(f"| {vph:,.0f} | {v['views']:,} | {age_h / 24:.1f} d | {v['seconds']} s | {eng:.1%} | {chans[v['channel']]['title']} | [{title}](https://youtu.be/{v['id']}) |")
        if found: lines += breakout_lines(found, lang, now)
        lines.append('')
    return '\n'.join(lines)


def main():
    watch = json.loads(WATCH.read_text())
    ids = [c['id'] for lang in ('en', 'hi') for c in watch[lang]] + list(watch['ours'].values())
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=Y.creds())
    chans, videos = fetch(yt, ids)
    missing = [i for i in ids if i not in chans]
    if missing: print(f'not found (renamed or closed? check growth-watch.json): {", ".join(missing)}')
    OUT.mkdir(exist_ok=True)
    hfile = OUT / 'history.json'; hist = json.loads(hfile.read_text()) if hfile.exists() else []
    today = datetime.date.today().isoformat()
    hist = [h for h in hist if h['date'] != today] + [{'date': today, 'subs': {cid: c['subs'] for cid, c in chans.items()}}]
    hfile.write_text(json.dumps(hist, indent=0))
    found = breakouts(yt, watch.get('searches', {}))
    md = report(watch, chans, videos, hist, today, found)
    (OUT / f'{today}.md').write_text(md + '\n')
    print(f'{len(chans)} channels, {len(videos)} recent uploads, {len(found)} search results read → channel/growth/{today}.md')


if __name__ == '__main__':
    main()
