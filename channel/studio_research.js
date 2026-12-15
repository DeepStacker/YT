// YouTube Studio Research reader (Insights → Research, studio.youtube.com/channel/<id>/analytics/hub_research).
//
// Why: Studio's Research page is YouTube's own demand data, logged in as our channel: "Outliers in my niche" (videos
// doing many times their channel's usual views, picked for our audience), "Recent uploads in my niche", and a topic
// search with Shorts/Videos, upload date, outlier score, views, channel size and language filters. YouTube offers no
// API for it, so Claude opens the page in Chrome (Claude in Chrome), sets the chips or searches a topic, scrolls once
// to load more cards, then runs this file with the javascript tool and saves the returned markdown to
// channel/radar/<date>-studio.md (docs/content-plan.md §8). Read-only: it never clicks or changes anything.
//
// Running the file defines window.__studioResearch({ from, top, maxDays }) and calls it once; call it again after
// changing the chips or the search, or with from: 6, 12... for the next page; several calls fit in one browser_batch
// (the page is a single-page app, so the function survives until a reload). It returns { view, count, markdown }:
// cards newer than maxDays (default 120), sorted by YouTube's "Nx" outlier badge, then views; the markdown holds rows
// from..from+top (default 6: the Chrome tool cuts results at about 1,000 characters). Links are youtu.be/<id>, because the Chrome tool withholds results
// that carry query strings such as watch?v=.
window.__studioResearch = ({ from = 0, top = 6, maxDays = 120 } = {}) => {
  const num = (s) => {
    const m = /([\d.,]+)\s*([KMB]?)/i.exec(s || ''); if (!m) return null;
    return Math.round(parseFloat(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2].toUpperCase()] || 1));
  };
  const days = (s) => {
    const m = /(\d+)\s*(second|minute|hour|day|week|month|year)/.exec(s || ''); if (!m) return null;
    return +m[1] * { second: 0, minute: 0, hour: 0, day: 1, week: 7, month: 30, year: 365 }[m[2]];
  };
  const fmt = (n) => (n == null ? '?' : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n));
  const rows = [...document.querySelectorAll('ytd-rich-item-renderer')].map((card) => {
    const lines = card.innerText.split('\n').map((l) => l.trim()).filter((l) => l && l !== '•' && l !== 'More like this' && !/^\d+(:\d\d)+$/.test(l));   // long videos start with their duration
    const badge = lines.find((l) => /^>?\d+x$/.test(l));
    const href = card.querySelector('a[href*="watch?v="], a[href*="/shorts/"]')?.href || '';
    const id = (/[?&]v=([\w-]{11})/.exec(href) || /\/shorts\/([\w-]{11})/.exec(href) || [])[1];
    const age = lines.find((l) => / ago$/.test(l)) || '';
    return {
      title: lines[0], channel: lines[1], subs: num(lines.find((l) => / subscribers?$/.test(l))),
      outlier: badge ? (badge.startsWith('>') ? 101 : parseInt(badge, 10)) : 0, badge: badge || '-',
      views: num(lines.find((l) => / views?$/.test(l))), age, days: days(age), url: id ? `https://youtu.be/${id}` : '',
    };
  }).filter((r) => r.title && r.url && (r.days == null || r.days <= maxDays));
  rows.sort((a, b) => b.outlier - a.outlier || (b.views || 0) - (a.views || 0));
  const query = document.querySelector('ytcr-content-research-header-view-model textarea')?.value.trim();
  const chips = [...document.querySelectorAll('ytcp-chip[aria-selected="true"], ytcp-chip.selected')].map((c) => c.innerText.trim()).filter(Boolean);
  const view = (query ? `search "${query}"` : 'niche') + (chips.length ? ` · ${chips.join(' · ')}` : '');
  const markdown = [from ? `(rows ${from + 1}-${from + top})` : `### ${view} (${rows.length} cards from the last ${maxDays} days)\n`,
    ...rows.slice(from, from + top).map((r) => `- ${r.badge} · [${r.title.replace(/[[\]]/g, '').slice(0, 70)}](${r.url}) · ${fmt(r.views)} views · ${r.channel} (${fmt(r.subs)}) · ${r.age.replace(' ago', '')}`)].join('\n');
  return { view, count: rows.length, markdown };
};
window.__studioResearch();
