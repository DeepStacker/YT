"""Build preview.html from peelthestack-theme.xml (its b:skin CSS and script, verbatim) and the real
articles in channel/blog/. Run after any theme change: python3 channel/blog/theme/make_preview.py

The markup below mirrors what the theme's includables render on Blogger, filled with
representative content, so the look can be checked before installing.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # channel/blog
THEME = ROOT / 'theme' / 'peelthestack-theme.xml'
OUT = ROOT / 'theme' / 'preview.html'

xml = THEME.read_text(encoding='utf-8')
css = re.search(r"<b:skin version='1.0.0'><!\[CDATA\[(.*?)\]\]></b:skin>", xml, re.S).group(1)
js = re.search(r"(/\* PTS-JS-START.*?/\* PTS-JS-END \*/)", xml, re.S).group(1)
about_html = re.search(r"<b:widget-setting name='content'><!\[CDATA\[(.*?)\]\]></b:widget-setting>", xml, re.S).group(1)

LOGO = 'https://yt3.ggpht.com/2ceLS3bAcqbshfBbU73FhTdRem0Sop_RJnKd5vjocwx1YniduUIXd-rpyU55sHFG-XAJohe-8Q=s{}-c-k-c0x00ffffff-no-rj'
SUB = 'https://www.youtube.com/@PeeltheStack?sub_confirmation=1'
HOME = 'preview.html?view=home'

# Display order (newest first) and dates are representative for the mock-up.
ORDER = ['costco', 'ai-bubble', 'nvidia', 'dark-file-02', 'airlines-credit-cards', 'short-gta6-price',
         'internet-outage', 'chatgpt-next-word', 'ai-water-power']
DATES = ['Nov 21, 2026', 'Nov 20, 2026', 'Nov 19, 2026', 'Nov 18, 2026', 'Nov 17, 2026', 'Nov 16, 2026',
         'Nov 15, 2026', 'Nov 14, 2026', 'Nov 13, 2026']


def load(slug):
    raw = (ROOT / f'{slug}.html').read_text(encoding='utf-8')
    meta = json.loads(re.match(r'<!-- (\{.*?\}) -->', raw).group(1))
    body = re.sub(r'^<!--.*?-->\s*', '', raw, flags=re.S)
    img = re.search(r'<img src="([^"]+)"', body).group(1)
    first_p = re.sub(r'<[^>]+>', '', re.search(r'<p>(.*?)</p>', body, re.S).group(1))
    words = len(re.sub(r'<[^>]+>', ' ', body).split())
    return dict(slug=slug, body=body, img=img, words=words, snippet=first_p, **meta)


posts = [load(s) for s in ORDER]
SERIES = {'How It Actually Makes Money', 'AI Unmasked', 'Dark Files', 'Game Money', 'Internet Breakdowns'}


def esc(s):
    return html.escape(s, quote=True)


def snippet(text, n):
    return esc(text if len(text) <= n else text[:n].rsplit(' ', 1)[0] + '...')


def pills(labels):
    ordered = sorted(labels)  # Blogger lists labels alphabetically; the theme JS moves the series first.
    return '<div class="pills">' + ''.join(
        f'<a class="pill" data-label="{esc(l)}" href="preview.html?view=home" rel="tag">{esc(l)}</a>' for l in ordered) + '</div>'


def card(p, date, featured=False):
    mins = f'{max(1, round(p["words"] / 230))} min read'
    if featured:
        return f'''<article class="card card-featured" data-post-id="{p['slug']}">
<div class="card-thumb"><span class="badge-latest">Latest</span><img decoding="async" alt="{esc(p['title'])}" src="{p['img']}" fetchpriority="high" width="1200" height="675"></div>
<div class="card-body">{pills(p['labels'])}<h2 class="card-title"><a href="preview.html?view=post">{esc(p['title'])}</a></h2>
<p class="card-snippet">{snippet(p['snippet'], 240)}</p>
<div class="meta"><time>{date}</time><span class="rt">{mins}</span></div></div></article>
<h2 class="section-heading">More explainers</h2>'''
    return f'''<article class="card" data-post-id="{p['slug']}">
<div class="card-thumb"><img decoding="async" alt="{esc(p['title'])}" src="{p['img']}" loading="lazy" width="640" height="360"></div>
<div class="card-body">{pills(p['labels'])}<h3 class="card-title"><a href="preview.html?view=post">{esc(p['title'])}</a></h3>
<p class="card-snippet">{snippet(p['snippet'], 170)}</p>
<div class="meta"><time>{date}</time><span class="rt">{mins}</span></div></div></article>'''


def icon_play():
    return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>'


# Pull the exact share / footer / header markup out of the XML so the preview cannot drift.
def section(pattern):
    return re.search(pattern, xml, re.S).group(0)


def xml_to_html(fragment):
    """Turn the theme's static XML markup into plain HTML for the preview."""
    f = fragment
    f = re.sub(r"expr:href='data:blog\.homepageUrl \+ &quot;([^&]*)&quot;'", lambda m: f"href='preview.html?view={'page' if 'contact' in m.group(1) else 'home'}'", f)
    f = re.sub(r"expr:href='data:blog\.homepageUrl'", "href='preview.html?view=home'", f)
    f = re.sub(r"expr:action='[^']*'", "action='#'", f)
    f = re.sub(r"<(span|div|p|textarea)([^>]*)/>", r"<\1\2></\1>", f)
    return f


header_xml = section(r"<header class='site-header'.*?</header>")
header_html = xml_to_html(header_xml)
header_html = re.sub(r"<b:section[^>]*>\s*<b:widget id='Header1'.*?</b:section>", f'''<div class="brand section" id="header"><div class="widget Header" id="Header1">
<a class="brand-link" href="preview.html?view=home" rel="home"><img alt="" class="brand-logo" height="42" src="{LOGO.format(120)}" width="42">
<span class="brand-text"><span class="brand-name">Peel the Stack</span><span class="brand-tagline">Tech, AI and money, one layer at a time</span></span></a></div></div>''', header_html, flags=re.S)


def nav(current):
    items = [('Home', 'home'), ('About', 'about'), ('Contact', 'page'), ('Privacy Policy', 'about'), ('Disclaimer', 'about')]
    lis = ''.join(f'<li><a href="preview.html?view={v}"{" aria-current=\"page\"" if t == current else ""}>{t}</a></li>' for t, v in items)
    return f'<div class="nav-section section" id="nav"><div class="widget PageList" id="PageList1"><ul class="nav-list">{lis}</ul></div></div>'


footer_xml = section(r"<footer class='site-footer'>.*?</footer>")
footer_html = xml_to_html(footer_xml)
footer_html = re.sub(r"<b:section.*?</b:section>", '<span>Powered by <a href="https://www.blogger.com" rel="nofollow noopener" target="_blank">Blogger</a></span><a href="https://www.blogger.com/go/report-abuse" rel="noopener nofollow" target="_blank">Report abuse</a>', footer_html, flags=re.S)

search_html = xml_to_html(section(r"<div class='side-card search-card'>.*?</form>\s*</div>"))
home_intro = xml_to_html(section(r"<section aria-labelledby='home-title' class='home-intro'>.*?</section>"))
home_intro = re.sub(r"expr:href='[^']*'", "href='preview.html?view=home'", home_intro)

popular = ''.join(f'<li><a class="popular-item" href="preview.html?view=post"><img alt="" src="{p["img"]}" width="84" height="48" loading="lazy"><span class="popular-title">{esc(p["title"])}</span></a></li>' for p in [posts[i] for i in (0, 3, 1, 5, 2)])
label_counts = {}
for slug in [p.stem for p in ROOT.glob('*.html')]:
    for l in load(slug)['labels']:
        label_counts[l] = label_counts.get(l, 0) + 1
labels = ''.join(f'<a class="pill" data-label="{esc(l)}" href="preview.html?view=home">{esc(l)}<span class="count">{c}</span></a>'
                 for l, c in sorted(label_counts.items(), key=lambda kv: (-kv[1], kv[0])))
sidebar = f'''<aside aria-label="Sidebar" class="sidebar">{search_html}
<div class="sidebar-section section" id="sidebar">
<div class="widget HTML" id="HTML1"><div class="side-card about-card"><h2 class="visually-hidden">About Peel the Stack</h2>{about_html}</div></div>
<div class="widget PopularPosts" id="PopularPosts1"><div class="side-card"><h2 class="side-title">Popular explainers</h2><ol class="popular-list">{popular}</ol></div></div>
<div class="widget Label" id="Label1"><div class="side-card"><h2 class="side-title">Series and topics</h2><div class="label-cloud">{labels}</div></div></div>
<div class="widget BlogArchive" id="BlogArchive1"><div class="side-card"><h2 class="side-title">Archive</h2><ul class="archive-list"><li><a href="#"><span>November 2026</span><span class="count">{len(list(ROOT.glob('*.html')))}</span></a></li></ul></div></div>
</div></aside>'''

home_main = f'''{home_intro}
<div class="posts-section section" id="main-posts"><div class="widget Blog" id="Blog1"><div class="post-list">
{card(posts[0], DATES[0], featured=True)}
{''.join(card(p, d) for p, d in zip(posts[1:], DATES[1:]))}
</div><nav aria-label="More articles" class="list-pager"><a class="btn btn-ghost older" href="#">Older articles &#8594;</a></nav></div></div>'''

art = posts[0]
share_html = xml_to_html(section(r"<section aria-label='Share this article'.*?</section>"))
share_html = re.sub(r"expr:data-title='[^']*' expr:data-url='[^']*'", f"data-title=\"{esc(art['title'])}\" data-url=\"https://peelthestack.blogspot.com/2026/11/how-costco-actually-makes-money-its-not.html\"", share_html)
share_html = re.sub(r"expr:href='[^']*'", "href='#'", share_html)
cta_html = xml_to_html(section(r"<aside aria-labelledby='watch-cta-title' class='watch-cta'>.*?</aside>"))
about_box = xml_to_html(section(r"<aside aria-labelledby='about-box-title' class='about-box'>.*?</aside>"))
about_box = re.sub(r"expr:href='[^']*'", "href='preview.html?view=about'", about_box)
related = ''.join(f'''<a class="mini-card" href="preview.html?view=post"><span class="card-thumb"><img alt="" loading="lazy" src="{re.sub(r'(maxres|hq)default', 'mqdefault', p['img'])}" width="480" height="270"></span>
<span class="mini-card-body"><span class="mini-card-title">{esc(p['title'])}</span><span class="mini-card-date">{d}</span></span></a>''' for p, d in [(posts[4], DATES[4]), (posts[2], DATES[2]), (posts[6], DATES[6])])
comments = f'''<section class="comments threaded" id="comments"><h3 class="title">Comments</h3><div class="comments-content"><div id="comment-holder"><div class="comment-thread"><ol>
<li class="comment"><div class="avatar-image-container"><img alt="" src="{LOGO.format(72)}"></div><div class="comment-block"><div class="comment-header"><cite class="user">Dana R.</cite><span class="datetime"><a href="#">November 21, 2026 at 6:12 PM</a></span></div>
<p class="comment-content">The bit about selling inventory before paying for it was new to me. That explains a lot about why they can keep prices so low.</p><span class="comment-actions"><a href="#">Reply</a></span></div>
<div class="comment-replies"><div class="comment-thread"><ol><li class="comment"><div class="avatar-image-container"><img alt="" src="{LOGO.format(72)}"></div><div class="comment-block"><div class="comment-header"><cite class="user">Peel the Stack</cite><span class="datetime"><a href="#">November 21, 2026 at 7:40 PM</a></span></div>
<p class="comment-content">Thanks, Dana. It's in the 10-K: inventory of about $19.3 billion against $22.6 billion owed to suppliers.</p><span class="comment-actions"><a href="#">Reply</a></span></div></li></ol></div></div></li>
</ol></div></div></div><p class="comment-footer"><div class="comment-form"><h4 id="comment-post-message">Post a Comment</h4>
<div style="height:120px;border:1px solid var(--line-2);border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:14px;background:var(--bg)">Blogger's comment box loads here</div></div></p></section>'''

post_main = f'''<div class="posts-section section" id="main-posts"><div class="widget Blog" id="Blog1">
<article class="entry" id="post-1"><nav aria-label="Breadcrumb" class="breadcrumb"><a href="preview.html?view=home">Home</a><span aria-hidden="true" class="sep">&#8250;</span><a class="crumb-label" href="preview.html?view=home">{esc(sorted(art['labels'])[0])}</a></nav>
<header class="entry-header">{pills(art['labels'])}<h1 class="entry-title">{esc(art['title'])}</h1>
<div class="meta"><span class="byline"><img alt="" height="28" src="{LOGO.format(56)}" width="28">Peel the Stack</span><span aria-hidden="true" class="sep">&#183;</span><time>November 21, 2026</time><span class="rt" data-rt-self="true"></span></div></header>
<div class="post-body entry-content">{art['body']}</div>
{cta_html}{share_html}{about_box}
<section aria-labelledby="related-title" class="related"><h2 class="related-title" id="related-title">Keep reading</h2><div class="related-grid">{related}</div></section>
<nav aria-label="Newer and older articles" class="post-nav"><a class="older" href="preview.html?view=post"><span class="dir">Older &#8594;</span><span class="ttl">{esc(posts[1]['title'])}</span></a></nav>
{comments}</article></div></div>'''

contact_form = xml_to_html(section(r"<div class='contact-card'>.*?</form>\s*</div>"))
contact_form = contact_form.replace("<b:eval expr='data:title ?: &quot;Send us a message&quot;'/>", 'Send us a message')
contact_form = re.sub(r"expr:for='data:widget\.instanceId \+ &quot;_([^&]*)&quot;'", r"for='ContactForm1_\1'", contact_form)
contact_form = re.sub(r"expr:id='data:widget\.instanceId \+ &quot;_([^&]*)&quot;'", r"id='ContactForm1_\1'", contact_form)
contact_form = re.sub(r"expr:value='[^']*'", "value='Send'", contact_form)
page_main = f'''<div class="posts-section section" id="main-posts"><div class="widget Blog" id="Blog1">
<article class="entry" id="post-2"><header class="entry-header"><h1 class="entry-title">Contact</h1></header>
<div class="post-body entry-content"><p>We read every message. The quickest ways to reach us:</p>
<ul><li>Leave a comment on the article or on the video it belongs to on <a href="https://www.youtube.com/@PeeltheStack">YouTube</a>.</li>
<li>Use the <b>contact form</b> below.</li></ul>
<p>Corrections are welcome: if a number in an article is wrong or out of date, tell us which article and the source, and we'll fix it.</p></div>
</article></div></div>
<div class="contact-section section" id="contact"><div class="widget ContactForm" id="ContactForm1">{contact_form}</div></div>'''

about_main = '''<div class="posts-section section" id="main-posts"><div class="widget Blog" id="Blog1">
<article class="entry" id="post-3"><header class="entry-header"><h1 class="entry-title">About Peel the Stack</h1></header>
<div class="post-body entry-content"><p>Peel the Stack explains tech, AI and money one layer at a time: how the companies, gadgets and money systems you use every day really work, and how they make their money.</p>
<h2>What we publish</h2><p>Every article goes with a video on our YouTube channel. We research each one from primary sources (annual reports, regulators, court filings) and list those sources at the end.</p>
<h2>Our series</h2><ul><li><b>How It Actually Makes Money</b>: the business model behind the brands you know.</li><li><b>AI Unmasked</b>: what AI really does, without the hype.</li><li><b>Dark Files</b>: real cases of scams, hacks and failures, and what they teach.</li></ul>
<blockquote><p>Corrections are welcome. If a number is wrong or out of date, tell us and we will fix it.</p></blockquote></div>
</article></div></div>'''

views = {'home': ('is-home is-list', home_main, 'Home', 'Peel the Stack: Tech and Money, Explained'),
         'post': ('is-post', post_main, '', art['title'] + ' | Peel the Stack'),
         'page': ('is-page page-contact', page_main, 'Contact', 'Contact | Peel the Stack'),
         'about': ('is-page', about_main, 'About', 'About | Peel the Stack')}

templates = ''.join(f'<template id="view-{k}" data-body-class="{v[0]}" data-title="{esc(v[3])}">{header_html}'
                    f'<!--NAV-->{v[2]}<!--/NAV--><div class="wrap layout"><main class="main" id="main" tabindex="-1">{v[1]}</main>{sidebar}</div>{footer_html}</template>'
                    for k, v in views.items())
# Replace the PageList section inside each template with a per-view nav.
templates = re.sub(r"<b:section class='nav-section'.*?</b:section>(.*?)<!--NAV-->(.*?)<!--/NAV-->",
                   lambda m: nav(m.group(2)) + m.group(1), templates, flags=re.S)
assert '<b:' not in templates, re.findall(r'<b:[^>]*>', templates)[:5]
assert 'expr:' not in templates, re.findall(r"expr:[a-z-]+='[^']*'", templates)[:5]

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Peel the Stack theme preview</title>
<!-- Static mock-up of the Blogger theme in peelthestack-theme.xml. CSS and JS below are copied
     verbatim from that file's b:skin and script block; regenerate with make_preview.py after changing the theme.
     Views: preview.html?view=home | post | page | about -->
<link href="https://fonts.googleapis.com" rel="preconnect">
<link crossorigin="anonymous" href="https://fonts.gstatic.com" rel="preconnect">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet">
<style>{css}
/* Preview-only view switcher */
.preview-switch{{position:fixed;right:12px;bottom:12px;z-index:300;display:flex;gap:4px;padding:4px;border-radius:999px;background:rgba(21,26,38,.92);box-shadow:0 6px 20px rgba(0,0,0,.3);font:600 12px/1 Inter,system-ui,sans-serif}}
.preview-switch a{{padding:8px 10px;border-radius:999px;color:#fff;text-decoration:none}}
.preview-switch a[aria-current]{{background:#FFD43B;color:#151A26}}
.clean .preview-switch{{display:none}}
</style>
</head>
<body>
{templates}
<nav class="preview-switch" aria-label="Preview views"><a href="preview.html?view=home">Home</a><a href="preview.html?view=post">Article</a><a href="preview.html?view=page">Contact page</a><a href="preview.html?view=about">About page</a></nav>
<script>
/* Preview only: render the chosen view (?view=home|post|page|about, &clean hides the switcher). */
(function () {{
  var q = new URLSearchParams(location.search);
  var view = q.get('view') || (location.hash || '#home').slice(1);
  var tpl = document.getElementById('view-' + view) || document.getElementById('view-home');
  document.body.className = tpl.getAttribute('data-body-class') + (q.has('clean') ? ' clean' : '');
  document.title = tpl.getAttribute('data-title');
  document.body.insertBefore(tpl.content.cloneNode(true), document.body.firstChild);
  Array.prototype.forEach.call(document.querySelectorAll('.preview-switch a'), function (a) {{
    if (a.getAttribute('href').indexOf('view=' + view) > -1) a.setAttribute('aria-current', 'page');
  }});
}})();
</script>
<script>
{js}
</script>
</body>
</html>
'''
OUT.write_text(page, encoding='utf-8')
print('wrote', OUT, len(page))
