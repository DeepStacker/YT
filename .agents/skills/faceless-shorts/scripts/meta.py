"""Instagram and Facebook Reels: publish, schedule and read the numbers through Meta's official Graph API.

  scripts/py scripts/meta.py check                                  who the saved tokens belong to
  scripts/py scripts/meta.py page-token                             turn a short Graph API Explorer user token into a Page token that does not expire
  scripts/py scripts/meta.py refresh                                extend the Instagram token (60 days; run it at least monthly)
  scripts/py scripts/meta.py post <name> [--ig] [--fb] [--at UTC] [--dry-run]
                                                                    one Short as a Reel; --at schedules (Facebook natively, Instagram through the queue)
  scripts/py scripts/meta.py comments [--all]                       Facebook comments the Page has not answered; `reply <comment> "text"` answers one
  scripts/py scripts/meta.py caption <name>                         re-push a posted Facebook Reel's caption from its .reels.txt (e.g. a linked video changed)
  scripts/py scripts/meta.py due                                    publish queued Instagram Reels whose time has come (run it every 15 minutes)
  scripts/py scripts/meta.py stats                                  views, reach, likes, comments, shares and saves of everything posted

Why (2026-11-22, owner: "connect to Instagram and Facebook internally so that you can put everything automatically and get
everything automatically"): every Short also goes out as a Reel. The app "Peel the Stack Publisher" (developers.facebook.com,
owned by the owner's Facebook account, development mode: it only ever acts on our own accounts, so no App Review) uses
Instagram's own login (works without the Page link Meta blocked on the new account) and the Pages API.

<name> is a video folder under videos/ (renders/<name>.mp4 and the captions deliver.py writes to <name>.reels.txt) or, once
uploaded and removed, a master in ~/PeelTheStack-masters (captions then come from channel/published.json). Instagram's API
cannot schedule, so --at for Instagram adds a job to ~/.faceless-shorts/meta-queue.json and `due` publishes it on time.
Everything posted is logged in channel/reposts.json, and a Short is never posted twice to the same platform.
Secrets live in ~/.faceless-shorts/meta.json (owner-only file, never in the repo, never printed):
  { "app_id", "app_secret", "ig_user_id", "ig_token", "page_id", "page_token", "user_token" (short-lived, for page-token) }
"""
import argparse, datetime, json, os, re, sys, time
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
CONF, QUEUE = HOME / 'meta.json', HOME / 'meta-queue.json'
ROOT = Path(__file__).resolve().parents[4]
MASTERS = Path(os.environ.get('PTS_MASTERS', Path.home() / 'PeelTheStack-masters'))
LOG = ROOT / 'channel/reposts.json'
V = 'v27.0'   # the Graph API version the app was set up on (2026-11-22); Meta retires each version about two years after release
IG, FB = f'https://graph.instagram.com/{V}', f'https://graph.facebook.com/{V}'


def conf():
    if not CONF.exists(): sys.exit(f'missing {CONF}: see the setup notes at the top of this file')
    return json.loads(CONF.read_text())


def save_conf(c):
    CONF.write_text(json.dumps(c, indent=1)); CONF.chmod(0o600)


def call(method, url, **kw):
    import requests
    r = requests.request(method, url, timeout=kw.pop('timeout', 60), **kw)
    try: body = r.json()
    except ValueError: body = {'raw': r.text[:300]}
    if r.status_code >= 400 or 'error' in body:
        err = body.get('error', body)
        sys.exit(f"{method} {url.split('?')[0]}: {r.status_code} {err.get('message', err) if isinstance(err, dict) else err}")
    return body


def video_file(name):
    for p in (ROOT / 'videos' / name / 'renders' / f'{name}.mp4', MASTERS / name / f'{name}.mp4'):
        if p.exists(): return p
    sys.exit(f'no MP4 for {name} in videos/ or {MASTERS}')


def captions(name):
    """(instagram, facebook) captions: deliver.py's .reels.txt, else built from the published fingerprint"""
    # an uploaded video's folder is removed and its renders archived (clean.py --uploaded --remove): read the caption there
    rt = next((p for p in (ROOT / 'videos' / name / 'renders' / f'{name}.reels.txt', MASTERS / name / f'{name}.reels.txt') if p.exists()), None)
    if rt:
        ig, fb = rt.read_text().split('FACEBOOK', 1)
        return ig.replace('INSTAGRAM', '', 1).strip(), fb.strip()
    pub = {e['name']: e for e in json.loads((ROOT / 'channel/published.json').read_text())}
    if name not in pub: sys.exit(f'{name}: no {name}.reels.txt and no entry in channel/published.json')
    e = pub[name]; SJ = json.loads((ROOT / 'channel/series.json').read_text())
    tags = [t for t in (SJ.get('series', {}).get(e.get('series', ''), {}).get('hashtags', '') or '').split() if t.lower() != '#shorts'][:4]
    head = e['title'].replace('#shorts', '').strip(); ch = SJ.get('channel', {}).get('handle', '')
    hook = re.sub(r'\b[A-Z](?:-[A-Z])+\b', lambda m: m.group().replace('-', ''), e.get('hook', ''))   # the hook is narration: "N-S-A" is spelled for the voice
    url = e.get('url', '') if str(e.get('url', '')).startswith('http') else ''
    ig = '\n\n'.join(p for p in [head, hook, f'Full story on YouTube: {ch} (link in bio)' if ch else '', ' '.join(tags + ['#reels'])] if p)
    fb = '\n\n'.join(p for p in [head, hook, f'▶ Watch on YouTube: {url}' if url else '', ' '.join(tags)] if p)
    return ig, fb


def log_entries():
    return json.loads(LOG.read_text()) if LOG.exists() else []


def posted(name, platform):
    return any(x['name'] == name and x['platform'] == platform for x in log_entries())


def log(name, platform, media_id, at):
    L = log_entries(); L.append({'name': name, 'platform': platform, 'id': media_id, 'at': at})
    LOG.write_text(json.dumps(L, indent=1) + '\n')


CHUNK = 16 * 1024 * 1024


OFFSET_REFUSED = re.compile(r'Maximum accepted offset: (\d+)')


def upload_bytes(url, token, mp4, chunk=CHUNK, tries=4):
    """Meta's resumable upload in chunks: one request for a 400 MB master timed out mid-write twice (2026-12-12); each chunk
    goes at its own offset and a dropped chunk is retried, so a slow link only costs that chunk. Meta can also drop chunks
    it had acknowledged and answer the next one with 412 OffsetInvalidError naming the offset it really holds (113 MB
    flood-hi, 2026-12-14): the upload then resumes from that offset instead of failing"""
    import requests
    size = mp4.stat().st_size; head = {'Authorization': f'OAuth {token}', 'file_size': str(size)}; r = None
    off, fails = 0, 0
    with mp4.open('rb') as f:
        while off < size:
            f.seek(off); data = f.read(chunk)
            try: resp = requests.post(url, headers={**head, 'offset': str(off)}, data=data, timeout=300)
            except requests.exceptions.RequestException as e: resp, err = None, e
            else: err = None
            held = OFFSET_REFUSED.search(resp.text) if resp is not None and resp.status_code == 412 else None
            if resp is not None and resp.ok: r = resp.json(); off += len(data); fails = 0; continue
            fails += 1
            if fails >= tries: sys.exit(f'{mp4.name}: upload failed at byte {off} of {size}: {err or resp.text[:200]}')
            if held: off = int(held.group(1))   # resume where Meta says it is, the next attempt counts as a retry
            time.sleep(5 * fails)
    return r


def ig_publish(c, name, caption):
    """Reel through Instagram's resumable upload: container → bytes → wait for processing → publish"""
    mp4 = video_file(name)
    box = call('POST', f"{IG}/{c['ig_user_id']}/media", data={'media_type': 'REELS', 'upload_type': 'resumable', 'caption': caption,
                                                            'share_to_feed': 'true', 'access_token': c['ig_token']})
    upload_bytes(box['uri'], c['ig_token'], mp4)
    for _ in range(60):   # Instagram transcodes before it lets a Reel publish; a Short takes about a minute
        st = call('GET', f"{IG}/{box['id']}", params={'fields': 'status_code,status', 'access_token': c['ig_token']})
        if st.get('status_code') == 'FINISHED': break
        if st.get('status_code') in ('ERROR', 'EXPIRED'): sys.exit(f"{name}: Instagram refused the video: {st.get('status')}")
        time.sleep(10)
    else: sys.exit(f'{name}: Instagram still processing after 10 minutes; container {box["id"]}')
    return call('POST', f"{IG}/{c['ig_user_id']}/media_publish", data={'creation_id': box['id'], 'access_token': c['ig_token']})['id']


def fb_publish(c, name, caption, at=None):
    """Page Reel: start → bytes → finish (scheduled natively when `at` is given)"""
    mp4 = video_file(name); url = f"{FB}/{c['page_id']}/video_reels"; tok = c['page_token']
    st = call('POST', url, data={'upload_phase': 'start', 'access_token': tok})
    upload_bytes(st['upload_url'], tok, mp4)
    fin = {'upload_phase': 'finish', 'video_id': st['video_id'], 'description': caption, 'access_token': tok,
           'video_state': 'SCHEDULED' if at else 'PUBLISHED'}
    if at: fin['scheduled_publish_time'] = str(int(utc(at).timestamp()))
    call('POST', url, data=fin)
    return st['video_id']


def caption(a):
    """re-push a posted Facebook Reel's caption from the current .reels.txt (a linked video changed id, 2026-11-27);
    works on scheduled Reels too. Instagram captions can't be edited through the API."""
    c = conf(); ids = [x['id'] for x in log_entries() if x['name'] == a.name and x['platform'] == 'facebook']
    if not ids: sys.exit(f'{a.name}: no Facebook post in {LOG.name}')
    fb = captions(a.name)[1]
    for i in ids: call('POST', f"{FB}/{i}", data={'description': fb, 'access_token': c['page_token']}); print(f'{a.name}: Facebook caption updated ({i})')


def comments(a):
    """viewer comments on our published Facebook Reels that the Page has not answered (owner, 2026-11-28: "handle comments
    everywhere"); Instagram's API is blocked by the owner's Meta restriction, so its comments are read by hand"""
    c = conf(); tok = c['page_token']; me = c['page_id']; now = datetime.datetime.now(datetime.timezone.utc); n = 0
    for x in log_entries():
        if x['platform'] != 'facebook' or (x.get('at') and utc(x['at']) > now): continue
        try: r = call('GET', f"{FB}/{x['id']}/comments", params={'fields': 'id,from,message,created_time,comments{from}', 'access_token': tok})
        except SystemExit: continue
        for cm in r.get('data', []):
            if (cm.get('from') or {}).get('id') == me: continue
            if any((k.get('from') or {}).get('id') == me for k in (cm.get('comments') or {}).get('data', [])) and not a.all: continue
            n += 1; print(f"[{x['name']}] {(cm.get('from') or {}).get('name', 'someone')}: {cm.get('message', '')[:200]}  (comment {cm['id']})")
    print(f'{n} Facebook comment(s) waiting for a reply')


def reply(a):
    """answer a Facebook comment as the Page and log it next to the YouTube replies (channel/comment-replies.csv)"""
    import csv
    c = conf(); tok = c['page_token']
    cm = call('GET', f"{FB}/{a.comment}", params={'fields': 'message,from', 'access_token': tok})
    r = call('POST', f"{FB}/{a.comment}/comments", data={'message': a.text, 'access_token': tok})
    log = ROOT / 'channel/comment-replies.csv'; new = not log.exists()
    with log.open('a', newline='') as fh:
        w = csv.writer(fh)
        if new: w.writerow(['replied_at', 'channel', 'video_id', 'video_title', 'author', 'comment', 'reply', 'thread', 'reply_id'])
        w.writerow([datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'facebook', a.comment.split('_')[0], '',
                    (cm.get('from') or {}).get('name', ''), cm.get('message', ''), a.text, a.comment, r.get('id', '')])
    print(f"replied on Facebook ({r.get('id')})")


def utc(s):
    return datetime.datetime.fromisoformat(s.replace('Z', '+00:00')).astimezone(datetime.timezone.utc)


def post(a):
    ig_cap, fb_cap = captions(a.name)
    want = [p for p, on in (('instagram', a.ig), ('facebook', a.fb)) if on] or ['instagram', 'facebook']
    if a.at and utc(a.at) < datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=10): sys.exit('--at must be at least 10 minutes ahead')
    for p in want:
        if posted(a.name, p): print(f'{a.name}: already on {p}, skipped'); continue
        print(f"{a.name} → {p}{' at ' + a.at if a.at else ' now'} · {video_file(a.name).stat().st_size / 1e6:.1f} MB")
        if a.dry_run: print((ig_cap if p == 'instagram' else fb_cap) + '\n'); continue
        c = conf()
        if p == 'facebook': mid = fb_publish(c, a.name, fb_cap, a.at)
        elif a.at:
            Q = json.loads(QUEUE.read_text()) if QUEUE.exists() else []
            Q.append({'name': a.name, 'at': a.at}); QUEUE.write_text(json.dumps(Q, indent=1)); print('  queued: `meta.py due` publishes it'); continue
        else: mid = ig_publish(c, a.name, ig_cap)
        log(a.name, p, mid, a.at or datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')); print(f'  done: {mid}')


def due(a):
    Q = json.loads(QUEUE.read_text()) if QUEUE.exists() else []
    now = datetime.datetime.now(datetime.timezone.utc); keep = []
    for job in Q:
        if utc(job['at']) > now: keep.append(job); continue
        if not posted(job['name'], 'instagram'):
            mid = ig_publish(conf(), job['name'], captions(job['name'])[0]); log(job['name'], 'instagram', mid, now.isoformat(timespec='seconds'))
            print(f"{job['name']} → instagram: {mid}")
    QUEUE.write_text(json.dumps(keep, indent=1))


def check(a):
    c = conf()
    if c.get('ig_token'):
        me = call('GET', f'{IG}/me', params={'fields': 'user_id,username,account_type', 'access_token': c['ig_token']}); print(f"Instagram: @{me['username']} ({me.get('account_type')}) id {me['user_id']}")
    if c.get('page_token'):
        me = call('GET', f'{FB}/me', params={'fields': 'id,name', 'access_token': c['page_token']}); print(f"Facebook Page: {me['name']} id {me['id']}")


def page_token(a):
    """the Page token Meta never expires: short user token → long-lived user token → the Page's token"""
    c = conf()
    long = call('GET', f'{FB}/oauth/access_token', params={'grant_type': 'fb_exchange_token', 'client_id': c['app_id'],
                                                          'client_secret': c['app_secret'], 'fb_exchange_token': c['user_token']})['access_token']
    pages = call('GET', f'{FB}/me/accounts', params={'fields': 'id,name,access_token', 'access_token': long})['data']
    pg = next((p for p in pages if p['id'] == c.get('page_id')), pages[0] if len(pages) == 1 else None)
    if not pg: sys.exit(f"several Pages and no page_id in {CONF}: " + ', '.join(f"{p['name']} {p['id']}" for p in pages))
    c.update(page_id=pg['id'], page_token=pg['access_token']); c.pop('user_token', None); save_conf(c); print(f"Page token saved for {pg['name']}")


def refresh(a):
    c = conf(); r = call('GET', 'https://graph.instagram.com/refresh_access_token', params={'grant_type': 'ig_refresh_token', 'access_token': c['ig_token']})
    c['ig_token'] = r['access_token']; save_conf(c); print(f"Instagram token extended ({int(r.get('expires_in', 0)) // 86400} days)")


def stats(a):
    """insights for every logged post. Instagram Reels posted by hand (no API token while the account restriction lasts)
    and Reels still scheduled have none yet: they are listed as skipped instead of stopping the report (2026-11-27)"""
    c = conf(); out = []; now = datetime.datetime.now(datetime.timezone.utc)
    for x in log_entries():
        if x.get('at') and utc(x['at']) > now: out.append({**x, 'skipped': 'scheduled'}); continue
        if x['platform'] == 'instagram' and not c.get('ig_token'): out.append({**x, 'skipped': 'no Instagram API token (posted by hand)'}); continue
        try:
            ins = (call('GET', f"{IG}/{x['id']}/insights", params={'metric': 'views,reach,likes,comments,shares,saved', 'access_token': c['ig_token']})
                   if x['platform'] == 'instagram' else call('GET', f"{FB}/{x['id']}/video_insights", params={'access_token': c['page_token']}))
        except SystemExit as e: out.append({**x, 'skipped': str(e)[:120]}); continue
        out.append({**x, **{m['name']: (m.get('values') or [{}])[0].get('value') for m in ins.get('data', [])}})
    print(json.dumps(out, indent=1))


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    for n in ('check', 'page-token', 'refresh', 'due', 'stats'): sub.add_parser(n)
    sub.add_parser('caption').add_argument('name')
    cm = sub.add_parser('comments'); cm.add_argument('--all', action='store_true')
    rp = sub.add_parser('reply'); rp.add_argument('comment'); rp.add_argument('text')
    p = sub.add_parser('post'); p.add_argument('name'); p.add_argument('--ig', action='store_true'); p.add_argument('--fb', action='store_true')
    p.add_argument('--at', help='publish time, UTC ISO 8601'); p.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    {'check': check, 'page-token': page_token, 'refresh': refresh, 'post': post, 'due': due, 'stats': stats, 'caption': caption, 'comments': comments, 'reply': reply}[a.cmd](a)


if __name__ == '__main__':
    main()
