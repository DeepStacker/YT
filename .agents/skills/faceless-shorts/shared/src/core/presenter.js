// The presenter's performance (2026-11-21, owner: "the host gesture, lip-sync, body, hand and finger movement look
// dummy; it should look real"). Everything is a pure function of film time t and the word timings (data/words.json),
// so frames still render in any order:
//   lip-sync   the mouth opens once per syllable of the word being spoken, shaped by that syllable's vowel
//              (o/u round, a open, e/i wide) and closed on m/b/p; it rests between words
//   head       a nod on each stressed (long) word, a slow tilt and drift while talking, still when silent
//   body       breathing and a slight sway
//   hands      speech is split into phrases at pauses; each phrase gets one gesture (open palms, a point, counting,
//              a chop on the beat, hand on chest...) that eases in, beats on word starts, and eases back to rest
// The shot's mood still wins where it has a clear pose (shock: hand to mouth; point: index up).
// perform() drives the cartoon host (core/host.js). The realistic presenter (core/presenter3d.js, the default since
// 2026-11-24) reads the same speech through the plan below (phrases, gestures chosen from the words, visemes, blinks, beats).
import { clamp, eio } from './lib.js';
import { T } from './timing.js';
import { ARM, armPose } from './host.js';

const POSE = {   // right-hand side, local coords of K.man (the left arm mirrors)
  rest: ARM.down,
  open: { e: [205, -10], h: [150, -110] },      // forearm forward, palm up/out
  chest: { e: [190, 10], h: [40, -70] },         // hand on the chest ("I", "you")
  point: { e: [240, -60], h: [250, -230] },      // index out toward the screen side
  raise: { e: [230, -70], h: [205, -260] },      // hand up, counting
  chop: { e: [215, -30], h: [175, -120] },       // flat hand that beats down
};
const GESTURES = [   // [right pose, right hand, left pose, left hand]
  ['open', 'open', 'open', 'open'], ['point', 'point', 'rest', 'relaxed'], ['chop', 'flat', 'rest', 'relaxed'],
  ['raise', 'count', 'rest', 'relaxed'], ['chest', 'flat', 'rest', 'relaxed'], ['open', 'open', 'rest', 'relaxed'],
  ['rest', 'relaxed', 'open', 'open'], ['chop', 'flat', 'chop', 'flat'],
];
const GAP = 0.32;   // a pause longer than this starts a new phrase

let phrases = null;   // [{ s, e, words: [...] }], built once from T.words
function build() { phrases = phrasesOf(T.words); }
/** speech split into phrases at pauses longer than GAP: [{ s, e, words }] */
export function phrasesOf(words) {
  const out = [];
  for (const w of words) {
    const p = out[out.length - 1];
    if (p && w.s - p.e < GAP) { p.e = w.e; p.words.push(w); } else out.push({ s: w.s, e: w.e, words: [w] });
  }
  return out;
}
const vowelGroups = (w) => String(w).toLowerCase().replace(/[^a-z]/g, '').match(/[aeiouy]+/g) || ['a'];

/** mouth at t: { open 0..1, vowel 'round' | 'open' | 'wide' } */
function mouthAt(t) {
  const w = T.words.find((x) => t >= x.s - 0.03 && t < x.e + 0.04); if (!w) return { open: 0, vowel: 'wide' };
  const raw = String(w.w).toLowerCase().replace(/[^a-z]/g, ''), syl = vowelGroups(w.w), n = syl.length;
  const u = clamp((t - w.s) / Math.max(0.06, w.e - w.s)), k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k;
  if (u < 0.12 && /^[mbp]/.test(raw)) return { open: 0.05, vowel: 'wide' };   // lips together for m, b, p
  const v = syl[k][0], vowel = v === 'o' || v === 'u' ? 'round' : v === 'a' ? 'open' : 'wide';
  return { open: clamp(Math.pow(Math.sin(Math.PI * clamp(f * 1.05)), 0.7) * (vowel === 'wide' ? 0.6 : 0.95)), vowel };
}

/** the full performance at t: props to spread into K.man, plus { dx, dy, tilt, breathe } for the caller's transform */
export function perform(t, mood) {
  if (!phrases) build();
  const pi = phrases.findIndex((p) => t >= p.s - 0.35 && t < p.e + 0.45), p = phrases[pi];
  const inP = p ? clamp(Math.min((t - (p.s - 0.35)) / 0.35, (p.e + 0.45 - t) / 0.45)) : 0, k = eio(inP);   // ease in and out of the gesture
  const talk = p && t >= p.s && t <= p.e ? 1 : 0;
  const cur = p?.words.find((w) => t >= w.s && t < w.e);
  // a beat: the hand dips on each word start, more on long (stressed) words
  const beat = cur ? Math.exp(-(t - cur.s) * 9) * clamp((cur.e - cur.s) / 0.35) : 0;
  const [rp, rh, lp, lh] = p ? GESTURES[(pi * 5 + 3) % GESTURES.length] : ['rest', 'relaxed', 'rest', 'relaxed'];
  const R = armPose(POSE.rest, POSE[rp], k), Lp = armPose(POSE.rest, POSE[lp], k);
  R.h = [R.h[0] + Math.sin(t * 2.1) * 6 * k, R.h[1] + beat * 26 * k]; Lp.h = [Lp.h[0] + Math.sin(t * 1.7 + 1) * 5 * k, Lp.h[1] + beat * 18 * k];
  const m = mouthAt(t);
  const o = { arm: R, armL: Lp, handR: k > 0.4 ? rh : 'relaxed', handL: k > 0.4 ? lh : 'relaxed', mouth: 'talk', open: m.open, vowel: m.vowel,
    look: Math.sin(t * 0.6) * 0.25 * talk, brow: 0.25 + beat * 0.5, headTilt: Math.sin(t * 1.1) * 0.035 + Math.sin(t * 2.6) * 0.015 * talk, headDY: beat * 9 };
  if (mood === 'shock') Object.assign(o, { arm: ARM.mouth, handR: 'open', eyes: 'wide', brow: 1, ...(m.open < 0.1 ? { mouth: 'o' } : {}) });
  if (mood === 'point') Object.assign(o, { arm: ARM.point, handR: 'point', finger: Math.sin(t * 3) * 0.08 - 0.15 });
  if (mood === 'think' && !talk) Object.assign(o, { smirk: true, look: -0.6, mouth: 'smirk' });
  if (mood === 'worry') Object.assign(o, { frown: true });
  return { o, dx: Math.sin(t * 0.7) * 5, dy: Math.sin(t * 1.6) * 3, breathe: 1 + Math.sin(t * 1.6) * 0.008 };
}


// ═════════════════════════ the realistic presenter's plan (core/presenter3d.js) ═════════════════════════
// Everything below is a pure function of film time and the word timings: frames render in any order, in any browser.
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const bare = (w) => String(w).toLowerCase().replace(/[^a-z0-9']/g, '');
const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, once: 1, twice: 2, both: 2 };
const ME = new Set(['i', "i'm", "i've", "i'd", 'me', 'my', 'we', "we're", 'our', 'us', 'mine']);
const THERE = new Set(['this', 'here', 'look', 'see', 'these', 'watch', 'notice', 'chart', 'screen']);
const HARD = new Set(['never', 'every', 'all', 'only', 'must', 'huge', 'billion', 'billions', 'million', 'millions', 'trillion', 'nothing', 'everything', 'always', 'biggest', 'most', 'zero', 'double', 'twice']);
const SOFT = new Set(['but', 'however', 'actually', 'instead', 'so', 'because']);
const ASK = new Set(['why', 'how', 'what', 'who', 'maybe', 'guess', 'or']);
const SIZE = new Set(['hundred', 'thousand', 'million', 'millions', 'billion', 'billions', 'trillion', 'percent', 'point', 'and']);   // "four thousand" is no count on fingers
/** the accent gesture for a phrase, chosen from what it says (and varied, never the same accent twice in a row):
 *  count (n fingers: a number word) · chest (I, we, my) · point (this, here, look) · chop (never, every, billion...) ·
 *  shrug (a question) · open (but, actually, so) · talk (the motion capture alone). The line's text decides questions. */
export function gestureOf(p, i, prev = null, lines = T.lines) {
  const ws = p.words.map((w) => bare(w.w)), last = p.words[p.words.length - 1], line = lines?.[last?.line]?.text || '';
  const lastOfLine = !line || bare(line.trim().split(/\s+/).pop()) === bare(last.w);
  const asks = /\?$/.test(String(last?.w)) || (lastOfLine && /\?\s*$/.test(line)) || ASK.has(ws[0]);
  const num = ws.map((w, j) => (SIZE.has(ws[j + 1]) ? 0 : NUMS[w] ?? (/^[1-5]$/.test(w) ? +w : 0))).find((n) => n > 0);
  const order = [];
  if (num) order.push({ kind: 'count', n: num });
  if (ws.some((w) => THERE.has(w))) order.push({ kind: 'point' });
  if (asks) order.push({ kind: 'shrug' });
  if (ws.some((w) => HARD.has(w))) order.push({ kind: 'chop' });
  if (ws.some((w) => ME.has(w))) order.push({ kind: 'chest' });
  if (SOFT.has(ws[0])) order.push({ kind: 'open' });
  const pick = order.find((g) => g.kind === 'count' || g.kind !== prev?.kind);
  if (pick) return pick;
  // no cue in the words: mostly the captured talking motion, now and then open palms (seeded by the phrase)
  const r = hash(i * 7.31 + p.s);
  return r < 0.62 || prev?.kind === 'open' ? { kind: 'talk' } : { kind: 'open' };
}
let PLAN = null;   // phrases with their gestures, built once from T.words
/** the speech plan: phrases [{ s, e, words, g: gesture }] */
export function speechPlan(words = T.words, lines = T.lines) {
  if (PLAN && PLAN.words === words) return PLAN.list;
  const list = phrasesOf(words); let prev = null;
  list.forEach((p, i) => { p.g = gestureOf(p, i, prev, lines); prev = p.g; });
  PLAN = { words, list }; return list;
}
/** the phrase at t (with its lead-in and tail), its index and how far into it (0..1 envelope: eases in 0.3 s before the
 *  first word, holds, eases out over 0.5 s after the last word; an accent gesture lasts at most 2.8 s of a long phrase) */
export function phraseAt(t, list = speechPlan()) {
  let i = -1; for (let k = 0; k < list.length; k++) { if (list[k].s - 0.3 <= t) i = k; else break; }
  const p = list[i]; if (!p) return { i: -1, p: null, k: 0 };
  const end = Math.min(p.e, p.s + 2.8), k = clamp(Math.min((t - (p.s - 0.3)) / 0.3, (end + 0.5 - t) / 0.5));
  return { i, p, k: eio(k) };
}
/** 1 while speaking, easing to 0 over a pause (so short gaps between phrases keep the talking motion) */
export function talkAt(t, list = speechPlan()) {
  let best = 0;
  for (const p of list) { if (p.s - 0.6 > t) break; best = Math.max(best, clamp(Math.min((t - (p.s - 0.4)) / 0.4, (p.e + 0.8 - t) / 0.8))); }
  return eio(best);
}
/** a beat on each word start, larger on long (stressed) words: 0..1 */
export function beatAt(t, words = T.words) {
  const w = words.find((x) => t >= x.s && t < x.e); return w ? Math.exp(-(t - w.s) * 9) * clamp((w.e - w.s) / 0.35) : 0;
}
/** the stressed words (long ones) get a nod: head pitch 0..1 that dips quickly and comes back */
export function nodAt(t, words = T.words) {
  let v = 0;
  for (const w of words) { if (w.s > t) break; const d = w.e - w.s; if (d < 0.38 || t - w.s > 0.6) continue; const u = (t - w.s) / 0.6; v = Math.max(v, Math.sin(Math.PI * u) * clamp((d - 0.38) / 0.25)); }
  return v;
}
/** eyelid closure 0..1: a blink every 2.2-5 s at seeded moments (people blink irregularly; a metronome blink looks
 *  robotic), now and then a double blink. Closes in 0.07 s, stays shut 0.05 s (so a 30 fps frame always catches it shut),
 *  opens in 0.13 s. */
export function blinkOf(t, seed = 0) {
  const B = 3.4, k = Math.floor(t / B); let v = 0;
  for (const j of [k - 1, k]) {
    const at = j * B + 0.3 + hash(j * 3.7 + seed) * (B - 0.6), dbl = hash(j * 9.1 + seed) < 0.18;
    for (const s of dbl ? [at, at + 0.36] : [at]) { const u = t - s; if (u >= 0 && u < 0.25) v = Math.max(v, u < 0.07 ? u / 0.07 : u < 0.12 ? 1 : 1 - (u - 0.12) / 0.13); }
  }
  return clamp(v);
}
/** small eye movements (saccades): a new fixation point every 0.6-1.6 s near the camera, mostly on it. [x, y] in -1..1 */
export function saccadeOf(t, seed = 0) {
  let s = 0, i = 0; while (s <= t && i < 1e5) { const d = 0.6 + hash(i * 5.3 + seed) * 1.0; if (s + d > t) break; s += d; i++; }
  const away = hash(i * 2.9 + seed) < 0.3;   // most fixations stay on the viewer
  return away ? [hash(i * 1.7 + seed) * 2 - 1, (hash(i * 4.1 + seed) * 2 - 1) * 0.6] : [(hash(i * 6.2 + seed) - 0.5) * 0.25, (hash(i * 8.8 + seed) - 0.5) * 0.15];
}

// Visemes (the mouth shapes of speech) from the spelling, spread across the word's spoken time: each letter group gets a
// slot (vowels twice a consonant's), shapes overlap their neighbours (coarticulation), and the jaw opens with the vowel.
// Names are the HeadBox viseme blendshapes on the Rocketbox heads (AA_VI_*), without the prefix.
const DIGRAPH = [['th', 'TH'], ['sh', 'CH'], ['ch', 'CH'], ['ph', 'FF'], ['wh', 'U'], ['ck', 'KK'], ['ng', 'nn'], ['qu', 'KK'],
  ['ee', 'I'], ['ea', 'I'], ['oo', 'U'], ['ou', 'O'], ['ow', 'O'], ['oa', 'O'], ['ai', 'E'], ['ay', 'E'], ['oi', 'O'], ['au', 'O'], ['aw', 'O']];
const LETTER = { a: 'aa', e: 'E', i: 'I', o: 'O', u: 'U', y: 'I', p: 'PP', b: 'PP', m: 'PP', f: 'FF', v: 'FF', t: 'DD', d: 'DD', l: 'DD',
  n: 'nn', k: 'KK', g: 'KK', c: 'KK', q: 'KK', x: 'KK', j: 'CH', s: 'SS', z: 'SS', r: 'RR', w: 'U', h: 'aa' };
export const VOWELS = new Set(['aa', 'E', 'I', 'O', 'U']);
const JAW = { aa: 0.55, O: 0.42, E: 0.32, I: 0.18, U: 0.2, RR: 0.15, CH: 0.12, DD: 0.14, SS: 0.06, KK: 0.18, nn: 0.1, TH: 0.12, FF: 0.04, PP: 0 };
/** the viseme sequence of a written word, e.g. "money" → PP O nn E I (silent final e dropped, digits spoken as "aa") */
export function visemeSeq(word) {
  let w = String(word).toLowerCase().replace(/[^a-z0-9]/g, ''); if (!w) return [];
  if (/\d/.test(w)) return ['aa', 'E', 'nn'];   // a number the voice spells out: a generic open-close
  if (w.length > 3 && w.endsWith('e') && !/[aeiouy]e$/.test(w)) w = w.slice(0, -1);
  const out = [];
  for (let i = 0; i < w.length;) {
    const d = DIGRAPH.find(([g]) => w.startsWith(g, i));
    const v = d ? d[1] : LETTER[w[i]]; i += d ? 2 : 1;
    if (v && out[out.length - 1] !== v) out.push(v);
  }
  return out;
}
/** viseme weights at t: { PP: 0.8, O: 0.3, ... , jaw: 0..1 }; empty between words (the mouth rests) */
export function visemesAt(t, words = T.words) {
  const out = {}; let jaw = 0;
  for (const w of words) {
    if (w.s - 0.08 > t) break; if (t > w.e + 0.08) continue;
    const seq = visemeSeq(w.w); if (!seq.length) continue;
    const wt = seq.map((v) => (VOWELS.has(v) ? 2 : 1)), tot = wt.reduce((a, b) => a + b, 0), dur = Math.max(0.08, w.e - w.s);
    let acc = 0;
    seq.forEach((v, j) => {
      const s = w.s + (acc / tot) * dur, e = w.s + ((acc + wt[j]) / tot) * dur, c = (s + e) / 2, hw = Math.max(0.045, (e - s) * 0.5 + 0.035); acc += wt[j];
      const u = Math.abs(t - c) / hw; if (u >= 1) return;
      const k = 0.5 + 0.5 * Math.cos(Math.PI * u), amp = VOWELS.has(v) ? 1 : 0.85;
      out[v] = Math.max(out[v] || 0, k * amp); jaw = Math.max(jaw, k * (JAW[v] ?? 0.1));
    });
  }
  out.jaw = jaw; return out;
}
