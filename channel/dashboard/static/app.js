'use strict';
const TOKEN = document.querySelector('meta[name="dashboard-token"]').content;
let STATE = null, polling = null;

// DOM helper: text only goes in through textContent, so file contents can never inject markup.
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v === null || v === undefined || v === false) continue; if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn); else e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const n = (x) => (x === null || x === undefined ? 'n/a' : Number(x).toLocaleString('en-US'));
const mmss = (s) => (s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '');

// Minimal markdown for pending-checks.md: headings, bullets, **bold**, `code`; everything escaped by construction.
function inline(text) {
  const out = []; const re = /(\*\*[^*]+\*\*|`[^`]+`)/g; let last = 0, m;
  while ((m = re.exec(text))) { out.push(text.slice(last, m.index)); const t = m[0]; out.push(t.startsWith('**') ? h('b', {}, t.slice(2, -2)) : h('code', {}, t.slice(1, -1))); last = m.index + t.length; }
  out.push(text.slice(last)); return out;
}
function markdown(src) {
  const root = h('div', { class: 'md' }); let ul = null;
  for (const line of src.split('\n')) {
    if (line.startsWith('- ')) { if (!ul) { ul = h('ul'); root.append(ul); } ul.append(h('li', {}, inline(line.slice(2)))); continue; }
    ul = null;
    if (line.startsWith('#')) root.append(h('h3', {}, line.replace(/^#+\s*/, ''))); else if (line.trim()) root.append(h('p', {}, inline(line)));
  }
  return root;
}

function bar(pct) { const i = h('i'); i.style.width = pct + '%'; return h('div', { class: 'bar' }, i); }  // CSSOM, not an inline style attribute: the page's CSP forbids those

function renderOverview(o) {
  const s = document.getElementById('overview'); s.replaceChildren();
  if (!o.stats_available) { s.append(h('p', { class: 'bad' }, 'youtube-stats.json is missing or empty: run youtube.py stats.')); return; }
  s.append(h('div', { class: 'tiles' },
    h('div', { class: 'tile' }, h('b', {}, n(o.total_views)), h('span', {}, `views across ${o.videos_with_stats} videos (stats window)`)),
    h('div', { class: 'tile' }, h('b', {}, n(o.shorts_views)), h('span', {}, `Shorts views (goal 10 M in 90 days); long-form views ${n(o.long_views)}; Reels reposts ${n(o.reposts_count || 0)}`)),
    h('div', { class: 'tile' }, h('b', {}, n(o.subs_gained)), h('span', {}, 'subscribers gained in the window (total not recorded: run analytics)')),
    h('div', { class: 'tile' }, h('b', {}, o.watch_hours === null ? 'run analytics' : n(o.watch_hours)),
      h('span', {}, `long-form watch hours vs ${n(o.watch_hours_goal)} needed`), bar(o.watch_hours ? Math.min(100, o.watch_hours / o.watch_hours_goal * 100) : 0))));
  s.append(h('p', { class: 'mut' }, o.analytics_hint, ' ', o.window_note, o.stats_age_hours !== null ? ` Stats file is ${o.stats_age_hours} h old.` : ''));
  const list = (rows) => h('table', {}, h('tr', {}, h('th', {}, 'Video'), h('th', {}, 'Views'), h('th', {}, 'Viewed'), h('th', {}, 'US/UK-type share')),
    rows.map((r) => h('tr', {}, h('td', {}, h('a', { href: 'https://youtu.be/' + r.id, target: '_blank', rel: 'noopener' }, r.title)), h('td', {}, n(r.views)),
      h('td', {}, r.avg_viewed === null ? 'n/a' : Math.round(r.avg_viewed) + '%'), h('td', {}, r.high_pay_share === null ? 'n/a' : Math.round(r.high_pay_share * 100) + '%'))));
  s.append(h('h2', {}, 'Best by views'), list(o.best), h('h2', {}, 'Worst by views'), list(o.worst));
}

function card(c) {
  const vertical = c.format === 'Short';
  const links = h('div', { class: 'links' });
  if (c.sheet) links.append(h('a', { href: c.sheet, target: '_blank' }, 'contact sheet'));
  if (c.record && c.record.link) links.append(h('a', { href: c.record.link, target: '_blank', rel: 'noopener' }, 'on YouTube'));
  const el = h('div', { class: 'card ' + (vertical ? 'vertical' : 'wide') },
    c.thumb ? h('img', { class: 'th', src: c.thumb, alt: '', loading: 'lazy' }) : null,
    h('h3', {}, c.title),
    h('div', { class: 'tags' }, h('span', {}, c.format), h('span', {}, c.channel === 'hi' ? 'Hindi' : c.channel === 'en' ? 'English' : ''), c.series ? h('span', {}, c.series) : null, c.length_s ? h('span', {}, mmss(c.length_s)) : null,
      c.qa ? h('span', { class: c.qa === 'ok' ? 'ok' : 'bad' }, 'QA ' + c.qa) : null,
      (c.reposts || []).map((p) => h('span', { class: 'ok' }, p === 'facebook' ? 'FB' : p === 'instagram' ? 'IG' : p))),
    c.notes.map((t) => h('div', { class: 'note' }, t)),
    c.record && c.record.publish_at ? h('div', { class: 'mut' }, (c.column === 'Scheduled' ? 'goes public ' : 'public since ') + c.record.publish_at.replace('T', ' ') + ' UTC') : null,
    links,
    c.video ? h('details', {}, h('summary', {}, 'play'), h('video', { controls: true, preload: 'none', src: c.video })) : null,
    c.description ? h('details', {}, h('summary', {}, 'description'), h('pre', {}, c.description)) : null);
  if (c.column === 'Ready') el.append(uploadBox(c));
  if (c.column === 'Held' && c.held_file) el.append(releaseBox(c));
  return el;
}

function releaseBox(c) {
  const btn = h('button', { on: { click: () => confirmRelease(c) } }, 'Release from Held');
  return h('div', { class: 'up' }, btn);
}

async function confirmRelease(c) {
  if (!confirm(`Release "${c.title}" from Held? (Removes held.txt)`)) return;
  const res = await fetch('/api/release', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard-Token': TOKEN }, body: JSON.stringify({ video: c.name }) });
  const out = await res.json();
  if (!res.ok) { alert('Could not release: ' + (out.error || res.status)); return; }
  load();
}

function uploadBox(c) {
  const sel = h('select', {}, c.slots.map((s) => h('option', { value: s.value }, `${s.utc}  =  ${s.ist}`)));
  const btn = h('button', { class: 'danger', on: { click: () => confirmUpload(c, sel) } }, 'Upload to YouTube...');
  const running = STATE && STATE.upload.status === 'running';
  if (running) btn.disabled = true;
  return h('div', { class: 'up' }, h('span', { class: 'mut' }, 'Publish time (UTC and India time):'), sel, btn);
}

function renderVideos(b) {
  const s = document.getElementById('videos'); s.replaceChildren();
  s.append(h('div', { class: 'board' }, b.columns.map((col) => {
    const cards = b.cards.filter((c) => c.column === col);
    return h('div', { class: 'col' }, h('h2', {}, `${col} (${cards.length})`), h('div', { class: 'cards' }, cards.map(card)));
  })));
}

function renderTodos(t) {
  const s = document.getElementById('todos'); s.replaceChildren();
  s.append(h('h2', {}, 'Waiting on you (derived)'), t.derived.length ? h('ul', {}, t.derived.map((d) => h('li', {}, inline(d)))) : h('p', { class: 'mut' }, 'Nothing found.'));
  s.append(h('h2', {}, 'pending-checks.md (the coordinator\'s notes)'), t.found ? h('div', { class: 'box' }, markdown(t.markdown)) : h('p', { class: 'bad' }, 'pending-checks.md not found.'));
}

function renderIncome(i) {
  const s = document.getElementById('income'); s.replaceChildren();
  const table = (head, rows) => h('table', {}, h('tr', {}, head.map((x) => h('th', {}, x))), rows.map((r) => h('tr', {}, r.map((x) => h('td', {}, x)))));
  s.append(h('h2', {}, 'Gumroad products (channel/store)'), table(['Product', 'Price', 'Status'], i.gumroad.map((g) => [g.title, g.price, g.status])));
  s.append(h('h2', {}, 'Fiverr gigs (channel/fiverr/gigs.md)'), table(['Gig', 'Title', 'Status'], i.fiverr.map((g) => [g.gig, g.title, g.status])));
  s.append(h('h2', {}, 'KDP books'), h('p', { class: 'mut' }, 'Status text from channel/series.json; listing files can be older than the real status.'),
    h('ul', {}, i.kdp_notes.map((x) => h('li', {}, x))), table(['Book folder', 'Title', 'Listing file says'], i.kdp_books.map((b) => [b.dir, b.title, b.listing_says])));
}

function confirmUpload(c, sel) {
  const slot = sel.value, label = sel.selectedOptions[0].textContent;
  document.getElementById('c-title').textContent = 'Upload "' + c.title + '"?';
  document.getElementById('c-body').textContent = `This sends the full video to YouTube${c.channel === 'hi' ? ' (Hindi channel)' : ''} and schedules it to go public at ${label}. ` + (STATE.dry_run_only ? 'DRY RUN mode: nothing will be sent.' : 'It cannot be undone from here.');
  const dlg = document.getElementById('confirm');
  dlg.returnValue = ''; dlg.showModal();
  dlg.addEventListener('close', () => { if (dlg.returnValue === 'ok') startUpload(c, slot); }, { once: true });
}

async function startUpload(c, slot) {
  const res = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard-Token': TOKEN }, body: JSON.stringify({ video: c.name, slot }) });
  const out = await res.json();
  if (!res.ok) { alert('Not started: ' + (out.error || res.status)); return; }
  document.getElementById('l-title').textContent = 'Uploading ' + c.title;
  document.getElementById('logbox').showModal(); pollJob();
}

async function pollJob() {
  clearTimeout(polling);
  const j = await (await fetch('/api/job')).json();
  document.getElementById('l-log').textContent = j.lines.join('\n');
  const r = document.getElementById('l-result'); r.replaceChildren();
  if (j.status === 'running') { polling = setTimeout(pollJob, 1500); return; }
  const dry = j.dry_run ? ' (dry run: nothing was sent)' : '';
  if (j.status === 'done') r.append(h('p', { class: 'ok' }, j.video_id ? 'Uploaded. YouTube video id: ' + j.video_id : 'Finished' + dry));
  if (j.status === 'failed') r.append(h('p', { class: 'bad' }, 'Failed (exit code ' + j.exit_code + ').'));
  if (j.finish_hint) r.append(h('p', {}, 'Some steps did not finish. Resume with: ', h('code', {}, j.finish_hint)));
  load();
}

async function load() {
  STATE = await (await fetch('/api/state')).json();
  document.getElementById('stamp').textContent = 'data read ' + STATE.board.now.replace('T', ' ') + ' UTC';
  renderOverview(STATE.overview); renderVideos(STATE.board); renderTodos(STATE.todos); renderIncome(STATE.income);
  if (STATE.upload.status === 'running' && !polling) pollJob();
}

document.getElementById('tabs').addEventListener('click', (e) => {
  const t = e.target.dataset.tab; if (!t) return;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('main section').forEach((s) => { s.hidden = s.id !== t; });
});
document.getElementById('l-close').addEventListener('click', () => document.getElementById('logbox').close());
load();
