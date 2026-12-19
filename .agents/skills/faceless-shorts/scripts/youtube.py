"""Publish and measure through the official YouTube APIs (free; main venv: google-api-python-client, google-auth-oauthlib).

  scripts/py scripts/youtube.py auth                           one time: the channel owner signs in and allows access
  scripts/py scripts/youtube.py upload <video> [--at 2026-11-21T13:30:00Z] [--private] [--playlist "How It Actually Makes Money"] [--dry-run]
                                                               [--replaces OLD_ID] (a re-render replacing an upload not yet public)
                                                               (no --playlist: the playlist of script.json "series" in channel/series.json)
  scripts/py scripts/youtube.py upload ... --subs-later / subs-due   skip subtitles at upload (saves 400 of ~2,100 units), add them later
  scripts/py scripts/youtube.py pins-due                         post each uploaded video's "upload.pin" question as the channel's first comment once it is public (then pin it by hand)
  scripts/py scripts/youtube.py comments [--days 7] [--all]      viewer comments the channel has not answered yet
  scripts/py scripts/youtube.py reply <thread> "text"            answer one of them as the channel
  scripts/py scripts/youtube.py finish <video> <youtube-id> [--at ...] [--replaces OLD_ID] [--skip thumb,playlist,...]
                                                               complete the steps an interrupted upload printed as NOT FINISHED
  scripts/py scripts/youtube.py thumb <video> <youtube-id>     replace a published thumbnail with renders/<name>.thumb.jpg
  scripts/py scripts/youtube.py meta <video> <youtube-id>      push the current title, description and tags (after deliver.py)
  scripts/py scripts/youtube.py reschedule <youtube-id> --at <UTC>   move a scheduled video's publish time (50 units)
  scripts/py scripts/youtube.py unschedule <youtube-id>              take a scheduled video off its slot, kept private (50 units)
  scripts/py scripts/youtube.py delete <youtube-id>...               permanently delete private replaced copies (50 units each; owner's yes)
  scripts/py scripts/youtube.py stats [--days 28] [--out table.json]   per-video numbers for channel/metrics_import.py
  scripts/py scripts/youtube.py retention <youtube-id> [--video videos/<name>]   the steepest audience drops and the line spoken at each
  scripts/py scripts/youtube.py banner [file]                  set the channel banner (default channel/art/banner.jpg)
  scripts/py scripts/youtube.py watermark [file]               set the channel watermark (default channel/art/icon.png) on every video
  scripts/py scripts/youtube.py shelve [--dry-run]             add published videos missing from their series playlist (matched by title)
  scripts/py scripts/youtube.py split-shorts [--dry-run]       move Shorts from each series' playlist into its Shorts playlist ("shorts_playlist")

Why (2026-11-20): Studio's browser upload only takes files under 10 MB, so long videos went up as blurry 270-430 kbps
copies, every upload took ~25 clicks, and nothing could be scheduled. The API uploads the full master, schedules
(--at: private until then, then public), sets the thumbnail, subtitles (.srt) and playlist in one command.
Setup (the owner, once, about 10 minutes; nothing is paid): Google Cloud console → new project → enable "YouTube Data API
v3" and "YouTube Analytics API" → OAuth consent screen (External, add yourself as a test user) → Credentials → OAuth
client ID → Desktop app → download the JSON to ~/.faceless-shorts/youtube-client.json → run `youtube.py auth` and sign in
with the channel's Google account. The token is saved to ~/.faceless-shorts/youtube-token.json (owner-only file); nothing
secret is kept in the repo. Quota: 10,000 units a day by default; one full upload (video 1,600 + thumbnail 50 + captions 400
+ playlist 50) is about 2,100, so about 4 a day; ask Google for more quota (free) before going past that.
Separately, YouTube caps uploads per channel per day (HTTP 400 uploadLimitExceeded, first hit 2026-11-20 after about 10
uploads in 24 h on the new, phone-unverified channel; the owner enabled advanced features, phone verification, on
2026-11-21, which raises that cap): upload ahead in small batches with --at, and retry later. The API quota (10,000 units a
day per Google Cloud project, about 4 full uploads) is separate and still applies: request more from Google before scaling.
Several channels (2026-11-22, the Hindi channel): `youtube.py --channel hi <command> ...` uses its own sign-in
(`--channel hi auth`, then pick "Peel the Stack Hindi" when Google asks; the token is refused unless the picked channel matches
channel/series.json "channels"). Hindi videos (script.json lang hi) upload only with --channel hi, and English ones only without.
Uses: renders/<name>.mp4, .thumb.jpg, .srt, .description.txt (deliver.py) and script.json (title, lang, upload.tags).
An upload also records a long video's thumbnail layout and palette in channel/thumb-history.json (thumbs.py's variety gate).
"""
import argparse, datetime, json, os, re, sys
from pathlib import Path
import ipv4_first  # noqa: F401  (Google API calls over IPv4 first: see ipv4_first.py)

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
CLIENT, TOKEN = HOME / 'youtube-client.json', HOME / 'youtube-token.json'   # other channels: youtube-token-<channel>.json (--channel)
CHANNEL = 'en'
SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube',
          'https://www.googleapis.com/auth/youtube.force-ssl',   # subtitles (captions.insert) need this scope
          'https://www.googleapis.com/auth/yt-analytics.readonly']
ROOT = Path(__file__).resolve().parents[4]


def creds():
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    if not TOKEN.exists(): sys.exit(f'not signed in: run `youtube.py auth` first ({TOKEN} missing)')
    c = Credentials.from_authorized_user_file(str(TOKEN), SCOPES)
    if not set(SCOPES) <= set(c.scopes or SCOPES): sys.exit('the saved sign-in is missing a permission added since: run `youtube.py auth` again')
    if not c.valid:
        c.refresh(Request()); TOKEN.write_text(c.to_json()); TOKEN.chmod(0o600)
    return c


def video_channel(S):
    """the channel a script.json belongs on: its "channel" key, else hi for Hindi and en for everything else"""
    return S.get('channel') or ('hi' if S.get('lang', 'en')[:2] == 'hi' else 'en')


def channel_id(ch):
    """the channel's ID from channel/series.json "channels" (en, hi, ...)"""
    reg = ROOT / 'channel/series.json'
    return ((json.loads(reg.read_text()).get('channels') or {}).get(ch) or {}).get('id', '') if reg.exists() else ''


def auth():
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build
    if not CLIENT.exists(): sys.exit(f'missing {CLIENT}: see the setup steps at the top of this file')
    c = InstalledAppFlow.from_client_secrets_file(str(CLIENT), SCOPES).run_local_server(port=0, prompt='consent')
    # both channels sit under one Google account, so Google's sign-in asks which channel to use; a wrong pick would send
    # Hindi uploads to the English channel (or the reverse), so the token is only kept when the picked channel matches
    mine = build('youtube', 'v3', credentials=c).channels().list(part='id', mine=True).execute().get('items', [{}])[0].get('id', '')
    want = channel_id(CHANNEL)
    if want and mine != want: sys.exit(f'signed in to channel {mine}, but --channel {CHANNEL} is {want}: run auth again and pick that channel')
    TOKEN.write_text(c.to_json()); TOKEN.chmod(0o600); print(f'signed in to {mine}; token saved to {TOKEN}')


def playlist_id(yt, title):
    req = yt.playlists().list(part='snippet', mine=True, maxResults=50)
    while req:
        r = req.execute()
        for p in r.get('items', []):
            if p['snippet']['title'].strip().lower() == title.strip().lower(): return p['id']
        req = yt.playlists().list_next(req, r)
    # a playlist channel/series.json names is created on first use, public, with its description: the first video of a new
    # series, or the first Short filed apart from its long videos, must not fail its upload (short-carwash-unlimited, 2026-11-25)
    reg = ROOT / 'channel/series.json'; R = json.loads(reg.read_text())
    for ser in R['series'].values():
        s = ser if CHANNEL == 'en' else (ser.get(CHANNEL) or {})
        for key, desc in (('playlist', 'description'), ('shorts_playlist', 'shorts_description')):
            if str(s.get(key, '')).strip().lower() != title.strip().lower(): continue
            pid = yt.playlists().insert(part='snippet,status', body={'snippet': {'title': s[key], 'description': s.get(desc) or s.get('description', '')},
                                                                     'status': {'privacyStatus': 'public'}}).execute()['id']
            s[f'{key}_id'] = pid; reg.write_text(json.dumps(R, indent=1, ensure_ascii=False) + '\n')
            print(f'created playlist "{title}"'); return pid
    sys.exit(f'no playlist named "{title}" on the channel')


def series_playlist(S, ser):
    """the playlist a video belongs in: its series' long-video playlist, or the series' Shorts playlist ("shorts_playlist" in
    channel/series.json) for a Short, so a binge of long videos is never interrupted by Shorts (owner, 2026-11-24: "separate the
    content type into playlists, so we are clean"); other channels use the same keys under the series' channel entry ("hi": {...})"""
    ser = ser if CHANNEL == 'en' else (ser.get(CHANNEL) or {})
    return ser.get('shorts_playlist') if S.get('format') != 'wide' and ser.get('shorts_playlist') else ser.get('playlist')


def is_short(title, seconds):
    """a channel video counts as a Short when YouTube would show it as one: up to 3 minutes (vertical; our long videos are
    all wide and 8+ min, so length alone tells them apart), or tagged #shorts"""
    return seconds <= 180 or '#shorts' in title.lower()


def split_shorts(a):
    """move the Shorts out of each series' long-video playlist into the series' Shorts playlist (created when missing, its id
    saved to channel/series.json); long videos stay; nothing is deleted from the channel"""
    import re
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=creds()); reg = ROOT / 'channel/series.json'; R = json.loads(reg.read_text())
    def secs(d):   # None while YouTube is still processing the upload (duration "P0D"): such a video is left where it is
        m = re.fullmatch(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', d)
        return int(m[1] or 0) * 3600 + int(m[2] or 0) * 60 + int(m[3] or 0) if m else None
    for key, ser in R['series'].items():
        if not ser.get('shorts_playlist'): continue
        long_id = playlist_id(yt, ser['playlist']); items = []
        req = yt.playlistItems().list(part='snippet', playlistId=long_id, maxResults=50)
        while req:
            r = req.execute(); items += r.get('items', []); req = yt.playlistItems().list_next(req, r)
        vids = {i['snippet']['resourceId']['videoId']: i for i in items}
        info = {v['id']: v for k in range(0, len(vids), 50) for v in yt.videos().list(part='contentDetails,snippet', id=','.join(list(vids)[k:k + 50])).execute()['items']}
        move = [i for vid, i in vids.items() if vid in info and secs(info[vid]['contentDetails']['duration']) is not None
            and is_short(info[vid]['snippet']['title'], secs(info[vid]['contentDetails']['duration']))]
        if not move: continue
        sid = None if a.dry_run else playlist_id(yt, ser['shorts_playlist'])   # found, or created on first use
        for i in move:
            print(f'{key}: "{i["snippet"]["title"][:60]}" → "{ser["shorts_playlist"]}"')
            if a.dry_run: continue
            yt.playlistItems().insert(part='snippet', body={'snippet': {'playlistId': sid, 'resourceId': i['snippet']['resourceId']}}).execute()
            yt.playlistItems().delete(id=i['id']).execute()
    print('split done' + (' (dry run)' if a.dry_run else ''))


def snippet(S, desc):
    """title, description, tags, category and languages from script.json and renders/<name>.description.txt"""
    lang = S.get('lang', 'en-us').split('-')[0]
    return {'title': S['title'][:100], 'description': desc.read_text()[:5000], 'tags': (S.get('upload') or {}).get('tags', []),
            'categoryId': '27', 'defaultLanguage': lang, 'defaultAudioLanguage': lang}


def localizations(S):
    """script.json "upload.localizations": { "<lang>": { "title", "description" } } for the API's localizations part. Sent only for
    languages the video can actually be heard in ("upload.audio_langs", e.g. a dubbed Hindi track on an English upload): a
    translated title on a video whose audio the viewer cannot follow brings the wrong viewer, who swipes away and teaches
    YouTube the wrong audience (owner, 2026-12-03: "our content should go to the right viewer"; found that day: English
    videos carried titles in 20 languages, Hindi, Tamil and Bengali among them, while 86 % of our views came from India).
    The default language is skipped, YouTube takes it from the snippet."""
    default = S.get('lang', 'en-us').split('-')[0]; U = S.get('upload') or {}; heard = set(U.get('audio_langs') or [])
    return {k: {'title': v['title'][:100], 'description': v.get('description', '')[:5000]} for k, v in (U.get('localizations') or {}).items()
            if k != default and k.split('-')[0] in heard and v.get('title')}


def languages(a):
    """every upload's language signals: default and audio language should be the channel's, and no title may be shown in a
    language the video has no audio in. --fix keeps only the localizations for the default language and the video's own
    audio languages (none recorded: default only) on every upload, after saving every removed one to ~/.faceless-shorts/localizations-<channel>-<date>.json"""
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=creds()); want = 'hi' if CHANNEL in ('hi', 'mirror') else 'en'
    up = yt.channels().list(part='contentDetails', mine=True).execute()['items'][0]['contentDetails']['relatedPlaylists']['uploads']
    ids, req = [], yt.playlistItems().list(part='contentDetails', playlistId=up, maxResults=50)
    while req:
        r = req.execute(); ids += [i['contentDetails']['videoId'] for i in r['items']]; req = yt.playlistItems().list_next(req, r)
    ids = list(dict.fromkeys(ids)); backup, bad = {}, 0
    for k in range(0, len(ids), 50):
        for v in yt.videos().list(part='snippet,localizations,status', id=','.join(ids[k:k + 50])).execute()['items']:
            sn, loc = v['snippet'], v.get('localizations') or {}
            base = (sn.get('defaultLanguage') or want).split('-')[0]
            extra = [l for l in loc if l.split('-')[0] != base]
            wrong = (sn.get('defaultAudioLanguage') or '').split('-')[0] != want
            if not extra and not wrong: continue
            bad += 1; print(f"{v['id']} {v['status']['privacyStatus']:8} audio {sn.get('defaultAudioLanguage')} | {len(extra)} foreign titles | {sn['title'][:50]}")
            if a.fix and extra:   # private and scheduled too: a scheduled video goes public with whatever titles it has
                backup[v['id']] = {l: loc[l] for l in extra}
                yt.videos().update(part='localizations', body={'id': v['id'], 'localizations': {l: t for l, t in loc.items() if l not in extra}}).execute()
    if backup:
        # added to, never replaced: a second run the same day once overwrote the first run's backup (2026-12-03)
        f = HOME / f'localizations-{CHANNEL}-{datetime.date.today().isoformat()}.json'; kept = json.loads(f.read_text()) if f.exists() else {}
        f.write_text(json.dumps({**kept, **backup}, indent=1, ensure_ascii=False))
        print(f'removed foreign titles from {len(backup)} videos (backup: {f})')
    print(f'{len(ids)} uploads checked on {CHANNEL}: {bad} with a language problem' + ('' if a.fix else '; add --fix to remove foreign titles (audio language problems are fixed with `meta`)'))


def meta(a):
    """push a video's current title, description and tags to an upload (after deliver.py, or to retitle one that underperforms)"""
    from googleapiclient.discovery import build
    v = Path(a.video).resolve(); S = json.loads((v / 'script.json').read_text()); desc = v / 'renders' / f'{v.name}.description.txt'
    if not desc.exists(): sys.exit(f'no {desc}: run deliver.py first')
    build('youtube', 'v3', credentials=creds()).videos().update(part='snippet,localizations' if localizations(S) else 'snippet',
                                                                                    body={'id': a.id, 'snippet': snippet(S, desc), **({'localizations': localizations(S)} if localizations(S) else {})}).execute()
    print(f'{a.id}: "{S["title"][:100]}" · description {len(desc.read_text())} chars · {len((S.get("upload") or {}).get("tags", []))} tags')


def upload(a):
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    v = Path(a.video).resolve(); name = v.name; S = json.loads((v / 'script.json').read_text()); R = v / 'renders'
    mp4, thumb, srt, desc = R / f'{name}.mp4', R / f'{name}.thumb.jpg', R / f'{name}.srt', R / f'{name}.description.txt'
    if not mp4.exists(): sys.exit(f'no {mp4}: render first (build.py)')
    if not desc.exists(): sys.exit(f'no {desc}: run deliver.py first')
    # the video names its channel ("channel": Mechanism is a Hindi channel of its own since 2026-12-03), else its language
    # picks en or hi, as engage.py and seo.py do; a wrong --channel would publish on another brand
    home = video_channel(S)
    if home != CHANNEL: sys.exit(f"script.json belongs on --channel {home} (channel {S.get('channel')!r}, lang {S.get('lang', 'en')}), not {CHANNEL}")
    shelf = ROOT / 'channel/series.json'   # the video's series decides its playlist unless --playlist overrides it (series playlists live on the English channel)
    if not a.playlist and S.get('series') and shelf.exists(): a.playlist = series_playlist(S, json.loads(shelf.read_text())['series'][S['series']])
    status ={'privacyStatus': 'private' if (a.private or a.at) else 'public', 'selfDeclaredMadeForKids': False}
    if a.at: status['publishAt'] = a.at
    cloned = S.get('engine') == 'clone' or (S.get('voice_ref') and not str(S['voice_ref']).startswith('kokoro:'))   # a real person's cloned voice (the owner's, 2026-11-23: Hindi via voice_ref)
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import aiclip   # AI clips, plates or stills from the local video model (aiclip.py)
    if cloned or S.get('synthetic') or aiclip.used(S): status['containsSyntheticMedia'] = True   # AI voice (the owner's clone) or AI video: YouTube's altered-or-synthetic disclosure
    body = {'snippet': snippet(S, desc), 'status': status}
    if localizations(S): body['localizations'] = localizations(S)
    print(f'{name}: "{body["snippet"]["title"]}" · {status["privacyStatus"]}{" until " + a.at if a.at else ""} · {mp4.stat().st_size / 1e6:.1f} MB'
          + (f' · playlist "{a.playlist}"' if a.playlist else ''))
    if a.dry_run: print('dry run: nothing uploaded'); return
    yt = build('youtube', 'v3', credentials=creds()); import time, timelog; t0 = time.time()
    req = yt.videos().insert(part='snippet,status,localizations' if 'localizations' in body else 'snippet,status', body=body, media_body=MediaFileUpload(str(mp4), chunksize=8 * 1024 * 1024, resumable=True))
    # a 1.5 GB master once died on one dropped connection (BrokenPipe, 2026-12-03): the upload is resumable, so a network
    # error or a 5xx waits and asks YouTube how far it got (next_chunk resumes from there) instead of starting over
    import ssl, socket
    from googleapiclient.errors import HttpError
    res, fails = None, 0
    while res is None:
        try:
            st, res = req.next_chunk(num_retries=3); fails = 0
            if st: print(f'  uploading {int(st.progress() * 100)}%', flush=True)
        except (ConnectionError, ssl.SSLError, socket.timeout, TimeoutError, HttpError) as e:
            if isinstance(e, HttpError) and e.resp.status < 500: raise
            fails += 1
            if fails > 8: raise
            print(f'  upload interrupted ({type(e).__name__}); resuming in {10 * fails} s (try {fails} of 8)', flush=True); time.sleep(10 * fails)
    vid = res['id']; print(f'  uploaded: https://youtu.be/{vid}')
    import thumbs; thumbs.record(v, (a.at or datetime.date.today().isoformat())[:10])   # the variety gate compares the next long videos with this one
    if getattr(a, 'subs_later', False):   # captions.insert costs 400 of the ~2,100 units an upload takes: add them from tomorrow's spare quota
        a.skip = 'subs'; P = HOME / f'pending-subs-{CHANNEL}.json'; Q = json.loads(P.read_text()) if P.exists() else []
        Q.append({'video': str(v), 'id': vid}); P.write_text(json.dumps(Q, indent=1))
    finish_steps(yt, v, S, vid, a)
    pin = ((S.get('upload') or {}).get('pin') or '').strip()   # the channel's first comment: posted when the video goes public
    if pin:
        P = HOME / f'pending-pins-{CHANNEL}.json'; Q = json.loads(P.read_text()) if P.exists() else []
        Q.append({'id': vid, 'name': name, 'text': pin, 'at': a.at or datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')})
        P.write_text(json.dumps(Q, indent=1, ensure_ascii=False)); print('  pinned question queued: `youtube.py pins-due` posts it once the video is public')
    if getattr(a, 'subs_later', False): print(f'  subtitles queued: `youtube.py{" --channel " + CHANNEL if CHANNEL != "en" else ""} subs-due` adds them')
    timelog.log(v, 'upload', time.time() - t0)   # file + thumbnail + subtitles + playlist, in docs/build-times.csv


def finish_steps(yt, v, S, vid, a):
    """everything after the file is up. Each step runs even when an earlier one fails (2026-11-21: the API quota ran out
    mid-upload, one failed playlist call skipped retiring the old copy and left two copies scheduled); the most
    important step goes first. Anything that failed is printed with the `finish` command that completes it."""
    from googleapiclient.http import MediaFileUpload
    import csv
    name = v.name; R = v / 'renders'; thumb, srt = R / f'{name}.thumb.jpg', R / f'{name}.srt'; lang = S.get('lang', 'en-us').split('-')[0]
    skip = set((getattr(a, 'skip', '') or '').split(','))
    def step(key, fn, ok):
        if key in skip: return True
        try: fn(); print(f'  {ok}'); return True
        except Exception as e: print(f'  {key} FAILED ({str(e)[:110]})'); return False
    def log():   # the row the weekly numbers routine expects (docs/video-metrics.csv)
        short = not S.get('format') == 'wide'
        dur = json.loads((v / 'data/lines.json').read_text())['duration'] if (v / 'data/lines.json').exists() else ''
        link = f'https://youtube.com/shorts/{vid}' if short else f'https://youtu.be/{vid}'
        f = ROOT / 'docs/video-metrics.csv'
        if vid in f.read_text(): return
        when = f'SCHEDULED public {a.at} UTC' if a.at else ('PRIVATE' if a.private else 'PUBLIC')
        with f.open('a', newline='') as fh:
            csv.writer(fh).writerow([f"{name} ({S['title'].replace(' #shorts', '')})", f"YouTube {'Short ' if short else ''}{link}", (a.at or datetime.datetime.utcnow().isoformat())[:10],
                                     round(dur) if dur else '', '', '', '', '', '', '', '', f'{when} via youtube.py (full quality, subtitles, playlist {a.playlist or "none"})'])
    failed = [k for k, fn, ok, cond in [
        ('replace', lambda: retire(yt, a.replaces, a.playlist), f'replaced {a.replaces}: unscheduled and kept private, out of the playlist and the metrics log', bool(a.replaces)),
        ('thumb', lambda: yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(thumb))).execute(), 'thumbnail set', thumb.exists()),
        ('subs', lambda: yt.captions().insert(part='snippet', body={'snippet': {'videoId': vid, 'language': lang, 'name': 'English' if lang == 'en' else lang}},
                                               media_body=MediaFileUpload(str(srt), mimetype='application/octet-stream')).execute(), 'subtitles added', srt.exists()),
        ('playlist', lambda: yt.playlistItems().insert(part='snippet', body={'snippet': {'playlistId': playlist_id(yt, a.playlist), 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}}).execute(),
         f'added to "{a.playlist}"', bool(a.playlist)),
        ('log', log, 'logged in docs/video-metrics.csv', True),
    ] if cond and not step(k, fn, ok)]
    if failed:
        done = ','.join(k for k in ('replace', 'thumb', 'subs', 'playlist', 'log') if k not in failed)
        print(f'  NOT FINISHED ({", ".join(failed)}). Complete it later (quota resets at midnight Pacific):\n'
              f'    youtube.py finish {v} {vid}' + (f' --at {a.at}' if a.at else '') + (f' --replaces {a.replaces}' if a.replaces else '') + (f' --skip {done}' if done else ''))
    print('  Still by hand in Studio (no API): end screen, Related-video link.')


def subs_due(a):
    """add the subtitles that `upload --subs-later` queued (run it when the day's quota has room)"""
    from googleapiclient.discovery import build
    P = HOME / f'pending-subs-{CHANNEL}.json'; Q = json.loads(P.read_text()) if P.exists() else []; yt = build('youtube', 'v3', credentials=creds()); left = []
    for job in Q:
        v = Path(job['video']); S = json.loads((v / 'script.json').read_text())
        ns = argparse.Namespace(skip='replace,thumb,playlist,log', replaces=None, playlist=None, at=None, private=False)
        finish_steps(yt, v, S, job['id'], ns)
    P.write_text(json.dumps(left, indent=1))


def pins_due(a):
    """post the channel's question as the first comment on every queued video that is now public (engagement rule,
    2026-11-28). A comment can only go on a public video, so upload queues it; run this every half hour. Pinning has
    no API: the post-publish check pins it in Studio/watch page."""
    from googleapiclient.discovery import build
    P = HOME / f'pending-pins-{CHANNEL}.json'; Q = json.loads(P.read_text()) if P.exists() else []
    if not Q: return
    yt = build('youtube', 'v3', credentials=creds()); now = datetime.datetime.now(datetime.timezone.utc); left = []
    for job in Q:
        when = datetime.datetime.fromisoformat(job['at'].replace('Z', '+00:00'))
        st = yt.videos().list(part='status', id=job['id']).execute().get('items', [{}])[0].get('status', {})
        if when > now or st.get('privacyStatus') != 'public': left.append(job); continue
        try:
            c = yt.commentThreads().insert(part='snippet', body={'snippet': {'videoId': job['id'], 'topLevelComment': {'snippet': {'textOriginal': job['text']}}}}).execute()
            print(f"{job['name']}: question posted ({c['id']}); pin it on the watch page")
        except Exception as e: print(f"{job['name']}: comment FAILED ({str(e)[:100]})"); left.append(job)
    P.write_text(json.dumps(left, indent=1, ensure_ascii=False))


def comments(a):
    """viewer comments from the last N days that the channel has not answered yet, newest first (reply to them fast:
    answered comments bring more). Held and likely-spam comments are listed too: YouTube shows them only in Studio and
    the plain list omits them, so real viewers went unanswered (owner, 2026-12-04: "we have received several comments")."""
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError
    yt = build('youtube', 'v3', credentials=creds()); me = yt.channels().list(part='id', mine=True).execute()['items'][0]['id']
    since = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=a.days); n = 0
    for status in ('published', 'heldForReview', 'likelySpam'):
        req = yt.commentThreads().list(part='snippet,replies', allThreadsRelatedToChannelId=me, maxResults=100, order='time', moderationStatus=status)
        while req:
            try: r = req.execute()
            except HttpError as e:
                if 'commentsDisabled' in str(e): sys.exit(f'comments are turned off on channel {me}: turn them on in Studio (Settings > Upload defaults > Comments, and each video)')
                raise
            for t in r.get('items', []):
                top = t['snippet']['topLevelComment']['snippet']
                if datetime.datetime.fromisoformat(top['publishedAt'].replace('Z', '+00:00')) < since: req = None; break
                if top.get('authorChannelId', {}).get('value') == me: continue
                answered = any(x['snippet'].get('authorChannelId', {}).get('value') == me for x in (t.get('replies') or {}).get('comments', []))
                if answered and not a.all: continue
                tag = '' if status == 'published' else f' [{status}: approve in Studio first]'
                n += 1; print(f"[{t['snippet']['videoId']}] {top['authorDisplayName']}: {top['textOriginal'][:200]}  (thread {t['id']}){tag}")
            else:
                req = yt.commentThreads().list_next(req, r)
    print(f'{n} comment(s) {"in total" if a.all else "waiting for a reply"} in the last {a.days} days')


def reply(a):
    """answer a viewer's comment thread as the channel (owner, 2026-11-28: "reply to everyone"): a short, friendly,
    on-topic answer that ends with a question back; no links except our own video, never advice or personal data"""
    from googleapiclient.discovery import build
    import csv
    yt = build('youtube', 'v3', credentials=creds())
    th = yt.commentThreads().list(part='snippet', id=a.thread).execute()['items'][0]['snippet']; top = th['topLevelComment']['snippet']
    title = (yt.videos().list(part='snippet', id=th['videoId']).execute().get('items') or [{'snippet': {'title': ''}}])[0]['snippet']['title']
    c = yt.comments().insert(part='snippet', body={'snippet': {'parentId': a.thread, 'textOriginal': a.text}}).execute()
    # every reply is logged for the owner's report (2026-11-28: "let me know the video, the comment, what you replied")
    log = ROOT / 'channel/comment-replies.csv'; new = not log.exists()
    with log.open('a', newline='') as fh:
        w = csv.writer(fh)
        if new: w.writerow(['replied_at', 'channel', 'video_id', 'video_title', 'author', 'comment', 'reply', 'thread', 'reply_id'])
        w.writerow([datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), CHANNEL, th['videoId'], title, top['authorDisplayName'], top['textOriginal'], a.text, a.thread, c['id']])
    print(f'replied on "{title}" to {top["authorDisplayName"]} ({c["id"]})')


def finish(a):
    """complete the steps an upload could not (thumbnail, subtitles, playlist, metrics row, retiring the old copy)"""
    from googleapiclient.discovery import build
    v = Path(a.video).resolve(); S = json.loads((v / 'script.json').read_text())
    shelf = ROOT / 'channel/series.json'
    if not a.playlist and S.get('series') and shelf.exists(): a.playlist = series_playlist(S, json.loads(shelf.read_text())['series'][S['series']])
    a.private = False
    finish_steps(build('youtube', 'v3', credentials=creds()), v, S, a.id, a)


def retire(yt, old, playlist):
    """a re-rendered video replaced an upload that has not gone public yet: take the old copy off its schedule (it stays
    private, nothing is deleted), out of its playlist and out of docs/video-metrics.csv"""
    st = yt.videos().list(part='status', id=old).execute()['items'][0]['status']
    if st.get('privacyStatus') == 'public': raise RuntimeError(f'{old} is already public: not retired (decide by hand)')
    st.pop('publishAt', None); st['privacyStatus'] = 'private'
    yt.videos().update(part='status', body={'id': old, 'status': st}).execute()
    if playlist:
        pid = playlist_id(yt, playlist); req = yt.playlistItems().list(part='snippet', playlistId=pid, maxResults=50)
        while req:
            r = req.execute()
            for it in r.get('items', []):
                if it['snippet']['resourceId']['videoId'] == old: yt.playlistItems().delete(id=it['id']).execute()
            req = yt.playlistItems().list_next(req, r)
    f = ROOT / 'docs/video-metrics.csv'; f.write_text(''.join(l for l in f.read_text().splitlines(True) if old not in l))


def reschedule(a):
    """move a scheduled (not yet public) video to a new publish time, e.g. to make room for a time-sensitive one (50 units)"""
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=creds())
    st = yt.videos().list(part='status', id=a.id).execute()['items'][0]['status']
    if st.get('privacyStatus') == 'public': sys.exit(f'{a.id} is already public: not rescheduled')
    st['publishAt'] = a.at; st['privacyStatus'] = 'private'
    yt.videos().update(part='status', body={'id': a.id, 'status': st}).execute()
    f = ROOT / 'docs/video-metrics.csv'
    if f.exists():
        f.write_text(''.join(re.sub(r'SCHEDULED public \S+', f'SCHEDULED public {a.at}', l) if a.id in l else l for l in f.read_text().splitlines(True)))
    print(f'https://youtu.be/{a.id} now goes public at {a.at}')


def unschedule(a):
    """take a scheduled (not yet public) video off its slot and keep it private, e.g. when a rebuilt version replaces it
    (50 units); nothing is deleted, its pending pinned question is dropped and its metrics row marked"""
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=creds())
    st = yt.videos().list(part='status', id=a.id).execute()['items'][0]['status']
    if st.get('privacyStatus') == 'public': sys.exit(f'{a.id} is already public: not unscheduled')
    st.pop('publishAt', None); st['privacyStatus'] = 'private'
    yt.videos().update(part='status', body={'id': a.id, 'status': st}).execute()
    P = HOME / f'pending-pins-{CHANNEL}.json'
    if P.exists(): P.write_text(json.dumps([q for q in json.loads(P.read_text()) if q.get('id') != a.id], ensure_ascii=False, indent=1))
    f = ROOT / 'docs/video-metrics.csv'
    if f.exists():
        f.write_text(''.join(re.sub(r'SCHEDULED public \S+', 'UNSCHEDULED (private, replaced)', l) if a.id in l else l for l in f.read_text().splitlines(True)))
    print(f'https://youtu.be/{a.id} is private with no publish time')


def delete(a):
    """permanently delete uploads that are no longer used, e.g. the private copies `unschedule` / `--replaces` left behind
    (50 units each). Owner's decision 2026-12-19 ("remove those videos which we no longer use"): only a private copy with
    no publish time is deleted; anything public or still scheduled is refused, so a live or queued video is never lost."""
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=creds())
    for vid in a.ids:
        items = yt.videos().list(part='status', id=vid).execute().get('items', [])
        if not items: print(f'{vid}: not on the channel (already deleted)'); continue
        st = items[0]['status']
        if st.get('privacyStatus') != 'private' or st.get('publishAt'):
            print(f'{vid}: {st.get("privacyStatus")}{" scheduled" if st.get("publishAt") else ""}, not deleted (unschedule it first)'); continue
        yt.videos().delete(id=vid).execute()
        for q in [HOME / f'pending-pins-{CHANNEL}.json', HOME / f'pending-subs-{CHANNEL}.json']:
            if q.exists(): q.write_text(json.dumps([j for j in json.loads(q.read_text() or '[]') if j.get('id') != vid], ensure_ascii=False, indent=1))
        f = ROOT / 'docs/video-metrics.csv'
        if f.exists(): f.write_text(''.join(l for l in f.read_text().splitlines(True) if vid not in l))
        print(f'{vid}: deleted')


def thumb(a):
    """replace a published video's thumbnail with renders/<name>.thumb.jpg (e.g. after a redesign)"""
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    v = Path(a.video).resolve(); f = v / 'renders' / f'{v.name}.thumb.jpg'
    build('youtube', 'v3', credentials=creds()).thumbnails().set(videoId=a.id, media_body=MediaFileUpload(str(f))).execute()
    print(f'thumbnail of https://youtu.be/{a.id} replaced with {f.name}')


def banner(a):
    """set the channel banner (channel/art/banner.jpg, 2560x1440). The profile picture has no API: set it in Studio."""
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    yt = build('youtube', 'v3', credentials=creds()); f = Path(a.file).resolve()
    url = yt.channelBanners().insert(media_body=MediaFileUpload(str(f), mimetype='image/jpeg')).execute()['url']
    ch = yt.channels().list(part='brandingSettings', mine=True).execute()['items'][0]
    # brandingSettings is replaced as a whole on update: send back what is there (description, keywords) plus the banner
    bs = ch['brandingSettings']; bs.setdefault('image', {})['bannerExternalUrl'] = url
    yt.channels().update(part='brandingSettings', body={'id': ch['id'], 'brandingSettings': bs}).execute()
    print(f'banner set from {f.name} (YouTube can take a few minutes to show it)')


def watermark(a):
    """YouTube's channel watermark: the icon in the corner of every video (old ones too); a click on it subscribes.
    Complements the mark burned into each frame (2026-11-21, owner: videos had no logo, so re-uploads carried no credit)."""
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    yt = build('youtube', 'v3', credentials=creds()); ch = yt.channels().list(part='id', mine=True).execute()['items'][0]['id']
    try:
        yt.watermarks().set(channelId=ch, body={'timing': {'type': 'offsetFromStart', 'offsetMs': 0}, 'position': {'type': 'corner', 'cornerPosition': 'topRight'}},
                            media_body=MediaFileUpload(str(Path(a.file).resolve()), mimetype='image/png')).execute()
    except ValueError as e:   # YouTube answers with an empty gzip body that httplib2 fails to decode (2026-11-23): the call itself succeeded
        if 'arg 3 must not be zero' not in str(e): raise
    print(f'channel watermark set from {Path(a.file).name} (shown for the whole video, top right)')


def shelve(a):
    """put every channel video whose title matches a videos/*/script.json into that video's series playlist, if it is not there yet
    (videos uploaded before the series existed, 2026-11-20, sat in no playlist)"""
    from googleapiclient.discovery import build
    yt = build('youtube', 'v3', credentials=creds()); shelf = json.loads((ROOT / 'channel/series.json').read_text())['series']
    want = {}   # title -> playlist title
    for p in (ROOT / 'videos').glob('*/script.json'):
        S = json.loads(p.read_text())
        if S.get('series') not in shelf or (S.get('lang', 'en')[:2] == 'hi') != (CHANNEL == 'hi'): continue
        pl = series_playlist(S, shelf[S['series']])   # same choice as upload: this channel's names, Shorts kept apart
        if pl: want[S['title'][:100].strip().lower()] = pl
    uploads = yt.channels().list(part='contentDetails', mine=True).execute()['items'][0]['contentDetails']['relatedPlaylists']['uploads']
    def items(pid):
        req, out = yt.playlistItems().list(part='snippet', playlistId=pid, maxResults=50), []
        while req:
            r = req.execute(); out += r.get('items', []); req = yt.playlistItems().list_next(req, r)
        return out
    ids, have = {}, {}
    for it in items(uploads): ids[it['snippet']['resourceId']['videoId']] = it['snippet']['title']
    for vid, title in ids.items():
        pl = want.get(title.strip().lower())
        if not pl: continue
        if pl not in have: have[pl] = (playlist_id(yt, pl), {i['snippet']['resourceId']['videoId'] for i in items(playlist_id(yt, pl))})
        pid, inside = have[pl]
        if vid in inside: continue
        print(f'{title} → "{pl}"')
        if not a.dry_run:
            yt.playlistItems().insert(part='snippet', body={'snippet': {'playlistId': pid, 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}}).execute(); inside.add(vid)
    print('shelve done' + (' (dry run)' if a.dry_run else ''))


HIGH_PAY = {'US', 'GB', 'CA', 'AU', 'NZ', 'IE', 'DE', 'NL', 'SE', 'NO', 'DK', 'CH', 'AT', 'BE', 'FI'}   # countries whose views pay the most


def stats(a):
    from googleapiclient.discovery import build
    c = creds(); yt = build('youtube', 'v3', credentials=c); ya = build('youtubeAnalytics', 'v2', credentials=c)
    end = datetime.date.today(); start = end - datetime.timedelta(days=a.days)
    r = ya.reports().query(ids='channel==MINE', startDate=start.isoformat(), endDate=end.isoformat(), dimensions='video',
                           metrics='views,averageViewPercentage,subscribersGained', sort='-views', maxResults=200).execute()
    rows = r.get('rows', []); ids = [x[0] for x in rows]; titles = {}
    for i in range(0, len(ids), 50):
        for it in yt.videos().list(part='snippet', id=','.join(ids[i:i + 50])).execute().get('items', []): titles[it['id']] = it['snippet']['title']
    # the paying audience (2026-11-22): the share of each video's views from high-ad-rate countries (the API cannot split
    # video by country in one report, so one small query per video; YouTube hides countries with very few views)
    # Analytics answers the odd per-video query with a 500 backendError (2026-12-03): retry with backoff, and if it still fails
    # report that one video's countries as unknown rather than losing the whole run
    def paying(vid):
        from googleapiclient.errors import HttpError
        try:
            r = ya.reports().query(ids='channel==MINE', startDate=start.isoformat(), endDate=end.isoformat(), dimensions='country', filters=f'video=={vid}', metrics='views').execute(num_retries=4).get('rows', [])
        except HttpError as e:
            if e.resp.status < 500: raise
            print(f'{vid}: country split unavailable (YouTube Analytics {e.resp.status} after retries)'); return None, None
        known = sum(n for _, n in r); return (round(sum(n for c, n in r if c in HIGH_PAY) / known, 2) if known else None), (round(sum(n for c, n in r if c == 'IN') / known, 2) if known else None)
    out = []
    for vid, v, p, s in rows:
        hp, ind = paying(vid); out.append({'id': vid, 'title': titles.get(vid, vid), 'views': v, 'avg_viewed': round(p, 1), 'stayed': '', 'subs': s, 'high_pay_share': hp, 'india_share': ind})
    Path(a.out).write_text(json.dumps(out, indent=1))
    known = [x for x in out if x['high_pay_share'] is not None]
    if known: print(f"high-paying-country share (views-weighted, videos with known countries): {sum(x['high_pay_share'] * x['views'] for x in known) / sum(x['views'] for x in known):.0%}")
    print(f'{len(out)} videos ({start} to {end}) → {a.out}; next: python3 channel/metrics_import.py {a.out}')


def retention(a):
    """where viewers leave: YouTube's audience-retention curve (100 points over the video), its steepest drops, and the
    line being spoken at each when the video folder is given. Studio shows the curve but not which sentence lost them;
    the fix goes into the next video's script, never into a re-upload of the same video (repeated uploads read as spam)."""
    from googleapiclient.discovery import build
    ya = build('youtubeAnalytics', 'v2', credentials=creds())
    r = ya.reports().query(ids='channel==MINE', startDate='2020-01-01', endDate=datetime.date.today().isoformat(), dimensions='elapsedVideoTimeRatio',
                           metrics='audienceWatchRatio,relativeRetentionPerformance', filters=f'video=={a.id}').execute().get('rows', [])
    if not r: sys.exit(f'{a.id}: no retention data yet (YouTube needs a day or two and some views)')
    lines = json.loads((Path(a.video) / 'data/lines.json').read_text()) if a.video else None
    dur = lines['duration'] if lines else None
    def said(x):
        if not lines: return ''
        t = x * dur; ln = next((l for l in lines['lines'] if l['start'] <= t <= l['end'] + 0.5), None)
        return f"{t:6.1f} s  {ln['text'][:70] if ln else '(between lines)'}"
    print(f'{a.id}: starts at {r[0][1]:.0%} (over 100 % = replays), ends at {r[-1][1]:.0%}; vs similar videos {r[-1][2]:.2f} (0.5 = typical)')
    drops = sorted(((r[i - 1][1] - r[i][1], r[i][0]) for i in range(1, len(r))), reverse=True)[:a.top]
    for d, x in sorted(drops, key=lambda z: z[1]): print(f'  -{d:4.0%} at {x:4.0%} of the video  {said(x)}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--channel', default='en', help='which channel in channel/series.json "channels" (en, hi, mirror); each has its own sign-in')
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('auth')
    u = sub.add_parser('upload'); u.add_argument('video'); u.add_argument('--at', help='publish time, UTC ISO 8601 (video stays private until then)')
    u.add_argument('--private', action='store_true'); u.add_argument('--playlist'); u.add_argument('--dry-run', action='store_true')
    u.add_argument('--replaces', metavar='OLD_ID', help='a not-yet-public upload this one replaces (unscheduled, kept private)')
    u.add_argument('--subs-later', action='store_true', help='skip the subtitles now (400 units) and queue them for `subs-due`')
    sub.add_parser('subs-due')
    sub.add_parser('pins-due')
    rp = sub.add_parser('reply'); rp.add_argument('thread', help='the comment thread ID (from `comments`)'); rp.add_argument('text')
    cm = sub.add_parser('comments'); cm.add_argument('--days', type=int, default=7); cm.add_argument('--all', action='store_true', help='include threads the channel already answered')
    me = sub.add_parser('meta'); me.add_argument('video'); me.add_argument('id', help='the YouTube video ID')
    t = sub.add_parser('thumb'); t.add_argument('video'); t.add_argument('id', help='the YouTube video ID')
    us = sub.add_parser('unschedule'); us.add_argument('id', help='the YouTube video ID')
    dl = sub.add_parser('delete'); dl.add_argument('ids', nargs='+', help='YouTube video IDs (private, unscheduled)')
    rs = sub.add_parser('reschedule'); rs.add_argument('id', help='the YouTube video ID'); rs.add_argument('--at', required=True, help='new publish time, UTC ISO 8601')
    rt = sub.add_parser('retention'); rt.add_argument('id', help='the YouTube video ID'); rt.add_argument('--video', help='its videos/<name> folder, to name the line at each drop'); rt.add_argument('--top', type=int, default=5)
    s = sub.add_parser('stats'); s.add_argument('--days', type=int, default=28); s.add_argument('--out', default='youtube-stats.json')
    b = sub.add_parser('banner'); b.add_argument('file', nargs='?', default=str(ROOT / 'channel/art/banner.jpg'))
    sh = sub.add_parser('shelve'); sh.add_argument('--dry-run', action='store_true')
    sp = sub.add_parser('split-shorts'); sp.add_argument('--dry-run', action='store_true')
    fi = sub.add_parser('finish'); fi.add_argument('video'); fi.add_argument('id', help='the uploaded video ID'); fi.add_argument('--at'); fi.add_argument('--playlist')
    fi.add_argument('--replaces', metavar='OLD_ID'); fi.add_argument('--skip', default='', help='steps already done: replace,thumb,subs,playlist,log')
    lg = sub.add_parser('languages', help='find titles shown in a language the video has no audio in'); lg.add_argument('--fix', action='store_true')
    wm = sub.add_parser('watermark'); wm.add_argument('file', nargs='?', default=str(ROOT / 'channel/art/icon.png'))
    a = ap.parse_args()
    global CHANNEL, TOKEN
    CHANNEL = a.channel
    if CHANNEL != 'en': TOKEN = HOME / f'youtube-token-{CHANNEL}.json'
    {'auth': lambda: auth(), 'upload': lambda: upload(a), 'meta': lambda: meta(a), 'thumb': lambda: thumb(a), 'stats': lambda: stats(a), 'retention': lambda: retention(a), 'banner': lambda: banner(a),
     'shelve': lambda: shelve(a), 'subs-due': lambda: subs_due(a), 'pins-due': lambda: pins_due(a), 'comments': lambda: comments(a), 'reply': lambda: reply(a), 'watermark': lambda: watermark(a), 'languages': lambda: languages(a), 'finish': lambda: finish(a), 'reschedule': lambda: reschedule(a), 'unschedule': lambda: unschedule(a), 'delete': lambda: delete(a), 'split-shorts': lambda: split_shorts(a)}[a.cmd]()


if __name__ == '__main__':
    main()
