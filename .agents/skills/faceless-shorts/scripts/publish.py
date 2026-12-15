"""One publish, every platform: the blog first, then a copy on each connected platform that links back to it.

  scripts/py scripts/publish.py <article.html> [--only blogger,devto,...] [--dry-run]
  scripts/py scripts/publish.py status                                   which platforms are connected

Why (2026-11-22, owner: "connect other blogging platforms ... trigger just one publish that should publish to everywhere"):
an article is written once (channel/blog/<slug>.html, format in blog.py) and published to peelthestack.blogspot.com, which
earns through AdSense and affiliate links. Every copy elsewhere carries the blog post as its canonical URL, so search engines
credit the blog and never treat the copies as duplicate content. Platforms without a publishing API (Substack, LinkedIn,
Quora) are not automated. Owner's rule (2026-11-22): "only work on that from where we can earn money": connect a platform only
when it pays us (Dev.to and Hashnode pay nothing, so they stay off; Medium only once its paid membership is affordable).
Connected platforms are the ones with a token in ~/.faceless-shorts/publish.json (owner-only file, never printed):
  { "devto": {"api_key"}, "hashnode": {"token", "publication_id"}, "medium": {"token"} }
Each publish is logged in channel/blog/published.json, so re-running never posts a second copy (it updates the blog only).
"""
import argparse, html, json, os, re, sys
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import blog  # noqa: E402

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
CONF = HOME / 'publish.json'
LOG = blog.ROOT / 'channel/blog/published.json'


class ToMarkdown(HTMLParser):
    """the small HTML our articles use (p, h2/h3, b/strong, i/em, a, ul/li, img, iframe, div boxes) as Markdown"""
    def __init__(self):
        super().__init__(); self.out, self.href, self.list = [], [], 0

    def handle_starttag(self, t, a):
        a = dict(a)
        if t in ('p', 'div'): self.out.append('\n\n')
        elif t in ('h1', 'h2', 'h3'): self.out.append('\n\n' + '#' * int(t[1]) + ' ')
        elif t in ('b', 'strong'): self.out.append('**')
        elif t in ('i', 'em'): self.out.append('*')
        elif t == 'br': self.out.append('  \n')
        elif t == 'ul': self.list += 1; self.out.append('\n')
        elif t == 'li': self.out.append('\n- ')
        elif t == 'a': self.href.append(a.get('href', '')); self.out.append('[')
        elif t == 'img': self.out.append(f"\n\n![{a.get('alt', '')}]({a.get('src', '')})\n\n")
        elif t == 'iframe' and 'youtube.com/embed/' in a.get('src', ''):
            vid = a['src'].split('/embed/')[1].split('?')[0]
            self.out.append(f'\n\n[▶ Watch the video on YouTube](https://www.youtube.com/watch?v={vid})\n\n')

    def handle_endtag(self, t):
        if t in ('b', 'strong'): self.out.append('**')
        elif t in ('i', 'em'): self.out.append('*')
        elif t == 'ul': self.list -= 1; self.out.append('\n')
        elif t == 'a': self.out.append(f']({self.href.pop() if self.href else ""})')
        elif t in ('h1', 'h2', 'h3'): self.out.append('\n')

    def handle_data(self, d):
        self.out.append(re.sub(r'\s+', ' ', d))

    def text(self):
        return re.sub(r'\n{3,}', '\n\n', ''.join(self.out)).strip() + '\n'


def markdown(body):
    p = ToMarkdown(); p.feed(body); return p.text()


def footer(url):
    return f'\n\n---\n*Originally published on [Peel the Stack]({url}). Watch our explainers on [YouTube](https://www.youtube.com/@PeeltheStack).*\n'


def tags(meta, n):
    return [re.sub(r'[^a-z0-9]', '', t.lower())[:25] for t in meta.get('labels', [])][:n] or ['technology']


def devto(c, meta, body, url):
    import requests
    r = requests.post('https://dev.to/api/articles', headers={'api-key': c['api_key']}, timeout=60, json={'article': {
        'title': meta['title'], 'body_markdown': markdown(body) + footer(url), 'published': True, 'canonical_url': url,
        'description': meta.get('description', ''), 'tags': tags(meta, 4)}})
    r.raise_for_status(); return r.json()['url']


def hashnode(c, meta, body, url):
    import requests
    q = 'mutation P($input: PublishPostInput!) { publishPost(input: $input) { post { url } } }'
    inp = {'title': meta['title'], 'contentMarkdown': markdown(body) + footer(url), 'publicationId': c['publication_id'],
           'originalArticleURL': url, 'tags': [{'slug': t, 'name': t} for t in tags(meta, 5)]}
    r = requests.post('https://gql.hashnode.com', headers={'Authorization': c['token']}, json={'query': q, 'variables': {'input': inp}}, timeout=60)
    r.raise_for_status(); j = r.json()
    if j.get('errors'): raise RuntimeError(j['errors'][0].get('message'))
    return j['data']['publishPost']['post']['url']


def medium(c, meta, body, url):
    import requests
    H = {'Authorization': f"Bearer {c['token']}"}
    me = requests.get('https://api.medium.com/v1/me', headers=H, timeout=30); me.raise_for_status()
    r = requests.post(f"https://api.medium.com/v1/users/{me.json()['data']['id']}/posts", headers=H, timeout=60, json={
        'title': meta['title'], 'contentFormat': 'html', 'content': f"<h1>{html.escape(meta['title'])}</h1>{body}",
        'canonicalUrl': url, 'tags': meta.get('labels', [])[:5], 'publishStatus': 'public'})
    r.raise_for_status(); return r.json()['data']['url']


PLATFORMS = {'devto': devto, 'hashnode': hashnode, 'medium': medium}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('article'); ap.add_argument('--only'); ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    conf = json.loads(CONF.read_text()) if CONF.exists() else {}
    if a.article == 'status':
        for p in ['blogger'] + list(PLATFORMS): print(f"{p:9s} {'connected' if p == 'blogger' or p in conf else 'not connected'}")
        return
    f = Path(a.article); meta, body = blog.article(f)
    only = set(a.only.split(',')) if a.only else None
    L = json.loads(LOG.read_text()) if LOG.exists() else {}
    done = L.setdefault(f.name, {})
    if a.dry_run:
        print(f"{meta['title']}\n  would publish to: " + ', '.join(p for p in ['blogger'] + [k for k in PLATFORMS if k in conf] if not only or p in only))
        print(markdown(body)[:600]); return
    if not only or 'blogger' in only:
        blog.post(argparse.Namespace(video=str(f), draft=False, update='blogger' in done))
        done['blogger'] = next(p['url'] for p in blog.service().posts().list(blogId=blog.blog_id(), maxResults=50, fetchBodies=False).execute()['items'] if p['title'] == meta['title'])
    url = done.get('blogger')
    for name, fn in PLATFORMS.items():
        if name not in conf or (only and name not in only): continue
        if name in done: print(f'{name}: already posted {done[name]}'); continue
        try: done[name] = fn(conf[name], meta, body, url); print(f'{name}: {done[name]}')
        except Exception as e: print(f'{name}: FAILED ({str(e)[:160]})')
    LOG.write_text(json.dumps(L, indent=1) + '\n')


if __name__ == '__main__':
    main()
