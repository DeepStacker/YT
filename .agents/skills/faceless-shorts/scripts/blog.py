"""The channel's blog (peelthestack.blogspot.com): publish an article written from a video's research.

  scripts/py scripts/blog.py auth                                   one-time Google sign-in (Blogger scope only)
  scripts/py scripts/blog.py post <video> [--draft] [--update]      publish renders/<name>.article.html
  scripts/py scripts/blog.py list                                   the blog's posts (title, status, url)
  scripts/py scripts/blog.py comments                               readers' comments: live, awaiting moderation, spam

Why (2026-11-22, owner: "website or newsletter from each video's research ... just a posting thing"): every video already
has checked sources, numbers and pictures, so an article costs little and earns from US search traffic for months (affiliate
links now, AdSense once the blog qualifies). Articles are written for readers, never a pasted transcript (search engines bury
those): the video's question answered up front, the sourced facts with their links, our own frames as pictures, the embedded
video, the products with their disclosure, and a link to the series playlist.
An article lives at videos/<name>/renders/<name>.article.html (or channel/blog/<slug>.html once the video's folder is removed) with a first-line comment holding its metadata:
  <!-- {"title": "...", "labels": ["RAM", "Worth It"], "description": "search snippet"} -->
The blog ID is channel/series.json "reposts.blog.blog_id". The token is ~/.faceless-shorts/blog-token.json (owner-only);
the OAuth client is the one youtube.py uses (Blogger API enabled in its Google Cloud project, 2026-11-22).
"""
import argparse, json, os, re, sys
from pathlib import Path
import ipv4_first  # noqa: F401  (Google API calls over IPv4 first: see ipv4_first.py)

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
CLIENT, TOKEN = HOME / 'youtube-client.json', HOME / 'blog-token.json'
SCOPES = ['https://www.googleapis.com/auth/blogger']
ROOT = Path(__file__).resolve().parents[4]


def blog_id():
    return json.loads((ROOT / 'channel/series.json').read_text())['reposts']['blog']['blog_id']


def service():
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    if not TOKEN.exists(): sys.exit('not signed in: run `blog.py auth` first')
    c = Credentials.from_authorized_user_file(str(TOKEN), SCOPES)
    if not c.valid: c.refresh(Request()); TOKEN.write_text(c.to_json()); TOKEN.chmod(0o600)
    return build('blogger', 'v3', credentials=c)


def auth(a):
    from google_auth_oauthlib.flow import InstalledAppFlow
    c = InstalledAppFlow.from_client_secrets_file(str(CLIENT), SCOPES).run_local_server(port=0, prompt='consent')
    TOKEN.write_text(c.to_json()); TOKEN.chmod(0o600); print(f'signed in; token saved to {TOKEN}')


def article(video):
    v = Path(video).resolve(); f = v if v.suffix == '.html' else v / 'renders' / f'{v.name}.article.html'   # or channel/blog/<slug>.html for uploaded videos whose folder is gone
    if not f.exists(): sys.exit(f'no {f}: write the article first')
    html = f.read_text(); m = re.match(r'\s*<!--\s*(\{.*?\})\s*-->', html, re.S)
    if not m: sys.exit(f'{f}: the first line must be a <!-- {{"title": ..., "labels": [...]}} --> metadata comment')
    return json.loads(m.group(1)), html[m.end():].strip()


def post(a):
    meta, body = article(a.video); bs = service(); bid = blog_id()
    old = next((p for p in bs.posts().list(blogId=bid, status=['LIVE', 'DRAFT', 'SCHEDULED'], maxResults=500, fetchBodies=False).execute().get('items', [])
                if p['title'] == meta['title']), None)
    if old and not a.update: sys.exit(f"already posted: {old['url'] or old['id']} (use --update to replace its text)")
    data = {'title': meta['title'], 'content': body, 'labels': meta.get('labels', [])}
    if old: r = bs.posts().update(blogId=bid, postId=old['id'], body=data).execute()
    else: r = bs.posts().insert(blogId=bid, body=data, isDraft=a.draft).execute()
    print(f"{'updated' if old else ('draft saved' if a.draft else 'published')}: {r.get('url') or r['id']}")


def lst(a):
    for p in service().posts().list(blogId=blog_id(), status=['LIVE', 'DRAFT', 'SCHEDULED'], maxResults=500, fetchBodies=False).execute().get('items', []):
        print(f"{p.get('status', ''):9s} {p['title']}  {p.get('url', '')}")


def comments(a):
    # The Blogger API can list and moderate comments but cannot post one, so replies go in on the post page in Chrome.
    s, bid = service(), blog_id()
    for st in ('PENDING', 'LIVE', 'SPAM'):
        items = s.comments().listByBlog(blogId=bid, status=[st], maxResults=100).execute().get('items', [])
        print(f"{st}: {len(items)}")
        for c in items:
            print(f"  {c['published'][:10]}  {c.get('author', {}).get('displayName', '?')}  post {c['post']['id']}  {c['id']}\n    {c['content'][:300]}")


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('auth'); sub.add_parser('list'); sub.add_parser('comments')
    p = sub.add_parser('post'); p.add_argument('video'); p.add_argument('--draft', action='store_true'); p.add_argument('--update', action='store_true')
    a = ap.parse_args(); {'auth': auth, 'post': post, 'list': lst, 'comments': comments}[a.cmd](a)


if __name__ == '__main__':
    main()
