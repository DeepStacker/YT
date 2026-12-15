// Timing: everything on screen is placed on the narration's clock.
//   data/lines.json  { duration, lines: [{ i, text, start, end }] }   (voice.py, or estimate.py for captions-only)
//   data/words.json  [{ w, line, s, e }]                                (words.py, or estimate.py)
// L(i) = line i start · Le(i) = line i end · Wd(word, line) = start of the first word in that line matching
// the prefix (case/punctuation ignored; throws if it isn't there, so a rewritten script can't silently drift).
export const T = { dur: 0, lines: [], words: [], keys: [], labels: {}, links: [], linkHold: [], endAt: null };
const norm = (w) => String(w).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}']+/gu, '');   // any script: letters, marks, digits

export async function loadTiming() {
  const get = async (f) => { const r = await fetch(f, { cache: 'no-store' }); if (!r.ok) throw new Error(`missing ${f}: run voice.py + words.py (or estimate.py)`); return r.json(); };
  const lines = await get('data/lines.json'), words = await get('data/words.json'), script = await get('script.json');
  T.lines = lines.lines; T.words = words; T.dur = lines.duration; T.keys = script.lines.map((l) => l.keys || {}); T.labels = script.labels || {}; T.links = script.lines.map((l) => l.link ?? null); T.linkHold = script.lines.map((l) => l.link_hold ?? 2.5);   // seconds the link badge stays after its line (brand.js linkBadge)
  const ec = script.lines.findIndex((l) => l.end_card); T.endAt = ec >= 0 && T.lines[ec] ? T.lines[ec].start : null;   // brand.js endCard
  return T;
}
export const L = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); return l.start; };
export const Le = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); return l.end; };
// A translated script keeps the same shots: its line's "keys" maps the shot's word to the spoken one,
// e.g. { "text": "…मेलाटोनिन बनाने लगता है", "keys": { "melatonin": "मेलाटोनिन" } } and Wd('melatonin', 1) still works.
export function Wd(word, line, which = 's') {
  const n = norm((line != null && T.keys?.[line]?.[word]) || word);
  const hit = T.words.find((w) => (line == null || w.line === line) && norm(w.w).startsWith(n));
  if (!hit) throw new Error(`word "${word}" not found${line != null ? ` in line ${line}` : ''}`);
  return hit[which];
}
// on-screen text in the script's language: script.json "labels": { "BLUE LIGHT": "नीली रोशनी" }; tr('BLUE LIGHT')
export const tr = (s) => T.labels[s] ?? s;
export const lineWords = (i) => T.words.filter((w) => w.line === i);
