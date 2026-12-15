"""India affiliate links through Cuelinks (Tata Cliq, Vijay Sales, Udacity; Amazon India, Myntra, Udemy, Ajio once approved).

  scripts/py scripts/cuelinks.py link <url> [--subid <video>]    the tracked link for a store URL (says when the store isn't affiliated)
  scripts/py scripts/cuelinks.py status                          which of our stores are affiliated right now
  scripts/py scripts/cuelinks.py earnings                        this month's clicks, sales and commission

Why (2026-11-22): the owner asked for Indian links (Amazon.in, Flipkart, wherever pays) and to use Cuelinks' first-month
bonus (up to ₹2,000 on top of revenue earned by 22 Dec 2026). Flipkart, Croma and Reliance Digital were paused at sign-up.
Put a link in a video with script.json "upload.products": [{ "name": "... (India)", "url": "<the link this prints>" }].
The API key (v3, scopes read:campaigns/reports/transactions/offers + write:links) lives in ~/.faceless-shorts/cuelinks.key.
"""
import argparse, datetime, json, os, sys
from pathlib import Path

HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
API = 'https://developers.cuelinks.com/pub_api/v3'
STORES = ['https://www.tatacliq.com/', 'https://www.vijaysales.com/', 'https://www.amazon.in/', 'https://www.myntra.com/',
          'https://www.ajio.com/', 'https://www.udemy.com/', 'https://www.udacity.com/', 'https://www.flipkart.com/']


def call(method, path, **kw):
    import requests
    key = HOME / 'cuelinks.key'
    if not key.exists(): sys.exit(f'missing {key}: Cuelinks → Resource Center → API Key')
    r = requests.request(method, API + path, headers={'Authorization': f'Token {key.read_text().strip()}', 'Content-Type': 'application/json'}, timeout=30, **kw)
    if r.status_code >= 400: sys.exit(f'{method} {path}: {r.status_code} {r.text[:200]}')
    return r.json().get('data', {})


def convert(url, subid=None):
    return call('POST', '/links/convert', json={'url': url, 'shorten': True, **({'subid': subid} if subid else {})})


def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    l = sub.add_parser('link'); l.add_argument('url'); l.add_argument('--subid')
    sub.add_parser('status'); sub.add_parser('earnings')
    a = ap.parse_args()
    if a.cmd == 'link':
        d = convert(a.url, a.subid); c = d.get('campaign') or {}
        print(d.get('short_url') or d.get('tracking_url'))
        if not d.get('affiliated'): print(f"warning: {c.get('name', 'this store')} is not affiliated for us yet: the link earns nothing", file=sys.stderr)
    elif a.cmd == 'status':
        for u in STORES:
            d = convert(u); c = d.get('campaign') or {}
            print(f"{'yes' if d.get('affiliated') else 'no ':3}  {c.get('name', u)}")
    else:
        today = datetime.date.today()
        print(json.dumps(call('GET', '/reports/performance', params={'start_date': today.replace(day=1).isoformat(), 'end_date': today.isoformat()}), indent=1)[:2000])


if __name__ == '__main__':
    main()
