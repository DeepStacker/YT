"""Publish and measure through the official YouTube APIs (free; main venv: google-api-python-client, google-auth-oauthlib).

  scripts/py scripts/youtube.py auth                           one time: the channel owner signs in and allows access
  scripts/py scripts/youtube.py upload <video> [--at 2026-11-21T13:30:00Z] [--private] [--playlist "How It Actually Makes Money"] [--dry-run]
  scripts/py scripts/youtube.py stats [--days 28] [--out table.json]   per-video numbers for channel/metrics_import.py

Why (2026-11-20): Studio's browser upload only takes files under 10 MB, so long videos went up as blurry 270-430 kbps
copies, every upload took ~25 clicks, and nothing could be scheduled. The API uploads the full master, schedules
(--at: private until then, then public), sets the thumbnail, subtitles (.srt) and playlist in one command.
Setup (the owner, once, about 10 minutes; nothing is paid): Google Cloud console → new project → enable "YouTube Data API
v3" and "YouTube Analytics API" → OAuth consent screen (External, add yourself as a test user) → Credentials → OAuth
client ID → Desktop app → download the JSON to ~/.faceless-shorts/youtube-client.json → run `youtube.py auth` and sign in
with the channel's Google account. The token is saved to ~/.faceless-shorts/youtube-token.json (owner-only file); nothing
secret is kept in the repo. Quota: 10,000 units a day by default; one full upload (video 1,600 + thumbnail 50 + captions 400
+ playlist 50) is about 2,100, so about 4 a day; ask Google for more quota (free) before going past that.
Uses: renders/<name>.mp4, .thumb.jpg, .srt, .description.txt (deliver.py) and script.json (title, lang, upload.tags).
"""
import argparse, datetime, json, os, sys
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
CLIENT, TOKEN = HOME / 'youtube-client.json', HOME / 'youtube-token.json'
SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube',
          'https://www.googleapis.com/auth/yt-analytics.readonly']
ROOT = Path(__file__).resolve().parents[4]


def creds():
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    if not TOKEN.exists(): sys.exit(f'not signed in: run `youtube.py auth` first ({TOKEN} missing)')
    c = Credentials.from_authorized_user_file(str(TOKEN), SCOPES)
    if not c.valid:
        c.refresh(Request()); TOKEN.write_text(c.to_json()); TOKEN.chmod(0o600)
    return c


def auth():
    from google_auth_oauthlib.flow import InstalledAppFlow
    if not CLIENT.exists(): sys.exit(f'missing {CLIENT}: see the setup steps at the top of this file')
    c = InstalledAppFlow.from_client_secrets_file(str(CLIENT), SCOPES).run_local_server(port=0, prompt='consent')
    TOKEN.write_text(c.to_json()); TOKEN.chmod(0o600); print(f'signed in; token saved to {TOKEN}')


def playlist_id(yt, title):
    req = yt.playlists().list(part='snippet', mine=True, maxResults=50)
    while req:
        r = req.execute()
        for p in r.get('items', []):
            if p['snippet']['title'].strip().lower() == title.strip().lower(): return p['id']
        req = yt.playlists().list_next(req, r)
    sys.exit(f'no playlist named "{title}" on the channel')


def upload(a):
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    v = Path(a.video).resolve(); name = v.name; S = json.loads((v / 'script.json').read_text()); R = v / 'renders'
    mp4, thumb, srt, desc = R / f'{name}.mp4', R / f'{name}.thumb.jpg', R / f'{name}.srt', R / f'{name}.description.txt'
    if not mp4.exists(): sys.exit(f'no {mp4}: render first (build.py)')
    if not desc.exists(): sys.exit(f'no {desc}: run deliver.py first')
    lang = S.get('lang', 'en-us').split('-')[0]
    status = {'privacyStatus': 'private' if (a.private or a.at) else 'public', 'selfDeclaredMadeForKids': False}
    if a.at: status['publishAt'] = a.at
    body = {'snippet': {'title': S['title'][:100], 'description': desc.read_text()[:5000], 'tags': (S.get('upload') or {}).get('tags', []),
                        'categoryId': '27', 'defaultLanguage': lang, 'defaultAudioLanguage': lang}, 'status': status}
    print(f'{name}: "{body["snippet"]["title"]}" · {status["privacyStatus"]}{" until " + a.at if a.at else ""} · {mp4.stat().st_size / 1e6:.1f} MB'
          + (f' · playlist "{a.playlist}"' if a.playlist else ''))
    if a.dry_run: print('dry run: nothing uploaded'); return
    yt = build('youtube', 'v3', credentials=creds())
    req = yt.videos().insert(part='snippet,status', body=body, media_body=MediaFileUpload(str(mp4), chunksize=8 * 1024 * 1024, resumable=True))
    res = None
    while res is None:
        st, res = req.next_chunk()
        if st: print(f'  uploading {int(st.progress() * 100)}%', flush=True)
    vid = res['id']; print(f'  uploaded: https://youtu.be/{vid}')
    if thumb.exists(): yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(thumb))).execute(); print('  thumbnail set')
    if srt.exists():
        yt.captions().insert(part='snippet', body={'snippet': {'videoId': vid, 'language': lang, 'name': 'English' if lang == 'en' else lang}},
                             media_body=MediaFileUpload(str(srt), mimetype='application/octet-stream')).execute(); print('  subtitles added')
    if a.playlist:
        yt.playlistItems().insert(part='snippet', body={'snippet': {'playlistId': playlist_id(yt, a.playlist), 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}}).execute()
        print(f'  added to "{a.playlist}"')
    print(f'Next: add the row to docs/video-metrics.csv; the end screen and the Related-video link are still set in Studio (no API).')


def stats(a):
    from googleapiclient.discovery import build
    c = creds(); yt = build('youtube', 'v3', credentials=c); ya = build('youtubeAnalytics', 'v2', credentials=c)
    end = datetime.date.today(); start = end - datetime.timedelta(days=a.days)
    r = ya.reports().query(ids='channel==MINE', startDate=start.isoformat(), endDate=end.isoformat(), dimensions='video',
                           metrics='views,averageViewPercentage,subscribersGained', sort='-views', maxResults=200).execute()
    rows = r.get('rows', []); ids = [x[0] for x in rows]; titles = {}
    for i in range(0, len(ids), 50):
        for it in yt.videos().list(part='snippet', id=','.join(ids[i:i + 50])).execute().get('items', []): titles[it['id']] = it['snippet']['title']
    out = [{'id': vid, 'title': titles.get(vid, vid), 'views': v, 'avg_viewed': round(p, 1), 'stayed': '', 'subs': s} for vid, v, p, s in rows]
    Path(a.out).write_text(json.dumps(out, indent=1)); print(f'{len(out)} videos ({start} to {end}) → {a.out}; next: python3 channel/metrics_import.py {a.out}')


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('auth')
    u = sub.add_parser('upload'); u.add_argument('video'); u.add_argument('--at', help='publish time, UTC ISO 8601 (video stays private until then)')
    u.add_argument('--private', action='store_true'); u.add_argument('--playlist'); u.add_argument('--dry-run', action='store_true')
    s = sub.add_parser('stats'); s.add_argument('--days', type=int, default=28); s.add_argument('--out', default='youtube-stats.json')
    a = ap.parse_args()
    {'auth': lambda: auth(), 'upload': lambda: upload(a), 'stats': lambda: stats(a)}[a.cmd]()


if __name__ == '__main__':
    main()
