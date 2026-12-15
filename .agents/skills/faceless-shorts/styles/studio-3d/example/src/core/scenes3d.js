// Scripted 3D scenes (2026-11-21): a script.json line with "scene3d": { "type": ..., ... } starts a 3D shot that runs
// until the next line with a scene, like the 2D scripted engine. "on": "word" = when that word is spoken (the builder
// passes at(on), seconds into the shot). Each type returns { scene, cam, update(lt, t, d) → look, overlay(ctx, lt, d, t), cues }.
//   hero    one model: { model: gpu|chip|wafer|phone|watch|laptop|card|mug|glass|mark|coins|cash|gold, or a library product
//           (CATALOG below: cpu ssd router terminal cart truck console gamepad vr drone racking cobot robot forklift phone2
//           chair monitor server), set: studio|office|store|street|warehouse|cleanroom|night (sets.js; default studio),
//           time: day|dusk (street), move: orbit|push|rise|macro|top, light: warm|cool|gold|clean, kicker, big: { text, sub, on }, label: { text, on } }
//   chart3d a chart card, bars growing on cue: { kicker ("TITLE (SOURCE)"), model (the subject, soft behind it), set, items: [{ label, value, text, color, on }] }
//   campus and fab also take { view: 0-3 } (a different camera move; without it one is picked from the kicker text)
//   vault   gold bars landing in a pyramid beside banknote bundles: { kicker, big }
//   desk    a desk still life whose laptop shows { screen: { title, value } }: { kicker, big }
//   aisle   a data-centre aisle with blinking servers: { kicker, big }
//   fab     a clean-room bay: process tools, load ports, overhead carriers (amber: the yellow lithography bay; people: suited workers): { amber, people, kicker, big }
//   map     an abstract map: two pins and an arc that draws itself: { points: [{ label, x, z, color }], on, kicker, big }
//   who     a real photo in a museum frame (photos.py fills "file" from "commons"): { file, name, role, note, kicker }
//   title   the channel mark rising, with a title: { text, sub }
//   cta     a phone showing the call to action: { kind: subscribe|comment, text }
// Story scenes (2026-11-21, owner: "few objects and irrelevant ones": pick the scene that shows what the line says):
//   euv      the EUV scanner beside a real bus model for scale: { tag: { text, on }, kicker, big }
//   campus   a chip-fab campus under a real sky: fab buildings, utility plant, tank farm, cars, trucks: { kicker, big }
//   island   Taiwan with glowing pins: { pins: [{ label, lon, lat, color, on }], china, kicker }
//   xray     a phone opened from the back, its main chip glowing: { label: { text, on }, kicker }
//   package  an AI chip package, processor and memory stacks labelled on cue: { chipOn, memOn, kicker }
//   calendar pages flying off: { months: [...], kicker }        pools   Olympic pools filling: { n, on, big, kicker }
//   power    a power plant at dusk, cooling towers behind pylons: { kicker }              ship    a real container-ship model at sea: { kicker }
//   aiclip   an AI illustration filling the frame (scripts/aiclip.py, the local LTX-Video model): { ai: "<ai_assets id>" } or
//            inline { prompt, seed }; push (slow push-in, default 0.08), speed, loop, kicker, big. Generic scenes only; the
//            engine labels it "AI ILLUSTRATION". Any scene also takes "plates": { window | screen | background: "<id>" }
//            (core/plates.js): an AI plate or still on that surface of the set.
// People scenes (people-scenes.js, 2026-11-24): office, screen (a readable spreadsheet on a laptop), street, crowd; options there.
// Memory scenes: hbm { on, label }, wafers { left: { label }, right: { label, count }, on }, phones { tag: { text, on }, screen: { title, value, change } }
// (phones show a plain lock screen unless the line gives its own screen figures);
// hero models also include ram (a DDR5 stick) and board (a small single-board computer).
// hero also takes { tag: { text, on, color } } (a price tag hung on the object; long text shrinks to fit) and, for the phone or
// laptop, { screen: { title, value, change } }: the figure the line names (a value starting with "-" draws a falling red line).
// Without a screen the phone shows a plain lock screen and the laptop a plain desktop: never a made-up chart.
import * as THREE from 'three';
import { ramStick, hbmStack, dieWafer, boardComputer, phoneRow, priceTag, taiwanMap, geo, phoneXray, aiPackage, calendar, pools, pylons, gpu, phone, brandMark, woodDesk, watch, laptop, waterGlass, mug, bankCard, goldBarGeometryAndMaterial, cashBundle, wafer, chip, routeMap, photoFrame } from './models.js';
import { studio, spot, V, clamp, lerp, ease, W, H } from './stage.js';
import { dataHall } from './worlds.js';
import { euvMachine, cleanRoom, fabCampus, sea, coolingTower } from './industry.js';
import { fitNow, isReady } from './library.js';
import { SETS, SET_NEEDS, buildSet } from './sets.js';
import { card, text } from './ui2d.js';
import { aiDraw } from './aiclip.js';
import { peopleScenes, PEOPLE_CUES, peopleNeeds, PEOPLE_TYPES } from './people-scenes.js';

export const PHOTOS = {};   // decoded photos by file name (data/photos/), loaded before the shots are built
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const CHART = { blue: '#1A73E8', red: '#D93025', green: '#188038', yellow: '#F9AB00', grey: '#9AA0A6', gold: '#E8A33D', white: '#BDC1C6' };   // chart-card colours (Google-Maps-like, read on white)
const COL = { yellow: '#FFD23F', green: '#34D27A', blue: '#3A7BD5', red: '#E4473B', grey: '#8A94A8', gold: '#E8B54A', white: '#F2F4F7' };

// ---------- 2D overlays drawn over the 3D picture ----------
function pill(ctx, text, x, y, size, bg = '#0B0D12', fg = '#FFFFFF', k = 1) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '2px';
  const w = ctx.measureText(text).width + size * 1.2, h = size * 1.7; ctx.translate(x, y + (1 - ease(clamp(k))) * 20);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2); ctx.restore();
}
function countUp(text, k) {   // "$46.7B" counts up from zero; other text is returned as is
  if (k >= 1) return text; const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text); if (!m) return text;
  const raw = m[2].replace(/,/g, ''), dec = (raw.split('.')[1] || '').length, v = parseFloat(raw) * ease(clamp(k));
  return m[1] + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + m[3];
}
function bigNumber(ctx, text, sub, x, y, k, size = 170) {
  if (k <= 0) return; const s = 0.85 + 0.15 * ease(clamp(k * 1.5)); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 3);
  const t = countUp(text, k * 1.4); ctx.font = `900 ${size}px Inter`; const fit = Math.min(1, (W * 0.88) / ctx.measureText(t).width); size *= fit;   // long phrases shrink to the frame
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.14; ctx.strokeStyle = 'rgba(5,6,9,0.85)'; ctx.strokeText(t, 0, 0); ctx.fillStyle = COL.yellow; ctx.fillText(t, 0, 0);
  if (sub) { ctx.font = '800 44px Inter'; ctx.lineWidth = 10; ctx.strokeText(sub, 0, size * 0.72); ctx.fillStyle = '#FFFFFF'; ctx.fillText(sub, 0, size * 0.72); }
  ctx.restore();
}
function project(v, cam) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1]; }
/** the overlay every scene shares: kicker at the top, a big number, a label at a 3D point */
function overlays(p, at, cam, anchor = null) {
  return (ctx, lt) => {
    if (p.kicker) pill(ctx, String(p.kicker).toUpperCase(), W / 2, TALL() ? 150 : 72, 32, 'rgba(8,10,14,0.78)', '#FFFFFF', clamp(lt / 0.3));
    if (p.big) bigNumber(ctx, p.big.text, p.big.sub, p.big.x ?? W / 2, p.big.y ?? 300, clamp((lt - at(p.big.on)) / 0.6));
    if (p.label && anchor) { const [x, y, vis] = project(anchor, cam); if (vis) pill(ctx, p.label.text, x, y - 40, 34, COL.yellow, '#14161A', clamp((lt - at(p.label.on)) / 0.3)); }
  };
}

// ---------- lights and cameras ----------
// key, rim, top. Neutral rims since 2026-11-22: the cyan and violet rims read as 1980s neon on the bright set.
const LIGHTS = {
  warm: [['#FFE4C8', 55], ['#FFF4E8', 30], ['#FFFFFF', 12]], cool: [['#E6EEFF', 55], ['#DCE6F5', 30], ['#FFFFFF', 12]],
  gold: [['#FFD79A', 55], ['#FFE2B0', 28], ['#FFFFFF', 12]], clean: [['#FFFFFF', 50], ['#EEF3FA', 30], ['#FFFFFF', 15]],
};
function rig(scene, name = 'warm', target = V(0, 0.5, 0), gain = 1) {   // gain < 1 in a lit set, where the set's own light does most of the work
  const [[k, ki], [r, ri], [f, fi]] = LIGHTS[name] || LIGHTS.warm;
  spot(scene, k, ki * gain, V(-3, 5, 4), target, { shadow: true, angle: 0.5 }); spot(scene, r, ri * gain, V(3.5, 2.5, -3.5), target, { angle: 0.6 }); spot(scene, f, fi * gain, V(0, 6, 1), V(0, 0, 0), { angle: 0.7 });
}
/** a scene camera. Scenes are framed for 16:9; in a 9:16 Short the same vertical angle shows a sliver of the set (charts,
 *  photos and the map ran off the sides, 2026-11-22), so portrait keeps most of the 16:9 horizontal view instead */
const camera = (fov = 30) => {
  if (H <= W && W / H > 1.7) return new THREE.PerspectiveCamera(fov, W / H, 0.05, 80);
  if (H <= W) {   // a 4:3 window (the decoder Short): keep 90 % of the 16:9 view's width, so sets framed for 16:9 still fit
    const h = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9)) * 0.9; return new THREE.PerspectiveCamera((2 * Math.atan(Math.tan(h / 2) / (W / H)) * 180) / Math.PI, W / H, 0.05, 80); }
  const h = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9)) * 0.8, v = (2 * Math.atan(Math.tan(h / 2) / (W / H)) * 180) / Math.PI;
  return new THREE.PerspectiveCamera(v, W / H, 0.05, 80);
};
const TALL = () => H > W;
/** which of n camera moves a scene uses: "view" if the spec sets it, else one picked from the kicker text, so lines that
 *  share a scene type get different shots without script changes (owner, 2026-11-22: same shot, same look, every line) */
const variant = (p, n) => { if (p.view != null) return ((+p.view % n) + n) % n; let h = 7; for (const ch of String(p.kicker || p.type)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % n; };   // a 9:16 Short: overlays move from the sides to above and below the subject
/** camera paths around a subject at `c` with radius r; k is the eased shot progress */
function move(cam, kind, k, c, r = 3.2, lt = 0) {
  const at = (a, h, rr) => cam.position.set(c.x + Math.sin(a) * rr, c.y + h, c.z + Math.cos(a) * rr);
  if (kind === 'push') at(0.35, 0.45, lerp(r * 1.25, r * 0.85, k));
  else if (kind === 'rise') at(-0.2, lerp(0.1, 0.9, k), r);
  else if (kind === 'macro') at(lerp(-0.6, 0.4, k), lerp(0.25, 0.12, k), r * 0.42);
  else if (kind === 'top') at(lerp(0, 0.6, k), lerp(r * 0.9, r * 0.7, k), r * 0.35);
  else at(lerp(-0.7, 0.7, k), 0.5 + Math.sin(lt * 0.4) * 0.05, r);   // orbit
  cam.lookAt(c);
}

// ---------- models by name ----------
let SHOW_ = {};   // the phone screen for the hero being built (scene option "screen")
function model(name) {
  if (name === 'gpu') { const m = gpu(); m.position.y = 0.62; m.rotation.set(-0.08, -0.38, 0); return [m, V(0, 0.6, 0), 3.3]; }
  if (name === 'chip') { const m = chip(); m.position.y = 0.02; return [m, V(0, 0.1, 0), 2.2]; }
  if (name === 'wafer') { const m = wafer(); m.position.y = 1.05; m.rotation.x = Math.PI / 2 - 0.25; return [m, V(0, 1.0, 0), 3.4]; }   // stood up, face to camera: lying flat it read as a grey edge
  if (name === 'phone') { const m = phone(SHOW_); m.position.y = 0.86; return [m, V(0, 0.8, 0), 2.8]; }
  if (name === 'watch') { const m = watch(); m.scale.setScalar(0.9); return [m, V(0, 0.08, 0), 2.0]; }
  if (name === 'laptop') { const m = laptop(SHOW_); return [m, V(0, 0.6, 0), 4.2]; }
  if (name === 'card') { const m = bankCard(); m.position.y = 0.32; m.rotation.x = -0.3; m.scale.setScalar(1.6); return [m, V(0, 0.32, 0), 2.2]; }
  if (name === 'mug') { const m = mug(); return [m, V(0, 0.3, 0), 2.2]; }
  if (name === 'glass') { const m = waterGlass(); return [m, V(0, 0.45, 0), 2.4]; }
  if (name === 'mark') { const m = brandMark(); m.scale.setScalar(0.8); m.position.y = 0.4; return [m, V(0, 0.6, 0), 3.4]; }
  if (name === 'ram') { const m = ramStick(); m.position.y = 0.55; m.rotation.set(-0.15, -0.35, 0); return [m, V(0, 0.55, 0), 3.0]; }
  if (name === 'board') { const m = boardComputer(); m.position.y = 0.02; return [m, V(0, 0.1, 0), 2.6]; }
  const L = CATALOG[name];
  if (L) { const m = fitNow(L.lib, L.size); const g = m.children[0]; if (L.paint) repaint(g, L.paint);
    if (L.rx || L.ry) { g.rotation.x += L.rx || 0; g.rotation.y += L.ry || 0; m.userData.size = refit(m); }
    m.position.y = L.lift || 0; const h = m.userData.size.y; return [m, V(0, (L.lift || 0) + h * (L.cy ?? 0.5), 0), L.r ?? L.size * 1.9]; }
  if (name === 'cash') { const m = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = cashBundle(); c.position.set((i % 3 - 1) * 0.68, Math.floor(i / 3) * 0.085, 0); m.add(c); } return [m, V(0, 0.1, 0), 2.6]; }
  const m = new THREE.Group(); return [m, V(0, 0.5, 0), 3];
}
/** re-seat a library model after turning it: centred on x/z, standing on y = 0 (returns its new size) */
function refit(o) { const g = o.children[0]; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); g.position.x -= c.x; g.position.z -= c.z; g.position.y -= b.min.y; return b.getSize(new THREE.Vector3()); }
/** library products a hero can show ("model": key): the library model, its size in scene units (largest side), its real
 *  largest side in metres (sets are built to that scale), turns that face its front to the camera, camera radius r.
 *  Checked from two angles under the studio light, 2026-11-22. */
export const CATALOG = {
  cpu: { lib: 'cpu-desktop', size: 1.5, real: 0.0375, rx: -1.0, r: 3.2, paint: { Intel: etchedLid } }, ssd: { lib: 'ssd-m2', size: 2.2, real: 0.08, r: 3.2 },
  router: { lib: 'router-wifi', size: 2.0, real: 0.25, r: 4.0 }, terminal: { lib: 'pos-terminal', size: 1.7, real: 0.18 },
  cart: { lib: 'cart-shopping', size: 2.2, real: 1.0, r: 4.4 }, truck: { lib: 'truck-box', size: 3.2, real: 7.5, r: 5.6 },
  console: { lib: 'console-handheld', size: 2.2, real: 0.3, ry: -Math.PI / 2, paint: { 'Material0-material': plainConsole, 'Material1-material': plainConsole } },
  gamepad: { lib: 'gamepad', size: 1.8, real: 0.16, ry: Math.PI }, vr: { lib: 'vr-headset', size: 1.8, real: 0.2, ry: Math.PI },
  drone: { lib: 'drone-camera', size: 2.2, real: 0.35, lift: 0.5 }, racking: { lib: 'rack-pallet', size: 2.6, real: 3.0, r: 5.6 },
  cobot: { lib: 'robot-cobot', size: 2.2, real: 1.3, r: 4.4 }, robot: { lib: 'robot-arm', size: 2.6, real: 3.2, r: 5.4 },
  forklift: { lib: 'forklift', size: 2.4, real: 3.2, r: 4.8 }, phone2: { lib: 'phone-modern', size: 1.6, real: 0.16, r: 3.4 },
  chair: { lib: 'chair-office', size: 2.0, real: 1.05, ry: -Math.PI / 2, r: 4.2 }, monitor: { lib: 'monitor-desk', size: 2.2, real: 0.62, r: 4.4 },
  server: { lib: 'server-rack', size: 2.2, real: 2.0, r: 4.8 },
};
/** replace brand art on a library model's textures (the materials named in `paint`, drawn once and shared): branded parts
 *  may only ever be background, so heroes get a generic face. glTF textures are stored upside down (flipY false). */
const PAINTED = {};
function repaint(g, paint) {
  g.traverse((o) => { if (!o.isMesh) return; for (const mt of [].concat(o.material)) { const fn = paint[mt.name]; if (!fn || !mt.map) continue;
    const orig = mt.map, tex = PAINTED[mt.name] ??= (() => { const src = orig.image, w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.drawImage(src, 0, 0); fn(x, w, h); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
    for (const k of ['map', 'emissiveMap']) if (mt[k] && (mt[k] === orig || mt[k].image === orig.image || mt[k] === tex)) mt[k] = tex;   // a glowing screen reuses the colour image
    if (fn.props) for (const [k, v] of Object.entries(fn.props)) mt[k] = v;
    mt.needsUpdate = true; } });
}
function upsideDown(x, w, h, draw) { x.save(); x.translate(0, h); x.scale(1, -1); draw(); x.restore(); }   // glTF images are stored with v down
function etchedLid(x, w, h) {   // a generic laser-etched processor lid in place of the maker's logo
  x.fillStyle = '#9DA1A7'; x.fillRect(0, 0, w, h);
  upsideDown(x, w, h, () => { x.fillStyle = '#3A3D42'; x.textAlign = 'center'; x.font = `800 ${w * 0.075}px Inter`; x.fillText('PROCESSOR', w / 2, h * 0.36); x.font = `600 ${w * 0.045}px Inter`; x.fillText('16 CORES  ·  3 nm  ·  2026', w / 2, h * 0.45);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (Math.sin(i * 12.9 + j * 78.2) > 0) x.fillRect(w * 0.42 + i * w * 0.013, h * 0.56 + j * w * 0.013, w * 0.012, w * 0.012); });
}
etchedLid.props = { metalness: 0.85, roughness: 0.32 };   // a nickel-plated lid, not white paint (it blew out under the key light)
function plainConsole(x, w, h) {   // the handheld's atlas: the maker's logo blanked, its screen (a game's key art) replaced by a generic launcher
  x.fillStyle = '#3B3B3B'; x.fillRect(w * 0.075, h * 0.09, w * 0.26, h * 0.085);
  x.save(); x.beginPath(); x.rect(0, h * 0.375, w, h * 0.6); x.clip();
  upsideDown(x, w, h, () => { const y0 = h * 0.025, hh = h * 0.6; const gr = x.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, '#1B2433'); gr.addColorStop(1, '#0D1119'); x.fillStyle = gr; x.fillRect(0, y0, w, hh);
    x.fillStyle = '#E8ECF2'; x.font = `700 ${h * 0.035}px Inter`; x.fillText('Library', w * 0.05, y0 + hh * 0.12);
    ['#3A7BD5', '#E4473B', '#34D27A', '#F2C230', '#8C6BC9'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.roundRect(w * 0.05 + i * w * 0.185, y0 + hh * 0.22, w * 0.16, hh * 0.5, 14); x.fill(); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(w * 0.07 + i * w * 0.185, y0 + hh * 0.62, w * 0.09, hh * 0.035); });
    x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(w * 0.05, y0 + hh * 0.85, w * 0.5, hh * 0.03); });
  x.restore();
}
/** real largest side (metres) of the built-in models, so sets can be scaled around them */
const REAL = { gpu: 0.3, chip: 0.055, wafer: 0.3, phone: 0.16, watch: 0.045, laptop: 0.33, card: 0.0856, mug: 0.12, glass: 0.15, mark: 0.3, ram: 0.133, board: 0.085, cash: 0.16 };
const RAISE = { office: 0.75, store: 0.9, street: 0.75, warehouse: 0.9, cleanroom: 0.9 };   // support height for small subjects
/** build the scene's set around the subject m ("set": studio | office | store | street | warehouse | cleanroom | night) */
function dress(scene, p, m) {
  const name = p.set || 'studio', fn = SETS[name]; if (!fn) throw new Error(`unknown set "${name}" (known: ${Object.keys(SETS).join(', ')})`);
  if (name === 'studio' || name === 'night') { fn(scene); return { tick() {}, look: {}, gain: 1 }; }
  const real = CATALOG[p.model]?.real ?? REAL[p.model] ?? 0.3, sz = m ? new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()) : new THREE.Vector3(3, 3, 3), u = Math.max(sz.x, sz.y, sz.z) / real;   // no subject: a set at product scale
  const set = buildSet(name, scene, { u, raised: real < 0.7 ? RAISE[name] : 0, env: (n) => E_.envs?.[n] || E_.envMap, cars: carMaker(), time: p.time, subject: CATALOG[p.model]?.lib });
  return { ...set, gain: 0.35 };   // the set lights the scene; the studio rig only shapes the subject (at 0.5 white subjects blew out)
}
const animate = (o, lt) => o.traverse((x) => x.userData.animate && x.userData.animate(lt));   // models animate in shot time

// ---------- the scene types ----------
export const SCENES3D = {
  hero(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap;
    SHOW_ = p.screen || {}; const [m, c, r] = model(p.model); scene.add(m); const set = dress(scene, p, m); rig(scene, p.light, c, set.gain);
    const tag = p.tag ? priceTag(p.tag.text, COL[p.tag.color] || COL.red) : null; if (tag) { tag.position.set(c.x + 0.2, c.y + 0.95, c.z + 0.3); scene.add(tag); }   // a price hangs on the object (Branch-style), not a floating card
    const cam = camera(p.model === 'chip' || p.model === 'wafer' ? 28 : 30); if (p.set) { cam.far = 600; cam.updateProjectionMatrix(); }
    return { scene, cam, overlay: overlays(p, at, cam, c), cues: p.model === 'gpu' ? [{ t: 0.1, type: 'hum', dur: 2.6, gain: 0.7 }] : [],
      update(lt, t, d) { const k = ease(clamp(lt / Math.max(2, d))); animate(m, lt, t); set.tick(t); if (tag) { const u = clamp((lt - at(p.tag.on)) / 0.5); tag.scale.setScalar(Math.max(0.001, ease(u))); tag.userData.swing(lt - at(p.tag.on)); } if (p.model === 'mark') m.rotation.y = lt * 0.25; if (p.model === 'wafer') m.rotation.z = lt * 0.12;   // the wafer turns in its own plane, face to the camera
        move(cam, p.model === 'wafer' && p.move !== 'macro' ? 'push' : (p.move || 'orbit'), k, c, r, lt); return { focus: cam.position.distanceTo(c), aperture: 0.0005, maxblur: 0.005, bloom: 0.3, bloomThreshold: 0.92, exposure: 0.95, ...set.look }; } };   // a standing wafer reads only face-on: orbit and top views saw its edge, so they push in
  },
  chart3d(p, at) {   // a chart card (the approved Maps-Short style, 2026-11-22) over the bright studio, with the line's subject
    // ({ model }) softly out of focus behind it. Bars grow and values count up on their words; "(SOURCE)" in the kicker
    // moves to a source line under the chart. The 3D bars it replaced floated small in an empty room.
    const scene = new THREE.Scene(); scene.environment = E_.envMap;
    let m = null, c = V(0, 0.6, 0); if (p.model) { [m, c] = model(p.model); scene.add(m); }
    const set = dress(scene, p, m); rig(scene, 'clean', V(0, 0.6, 0), set.gain); if (m && !TALL()) { m.position.x += 1.4; c = c.clone().setX(1.4); }   // beside the card, or under it in a Short
    const items = p.items || [], max = Math.max(...items.map((i) => Math.abs(+i.value) || 0), 1), cam = camera(30); if (p.set) { cam.far = 600; cam.updateProjectionMatrix(); }
    const [, title, src] = /^(.*?)\s*(?:\(([^)]*)\))?$/.exec(String(p.kicker || '')) || [];
    return { scene, cam, cues: items.map((it) => ({ t: at(it.on), type: 'tock', gain: 0.6 })),
      overlay: (ctx, lt) => {
        const a = clamp(lt / 0.35), cw = TALL() ? W - 120 : Math.min(W * 0.6, 1100), ch = TALL() ? 660 : Math.min(H * 0.62, 640), x0 = TALL() ? 60 : 110, y0 = TALL() ? 240 : 150;
        if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - ease(a)) * 30);
        card(ctx, x0, y0, cw, ch, 34, 'rgba(255,255,255,0.97)');
        text(ctx, String(title || '').toUpperCase(), x0 + 48, y0 + 74, '800 38px Inter', '#202124');
        if (src) { const who = src.replace(/,?\s*reported$/i, '').trim(), rep = /reported/i.test(src);   // "(REPORTED)" is not a source: say what it means
          text(ctx, who ? `Source: ${who}${rep ? ' (reported)' : ''}` : 'Reported figures', x0 + 48, y0 + ch - 36, '600 26px Inter', '#80868B'); }
        const n = items.length, top = y0 + 150, base = y0 + ch - 120, slot = (cw - 96) / Math.max(n, 1), bw = Math.min(170, slot * 0.55);
        ctx.strokeStyle = '#DADCE0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 48, base); ctx.lineTo(x0 + cw - 48, base); ctx.stroke();
        items.forEach((it, i) => { const k = ease(clamp((lt - at(it.on)) / 0.7)), cx = x0 + 48 + slot * (i + 0.5), h = (base - top - 60) * (Math.abs(+it.value) || 0) / max * k;
          text(ctx, String(it.label), cx, base + 48, '700 30px Inter', '#5F6368', 'center');
          if (k <= 0) return;
          ctx.fillStyle = CHART[it.color] || CHART.blue; ctx.beginPath(); ctx.roundRect(cx - bw / 2, base - Math.max(h, 6), bw, Math.max(h, 6), [14, 14, 0, 0]); ctx.fill();
          text(ctx, countUp(String(it.text ?? it.value), k), cx, base - Math.max(h, 6) - 22, '900 52px Inter', '#202124', 'center'); });
        ctx.restore(); },
      update(lt, t, d) { if (m) animate(m, lt); set.tick(t); const k = ease(clamp(lt / d)); cam.position.set(lerp(-0.4, 0.4, k), 1.6, lerp(5.6, 5.0, k)); cam.lookAt(0.6, 0.6, 0);
        return { ...set.look, focus: 2.5, aperture: 0.0025, maxblur: 0.012 }; } };   // the subject sits behind the card, soft
  },
  vault(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'gold', V(0, 0.3, 0));
    const { geo, mat } = goldBarGeometryAndMaterial(), bars = [];
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 4 - layer; i++) { const b = new THREE.Mesh(geo, mat); b.castShadow = b.receiveShadow = true; b.userData = { x: (i - (3 - layer) / 2) * 1.06, y: 0.02 + layer * 0.2, t0: 0.15 + bars.length * 0.16 }; bars.push(b); scene.add(b); }
    for (let i = 0; i < 5; i++) { const c = cashBundle(); c.position.set(-2.5 + (i % 3) * 0.7, Math.floor(i / 3) * 0.085, 0.9 + (i % 2) * 0.35); c.rotation.y = 0.2 * i; scene.add(c); }
    const cam = camera(32);
    return { scene, cam, overlay: overlays(p, at, cam), cues: bars.map((b) => ({ t: b.userData.t0 + 0.28, type: 'impact', gain: 0.45 })),
      update(lt, t, d) { for (const b of bars) { const u = clamp((lt - b.userData.t0) / 0.28); b.position.set(b.userData.x, b.userData.y + (1 - u * u) * 1.4, 0); b.visible = lt > b.userData.t0 - 0.05; }
        const k = ease(clamp(lt / d)); cam.position.set(lerp(3.4, 2.0, k), lerp(2.0, 1.35, k), lerp(5.4, 4.6, k)); cam.lookAt(-0.5, 0.25, 0.3);
        return { focus: cam.position.distanceTo(V(0, 0.3, 0)), aperture: 0.0006, maxblur: 0.005, bloom: 0.2, bloomThreshold: 0.98, exposure: 0.95, warm: 0.06 }; } };
  },
  desk(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap; scene.environmentIntensity = 0.5; scene.background = new THREE.Color('#0A0B0E'); scene.fog = new THREE.Fog('#0A0B0E', 7, 18); scene.add(woodDesk());
    const lap = laptop(); lap.position.set(0.3, 0, -0.9); lap.rotation.y = -0.25; scene.add(lap);
    const w = watch(); w.position.set(-0.55, 0.005, 0.55); w.rotation.y = 0.5; w.scale.setScalar(0.62); scene.add(w);
    const m = mug(); m.position.set(-1.7, 0, -0.35); m.rotation.y = 2.4; m.scale.setScalar(0.85); scene.add(m);
    const card = bankCard(); card.position.set(0.45, 0.008, 0.75); card.rotation.set(-Math.PI / 2, 0, 0.35); scene.add(card);
    rig(scene, 'warm', V(0, 0.3, 0)); const cam = camera(30);
    return { scene, cam, overlay: overlays(p, at, cam), cues: [],
      update(lt, t, d) { const k = ease(clamp(lt / d)); w.userData.animate(t); lap.userData.animate(lt);
        cam.position.set(lerp(-2.4, 2.2, k), lerp(1.9, 1.5, k), lerp(3.4, 3.0, k)); cam.lookAt(lerp(-0.3, 0.5, k), 0.25, 0);
        return { focus: cam.position.distanceTo(k < 0.5 ? w.position : lap.position), aperture: 0.0006, maxblur: 0.005, bloom: 0.25, bloomThreshold: 0.95, exposure: 1.0, warm: 0.04 }; } };
  },
  aisle(p, at) {   // the shared data hall (worlds.js): real server racks, the camera walking down the aisle
    const scene = new THREE.Scene(); scene.environment = E_.envMap; const hall = dataHall(scene); const cam = camera(40);
    return { scene, cam, overlay: overlays(p, at, cam), cues: [{ t: 0.1, type: 'hum', dur: 2.5, gain: 0.5 }],
      update(lt, t, d) { hall.tick(t); const k = ease(clamp(lt / d)); cam.position.set(Math.sin(lt * 0.8) * 0.08, 1.45, lerp(3.2, 0.4, k)); cam.lookAt(0, 1.15, -4.5);
        return { focus: 3, aperture: 0.0004, maxblur: 0.005, bloom: 0.45, bloomThreshold: 0.85, exposure: 1.25, ao: 0 }; } };
  },
  fab(p, at) {   // a clean-room bay (industry.js cleanRoom, metres): the camera walks the aisle between the tools while carriers
    // run overhead. Bright and even like a real fab (the 2026-11-21 corridor was dark with plain white blocks); amber: the
    // yellow lithography bay; people: suited workers (off by default, so "no human hands" lines stay true)
    const scene = new THREE.Scene(), lamp = p.amber ? '#FFC870' : '#F4F8FF', haze = p.amber ? '#C9A867' : '#DCE2E8';
    scene.environment = E_.envMap; scene.environmentIntensity = 0.45; scene.background = new THREE.Color(haze); scene.fog = new THREE.Fog(haze, 14, 34);
    const bay = cleanRoom({ amber: !!p.amber, people: !!p.people }); scene.add(bay);
    scene.add(new THREE.HemisphereLight(lamp, p.amber ? '#6E5A32' : '#8D96A1', 1.5));
    const sun = new THREE.DirectionalLight(lamp, 1.2); sun.position.set(1.5, 8, 2); sun.target.position.set(0, 0, -6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 16, bottom: -16, near: 1, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 6; scene.add(sun, sun.target);
    for (const z of [0, -8, -16]) spot(scene, lamp, 30, V(0, 4.0, z), V(0, 0, z - 1), { angle: 1.0 });
    const cam = camera(38), v = variant(p, 4);
    return { scene, cam, overlay: overlays(p, at, cam), cues: [{ t: 0.1, type: 'hum', dur: 2.5, gain: 0.35 }],
      update(lt, t, d) { bay.userData.animate(t); const k = ease(clamp(lt / d));
        if (v === 1) { cam.position.set(-1.1, 1.35, lerp(-1.5, -4.5, k)); cam.lookAt(1.6, 1.15, lerp(-4.5, -7.5, k)); }   // across the aisle at the load ports
        else if (v === 2) { cam.position.set(0, 3.2, lerp(2.5, -1.5, k)); cam.lookAt(0, 0.9, -14); }   // high, between the hoist rails
        else if (v === 3) { cam.position.set(0.6, 0.55, lerp(1.5, -2.5, k)); cam.lookAt(-0.3, 1.9, -12); }   // low, looking up at the carriers
        else { cam.position.set(0.25 * Math.sin(lt * 0.5) - 0.2, lerp(1.65, 1.55, k), lerp(3.0, -4.0, k)); cam.lookAt(0.15, 1.35, -16); }
        return { focus: 6, aperture: 0.0002, maxblur: 0.003, bloom: 0.3, bloomThreshold: 0.92, exposure: p.amber ? 0.85 : 0.9, warm: p.amber ? 0.06 : 0, ao: 0.6, aoRadius: 0.6 }; } };
  },
  map(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap; scene.background = new THREE.Color('#05080F'); scene.fog = new THREE.Fog('#05080F', 9, 20);
    const pts = (p.points || []).slice(0, 2), mp = routeMap(pts.map((q) => [q.x, q.z, COL[q.color] || COL.yellow])); scene.add(mp);
    spot(scene, '#BFD8FF', 40, V(0, 6, 3), V(0, 0, 0), { angle: 0.9 }); const cam = camera(34), c = V(0, 0.3, 0);
    return { scene, cam, cues: [{ t: at(p.on), type: 'slide', dur: 1.2, gain: 0.7 }],
      overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt); pts.forEach((q, i) => { const [x, y] = project(V(q.x, 0.95, q.z), cam); pill(ctx, String(q.label).toUpperCase(), x, y - 20, 34, i ? COL.yellow : '#FFFFFF', '#14161A', clamp(lt / 0.4 - i * 0.5)); }); },
      update(lt, t, d) { mp.userData.setArc((lt - at(p.on)) / 1.2); const k = ease(clamp(lt / d)); cam.position.set(lerp(-0.8, 0.8, k), lerp(6.5, 5.6, k), lerp(6.0, 5.2, k)); cam.lookAt(c);
        return { focus: 7, aperture: 0.0002, maxblur: 0.003, bloom: 0.5, bloomThreshold: 0.85, exposure: 1.0 }; } };
  },
  who(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap; scene.background = new THREE.Color('#0D0C0B');
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshStandardMaterial({ color: '#23201C', roughness: 0.9 })); wall.position.set(0, 3, -0.06); wall.receiveShadow = true; scene.add(wall);
    const im = PHOTOS[p.file]; const fr = im ? photoFrame(im, p.aspect || 0.78) : new THREE.Group(); fr.position.set(0, 1.6, 0); scene.add(fr);
    spot(scene, '#FFE8CC', 20, V(0.6, 4.2, 3.2), V(0, 1.6, 0), { shadow: true, angle: 0.36, penumbra: 0.7 });   // a gallery picture light (60 washed the photo out)
    const cam = camera(30), c = V(0, 1.6, 0);
    return { scene, cam, cues: [],
      overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt);
        if (!im) pill(ctx, 'PHOTO MISSING: run photos.py', W / 2, H / 2, 40, COL.red);
        const [nx, ny] = TALL() ? [W / 2, 1180] : [W / 2 + 470, 470];   // a Short: name and role under the photo
        if (p.name) pill(ctx, String(p.name).toUpperCase(), nx, ny, 52, '#0B0D12', '#FFFFFF', clamp((lt - 0.4) / 0.4));
        if (p.role) pill(ctx, String(p.role).toUpperCase(), nx, ny + 90, 30, COL.yellow, '#14161A', clamp((lt - 0.7) / 0.4));
        if (p.note) { ctx.font = '800 20px Inter'; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.textAlign = 'right'; ctx.fillText(p.note, W - 40, H - 30); } },
      update(lt, t, d) { const k = ease(clamp(lt / d)); if (TALL()) { cam.position.set(lerp(-0.25, 0.25, k), 1.7, lerp(4.4, 3.8, k)); cam.lookAt(0, 1.45, 0); } else { cam.position.set(lerp(-1.4, -0.9, k), lerp(1.75, 1.65, k), lerp(4.6, 3.9, k)); cam.lookAt(0.55, 1.55, 0); }
        return { focus: cam.position.distanceTo(c), aperture: 0.0004, maxblur: 0.004, bloom: 0, bloomThreshold: 1, exposure: 0.9, warm: 0.03 }; } };
  },
  title(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); const m = brandMark(); m.scale.setScalar(0.7); scene.add(m); rig(scene, 'clean', V(0, 0.5, 0));
    const cam = camera(30), c = V(0, 0.55, 0);
    return { scene, cam, cues: [{ t: 0.1, type: 'riser', dur: 1.2, gain: 0.6 }, { t: 1.3, type: 'sparkle', gain: 0.7 }],
      overlay: (ctx, lt) => { if (p.text) bigNumber(ctx, p.text, p.sub, W / 2, 230, clamp((lt - 0.8) / 0.5), 110); },
      update(lt, t, d) { m.position.y = lerp(-0.3, 0.35, ease(clamp(lt / 1.3))); m.rotation.y = Math.PI / 4 + lt * 0.4; cam.position.set(0, 1.4, 4.2); cam.lookAt(c);
        return { focus: 4, aperture: 0.0004, maxblur: 0.004, bloom: 0.35, bloomThreshold: 0.9, exposure: 1.0 }; } };
  },
  aiclip(p, at) {   // the clip is drawn over an empty frame, outside the 3D grade: the model's picture is already graded,
    // and tone-mapping it again flattened it; the cut's exposure dip is drawn here to match the other shots
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#000'); const cam = camera(30), ov = overlays(p, at, cam);
    return { scene, cam, cues: [],
      overlay: (ctx, lt, d) => { const z = 1 + (p.push ?? 0.08) * ease(clamp(lt / Math.max(d, 4)));
        aiDraw(ctx, p.ai, lt, 0, 0, W, H, { zoom: z, d, speed: p.speed, mode: p.loop ? 'loop' : 'once' });
        const g = ctx.createLinearGradient(0, H * 0.62, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, H * 0.62, W, H * 0.38);   // captions stay readable
        const dip = 0.45 * (1 - clamp(Math.min(lt, d - lt) / 0.18)); if (dip > 0) { ctx.fillStyle = `rgba(0,0,0,${dip})`; ctx.fillRect(0, 0, W, H); }
        ov(ctx, lt); },
      update() { return { bloom: 0, ao: 0, aperture: 0, maxblur: 0 }; } };
  },
  cta(p, at) {
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); const [m, c] = model('phone'); scene.add(m); rig(scene, 'warm', c); const cam = camera(30);
    return { scene, cam, cues: [{ t: 0.6, type: 'pop', gain: 0.7 }],
      overlay: (ctx, lt) => { const k = clamp((lt - 0.5) / 0.4), [px, py] = TALL() ? [W / 2, 300] : [W / 2 + 430, 430];   // a Short: the buttons above the phone
        pill(ctx, p.kind === 'comment' ? 'TELL ME IN THE COMMENTS' : 'SUBSCRIBE', px, py, 56, p.kind === 'comment' ? COL.yellow : COL.red, p.kind === 'comment' ? '#14161A' : '#FFFFFF', k);
        if (p.text) pill(ctx, p.text, px, py + 110, 32, 'rgba(8,10,14,0.8)', '#FFFFFF', clamp((lt - 0.8) / 0.4)); },
      update(lt, t, d) { animate(m, lt, t); m.rotation.y = Math.sin(lt * 0.6) * 0.25 - 0.2; if (TALL()) { cam.position.set(0, 1.1, 3.4); cam.lookAt(0, 0.7, 0); } else { cam.position.set(-0.9, 1.0, 2.9); cam.lookAt(0.55, 0.85, 0); }
        return { focus: 2.9, aperture: 0.0006, maxblur: 0.005, bloom: 0.3, bloomThreshold: 0.92, exposure: 0.95 }; } };
  },
};
/** each scene type's sound cues (seconds into the shot), worked out without building the scene, so a long video's
 *  soundtrack is known at boot while its scenes are built only when first drawn */
export const CUES3D = {
  hero: (p, at) => [...(p.model === 'gpu' ? [{ t: 0.1, type: 'hum', dur: 2.6, gain: 0.7 }] : []), ...(p.tag ? [{ t: at(p.tag.on), type: 'pop', gain: 0.6 }] : [])],
  chart3d: (p, at) => (p.items || []).map((it) => ({ t: at(it.on), type: 'tock', gain: 0.6 })),
  vault: () => Array.from({ length: 9 }, (_, i) => ({ t: 0.15 + i * 0.16 + 0.28, type: 'impact', gain: 0.45 })),
  aisle: () => [{ t: 0.1, type: 'hum', dur: 2.5, gain: 0.5 }], fab: () => [{ t: 0.1, type: 'hum', dur: 2.5, gain: 0.35 }],
  map: (p, at) => [{ t: at(p.on), type: 'slide', dur: 1.2, gain: 0.7 }],
  title: () => [{ t: 0.1, type: 'riser', dur: 1.2, gain: 0.6 }, { t: 1.3, type: 'sparkle', gain: 0.7 }], cta: () => [{ t: 0.6, type: 'pop', gain: 0.7 }],
  desk: () => [], who: () => [], aiclip: () => [], ...PEOPLE_CUES,
};
let E_ = null;   // the film renderer (its studio environment map); set by the shot builder before any scene is made
export const useEngine = (E) => { E_ = E; };

// ---------- story scenes (2026-11-21): each shows exactly what the line says ----------
const day = (scene, E) => {   // daylight: a sky, sun with soft shadows, a sky/ground fill
  scene.environment = E.envMap; scene.environmentIntensity = 0.4; scene.background = new THREE.Color('#9FC3E2'); scene.fog = new THREE.Fog('#9FC3E2', 22, 60);   // less haze: the first daylight pass looked washed out
  const sun = new THREE.DirectionalLight('#FFF1DC', 2.3); sun.position.set(-8, 12, 6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 40 }); sun.shadow.bias = -0.0003; scene.add(sun); scene.add(new THREE.HemisphereLight('#DDEBFA', '#5E6F52', 0.6));
};
/** a photographed sky as light and background (the approved "real light", 2026-11-22), with a sun for shadows over `span` units */
function sky(scene, name, span = 20) {
  const env = E_.envs?.[name] || E_.envMap; scene.environment = scene.background = env; scene.environmentIntensity = 0.9; scene.backgroundIntensity = 1.7;   // the photographed sky reads dull grey next to a sunlit ground at 1 (2026-11-22)
  const sun = new THREE.DirectionalLight('#FFF1DC', 2.2); sun.position.set(-span * 0.6, span * 0.9, span * 0.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: span * 4 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; scene.add(sun);
  return sun;
}
/** a library vehicle (or any long model) at length `len`, its long axis along z, wheels on y = 0 */
function vehicle(name, len) {
  const o = fitNow(name, len), s = o.userData.size;
  if (s.x > s.z) { const g = o.children[0]; g.rotation.y += Math.PI / 2; g.position.set(g.position.z, g.position.y, -g.position.x); o.userData.size = new THREE.Vector3(s.z, s.y, s.x); }
  return o;
}
let VEH_ = null;   // city.js vehicle kinds, made once by the builder when a scene needs them (useVehicles)
export const useVehicles = (v) => { VEH_ = v; };
const carMaker = () => { if (!VEH_) return null; const kinds = Object.keys(VEH_).filter((k) => !/bus|police|taxi/i.test(k)); return kinds.length ? (i) => VEH_[kinds[i % kinds.length]]() : null; };
// the scenes with animated people (people-scenes.js) share this file's overlays, cameras and loaded skies
Object.assign(SCENES3D, peopleScenes({ overlays, camera, env: (n) => E_.envs?.[n] || E_.envMap, carMaker }));

Object.assign(SCENES3D, {
  euv(p, at) {   // the EUV scanner (industry.js, about 14 m) beside a real city bus model for scale, its price on a tag
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'cool', V(0.4, 1, 0));
    const m = euvMachine(); m.scale.setScalar(0.25); m.position.x = -1.3; scene.add(m);   // metres to scene units (4 m per unit)
    const b = isReady('bus-town') ? vehicle('bus-town', 3.0) : null; if (b) { b.rotation.y = Math.PI / 2; b.position.set(2.35, 0, 0.15); scene.add(b); }   // a 12 m bus parked alongside, fronts in line
    const tag = p.tag ? priceTag(p.tag.text, COL[p.tag.color] || COL.red) : null; if (tag) { tag.position.set(-0.55, 1.35, 0.75); scene.add(tag); }   // hung on the machine's face, under the big number
    const cam = camera(32), c = V(0.5, 0.55, 0.2);
    return { scene, cam, overlay: overlays(p, at, cam, V(-1.3, 1.4, 0)),
      update(lt, t, d) { const k = ease(clamp(lt / d)); if (tag) { tag.scale.setScalar(Math.max(0.001, ease(clamp((lt - at(p.tag.on)) / 0.5)))); tag.userData.swing(lt - at(p.tag.on)); }
        cam.position.set(lerp(-1.9, -0.5, k), lerp(1.9, 1.6, k), lerp(7.2, 7.5, k)); cam.lookAt(c);
        return { focus: cam.position.distanceTo(c), aperture: 0.0003, maxblur: 0.003, bloom: 0.25, bloomThreshold: 0.95, exposure: 0.85, aoRadius: 0.15 }; } };
  },
  campus(p, at) {   // a chip-fab campus (industry.js, metres at 1:40) under a photographed sky, trucks on the front road
    const scene = new THREE.Scene(); sky(scene, 'hdri-sky-clear', 30); scene.fog = new THREE.Fog('#C9D7E4', 14, 70); const f = fabCampus({ cars: carMaker(), trucks: isReady('truck-box') ? () => vehicle('truck-box', 7.5) : null });
    f.scale.setScalar(1 / 40); scene.add(f); const cam = camera(34), c = V(0.6, 0.5, 0), v = variant(p, 4);
    return { scene, cam, overlay: overlays(p, at, cam),
      update(lt, t, d) { f.userData.animate(t); const k = ease(clamp(lt / d));
        if (v === 1) { cam.position.set(lerp(6.2, 4.4, k), 0.9, 7.2); cam.lookAt(0.2, 0.5, -0.5); }   // low, from across the road
        else if (v === 2) { cam.position.set(lerp(-11.5, -9.5, k), 5.2, lerp(3.5, 1.5, k)); cam.lookAt(2, 0, -1); }   // high over the tank farm
        else if (v === 3) { cam.position.set(lerp(12.5, 10.5, k), 3.2, lerp(5.5, 7.5, k)); cam.lookAt(1, 0.4, -1); }   // from the east, past the utility plant
        else { cam.position.set(lerp(-7.0, -4.6, k), lerp(2.9, 2.4, k), lerp(10.5, 9.6, k)); cam.lookAt(c); }
        return { focus: 12, aperture: 0.0001, maxblur: 0.002, bloom: 0.1, bloomThreshold: 0.98, exposure: 0.95, warm: 0.02, ao: 0.4, aoRadius: 0.25 }; } };
  },
  island(p, at) {   // Taiwan in a dark sea, the China coast to the west, glowing pins for places
    const scene = new THREE.Scene(); scene.environment = E_.envMap; scene.background = new THREE.Color('#04101C'); scene.fog = new THREE.Fog('#04101C', 10, 24);
    scene.add(taiwanMap()); spot(scene, '#DCEBFF', 50, V(-2, 8, 4), V(0, 0, 0), { shadow: true, angle: 0.8 });
    const pins = (p.pins || []).map((q) => { const [x, z] = q.lon != null ? geo(q.lon, q.lat) : [q.x, q.z]; const g = new THREE.Group(); g.position.set(x, 0.14, z);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#E8ECF2', metalness: 0.8, roughness: 0.2 })); stem.position.y = 0.25; g.add(stem);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 12), new THREE.MeshStandardMaterial({ color: '#000', emissive: COL[q.color] || COL.yellow, emissiveIntensity: 5 })); head.position.y = 0.52; g.add(head); scene.add(g); return { g, q }; });
    const cam = camera(32), c = V(-1.2, 0, 0);
    return { scene, cam, overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt);
        pins.forEach(({ g, q }, i) => { const [x, y, vis] = project(g.position.clone().add(V(0, 0.7, 0)), cam); if (vis) pill(ctx, String(q.label).toUpperCase(), x, y, 30, i ? COL.yellow : '#FFFFFF', '#14161A', clamp((lt - at(q.on) ) / 0.35)); });
        if (p.china) { const [x, y] = project(V(-4.2, 0.2, 0.5), cam); pill(ctx, 'CHINA', x, y, 30, 'rgba(8,10,14,0.75)', '#FFFFFF', clamp(lt / 0.4)); } },
      update(lt, t, d) { pins.forEach(({ g, q }) => { const u = clamp((lt - at(q.on)) / 0.4); g.scale.setScalar(Math.max(0.001, ease(u))); });
        const k = ease(clamp(lt / d)); cam.position.set(lerp(-1.8, -0.6, k), lerp(11.5, 10, k), lerp(8.0, 7.2, k)); cam.lookAt(c);   // wide enough to show the China coast
        return { focus: 8, aperture: 0.0002, maxblur: 0.003, bloom: 0.5, bloomThreshold: 0.86, exposure: 1.05 }; } };
  },
  xray(p, at) {   // the inside of a phone: the main chip glows
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'cool', V(0, 0.85, 0));
    const ph = phoneXray(); ph.position.y = 0.86; scene.add(ph); const cam = camera(30), c = V(0, 0.95, 0);
    return { scene, cam, overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt); if (p.label) { const [x, y] = project(V(0, 1.31, 0), cam); pill(ctx, p.label.text, x + 230, y - 60, 30, COL.yellow, '#14161A', clamp((lt - at(p.label.on)) / 0.3));
        ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3; ctx.globalAlpha = clamp((lt - at(p.label.on)) / 0.3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120, y - 50); ctx.stroke(); ctx.globalAlpha = 1; } },
      update(lt, t, d) { ph.userData.chip.material.emissiveIntensity = 1.2 + Math.sin(lt * 4) * 0.6; ph.rotation.y = Math.PI + Math.sin(lt * 0.5) * 0.3; const k = ease(clamp(lt / d));
        cam.position.set(0.4, lerp(1.2, 1.1, k), lerp(2.9, 2.3, k)); cam.lookAt(c);   // the open back faces +z once the phone is turned round
        return { focus: cam.position.distanceTo(c), aperture: 0.0005, maxblur: 0.004, bloom: 0.45, bloomThreshold: 0.85, exposure: 1.0 }; } };
  },
  package(p, at) {   // an AI chip package: processor in the middle, memory stacks beside it, labelled when spoken
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'cool', V(0, 0.1, 0));
    const pk = aiPackage(); scene.add(pk); const cam = camera(28), c = V(0, 0.08, 0);
    return { scene, cam, overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt);
        const lab = (text, v, on, dx, dy) => { const [x, y] = project(v, cam), k2 = clamp((lt - at(on)) / 0.3); if (k2 <= 0) return; ctx.globalAlpha = k2; ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke(); ctx.globalAlpha = 1; pill(ctx, text, x + dx, y + dy, 30, COL.yellow, '#14161A', k2); };
        lab('PROCESSOR', V(0, 0.1, 0), p.chipOn, -260, -150); lab('MEMORY STACKS', V(0.45, 0.17, -0.3), p.memOn, 260, -150); },
      update(lt, t, d) { const k = ease(clamp(lt / d)); pk.userData.hbm.forEach((h, i) => { h.position.y = Math.max(0, 0.4 * (1 - ease(clamp((lt - 0.2 - i * 0.12) / 0.5)))); });
        cam.position.set(lerp(-1.6, 1.4, k), lerp(1.6, 1.2, k), 2.4); cam.lookAt(c);
        return { focus: cam.position.distanceTo(c), aperture: 0.0006, maxblur: 0.005, bloom: 0.3, bloomThreshold: 0.92, exposure: 1.0 }; } };
  },
  calendar(p, at) {   // pages fly off: months passing
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'clean', V(0, 0.5, 0));
    const cal = calendar(p.months); scene.add(cal); const cam = camera(30), c = V(0, 0.55, 0);
    return { scene, cam, overlay: overlays(p, at, cam), cues: [],
      update(lt, t, d) { cal.userData.flip(clamp((lt - 0.4) / Math.max(1, d - 1))); cam.position.set(-0.8, 1.2, 2.9); cam.lookAt(c);
        return { focus: 3, aperture: 0.0005, maxblur: 0.004, bloom: 0.1, bloomThreshold: 0.97, exposure: 0.78 }; } };   // white pages under the key light blew out at 1.0
  },
  pools(p, at) {   // Olympic pools filling, one each beat
    const scene = new THREE.Scene(); day(scene, E_); const g = pools(p.n || 60); scene.add(g);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: '#7F9A68', roughness: 0.95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
    const cam = camera(34), c = V(0, 0, 0);
    return { scene, cam, overlay: overlays(p, at, cam),
      update(lt, t, d) { g.userData.fill(clamp((lt - at(p.on)) / Math.max(1.2, d * 0.7))); const k = ease(clamp(lt / d)); cam.position.set(lerp(-2, 1, k), lerp(5.5, 4.6, k), lerp(5.2, 4.6, k)); cam.lookAt(c);
        return { focus: 6, aperture: 0.0002, maxblur: 0.003, bloom: 0.1, bloomThreshold: 0.98, exposure: 1.0 }; } };
  },
  power(p, at) {   // a power plant at dusk: two cooling towers (industry.js) behind high-voltage lines, a sunset sky
    const scene = new THREE.Scene(); sky(scene, 'hdri-sky-sunset', 20); scene.backgroundIntensity = 1.1; scene.fog = new THREE.Fog('#B99A86', 25, 110);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#3E4632', roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    for (const [x, z, h] of [[9, -44, 150], [21, -50, 140]]) { const t = coolingTower(h); t.scale.setScalar(1 / 12); t.position.set(x, 0, z); scene.add(t); }   // 1 unit = 12 m (a pylon is about 40 m)
    scene.add(pylons()); const cam = camera(34), c = V(1, 2.6, -6); cam.far = 200; cam.updateProjectionMatrix();
    return { scene, cam, overlay: overlays(p, at, cam),
      update(lt, t, d) { const k = ease(clamp(lt / d)); cam.position.set(lerp(-8, -5, k), lerp(1.6, 2.2, k), lerp(6, 5, k)); cam.lookAt(c);
        return { focus: 9, aperture: 0.0002, maxblur: 0.003, bloom: 0.45, bloomThreshold: 0.85, exposure: 0.95, warm: 0.06 }; } };
  },
  ship(p, at) {   // a real container-ship model (library 'ship-container', CC BY) crossing open sea under a photographed sky
    const scene = new THREE.Scene(); sky(scene, 'hdri-sky-day', 60); scene.fog = new THREE.Fog('#C4D3E0', 60, 260);
    const water = sea(600); scene.add(water);
    const sh = isReady('ship-container') ? vehicle('ship-container', 9) : new THREE.Group(); sh.rotation.y = Math.PI / 2;   // bow towards +x
    sh.position.y = -(sh.userData.size?.y || 0) * 0.16; scene.add(sh);   // loaded draft: the hull sits about a sixth of its height in the water
    const cam = camera(30), c = V(0, 0.6, 0);
    return { scene, cam, overlay: overlays(p, at, cam),
      update(lt, t, d) { water.userData.animate(t); sh.position.x = lerp(-1.2, 1.2, clamp(lt / d)); sh.rotation.z = Math.sin(lt * 0.7) * 0.004; const k = ease(clamp(lt / d));
        cam.position.set(lerp(6.5, 4.5, k) + sh.position.x, lerp(1.6, 1.3, k), lerp(9.5, 9.0, k)); cam.lookAt(c.clone().setX(sh.position.x + 0.4));
        return { focus: 10, aperture: 0.0001, maxblur: 0.002, bloom: 0.12, bloomThreshold: 0.97, exposure: 0.9, ao: 0.3, aoRadius: 0.2 }; } };
  },
});
Object.assign(CUES3D, {
  euv: (p, at) => (p.tag ? [{ t: at(p.tag.on), type: 'pop', gain: 0.6 }] : []), campus: () => [], island: (p, at) => (p.pins || []).map((q) => ({ t: at(q.on), type: 'tock', gain: 0.5 })),
  xray: (p, at) => (p.label ? [{ t: at(p.label.on), type: 'sparkle', gain: 0.5 }] : []), package: (p, at) => [{ t: 0.2, type: 'slide', dur: 1.2, gain: 0.5 }],
  calendar: () => [0.6, 1.2, 1.8].map((t) => ({ t, type: 'whoosh', gain: 0.35 })), pools: () => [{ t: 0.3, type: 'bubbles', dur: 2.0, gain: 0.5 }], power: () => [{ t: 0.1, type: 'hum', dur: 2.5, gain: 0.5 }],
  ship: () => [{ t: 0.1, type: 'slide', dur: 2.0, gain: 0.4 }],
});

// ---------- memory scenes (2026-11-21) ----------
Object.assign(SCENES3D, {
  hbm(p, at) {   // twelve memory dies stack onto the base die on cue, the vertical channels light up
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'cool', V(0, 0.4, 0));
    const st = hbmStack(); scene.add(st); const cam = camera(28), c = V(0, 0.4, 0);
    return { scene, cam, overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt); if (p.label) { const [x, y] = project(V(0.55, 0.75, 0.45), cam), k = clamp((lt - at(p.label.on)) / 0.3);
        if (k > 0) { ctx.globalAlpha = k; ctx.strokeStyle = COL.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 180, y - 90); ctx.stroke(); ctx.globalAlpha = 1; pill(ctx, p.label.text, x + 180, y - 90, 30, COL.yellow, '#14161A', k); } } },
      update(lt, t, d) { st.userData.animate(clamp((lt - at(p.on)) / Math.max(1, d * 0.6))); const k = ease(clamp(lt / d)); cam.position.set(lerp(-2.2, 1.8, k), lerp(1.5, 1.1, k), 2.6); cam.lookAt(c);
        return { focus: cam.position.distanceTo(c), aperture: 0.0006, maxblur: 0.005, bloom: 0.4, bloomThreshold: 0.88, exposure: 1.0 }; } };
  },
  wafers(p, at) {   // the same amount of memory: one wafer of ordinary DRAM against about three wafers of HBM
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'clean', V(0, 0.5, 0));
    // wafers (radius 1) stand up with their centres at 1.05 so the rims clear the floor (at 0.4 they sank in and read as a dome)
    const left = dieWafer(9, 8, '#3A7BD5'); left.position.set(-1.6, 1.05, 0); left.rotation.x = Math.PI / 2 - 0.35; scene.add(left);
    const right = []; for (let i = 0; i < (p.right?.count || 3); i++) { const w = dieWafer(11, 11, '#E8B54A'); w.position.set(1.4 + i * 0.25, 1.05 + i * 0.05, -i * 0.35); w.rotation.x = Math.PI / 2 - 0.35; scene.add(w); right.push(w); }
    const cam = camera(32), c = V(0, 0.95, 0);
    return { scene, cam, overlay: (ctx, lt) => { overlays(p, at, cam)(ctx, lt);
        const [lx, ly] = project(V(-1.6, 0.02, 0.5), cam), [rx, ry] = project(V(1.65, 0.02, 0.5), cam);
        pill(ctx, String(p.left?.label || 'ORDINARY DRAM').toUpperCase(), lx, ly, 30, '#FFFFFF', '#14161A', clamp(lt / 0.4)); pill(ctx, String(p.right?.label || 'HBM FOR AI').toUpperCase(), rx, ry, 30, COL.yellow, '#14161A', clamp((lt - at(p.on)) / 0.4)); },
      update(lt, t, d) { right.forEach((w, i) => { const u = clamp((lt - at(p.on) - i * 0.25) / 0.4); w.scale.setScalar(Math.max(0.001, ease(u))); });
        const k = ease(clamp(lt / d)); cam.position.set(lerp(-0.8, 0.6, k), 1.7, lerp(6.4, 5.8, k)); cam.lookAt(c);
        return { focus: 6, aperture: 0.0003, maxblur: 0.004, bloom: 0.25, bloomThreshold: 0.93, exposure: 1.0 }; } };
  },
  phones(p, at) {   // a row of phones, price tags dropping onto them on cue
    const scene = new THREE.Scene(); scene.environment = E_.envMap; studio(scene); rig(scene, 'warm', V(0, 0.8, 0));
    const row = phoneRow(5, p.screen || {}); scene.add(row); row.children.forEach((ph) => ph.userData.animate && ph.userData.animate(3));
    const tags = row.children.map((ph, i) => { const tg = priceTag(p.tag?.text || '+$100', COL[p.tag?.color] || COL.red); tg.position.set(ph.position.x + 0.2, 1.95, ph.position.z + 0.1); scene.add(tg); return tg; });
    const cam = camera(32), c = V(0, 0.9, 0);
    return { scene, cam, overlay: overlays(p, at, cam),
      update(lt, t, d) { tags.forEach((tg, i) => { const u = clamp((lt - at(p.tag?.on) - i * 0.15) / 0.4); tg.scale.setScalar(Math.max(0.001, ease(u))); tg.userData.swing(lt - at(p.tag?.on) - i * 0.15); });
        const k = ease(clamp(lt / d)); cam.position.set(lerp(-1.0, 1.0, k), 1.2, lerp(5.2, 4.6, k)); cam.lookAt(c);
        return { focus: 4.8, aperture: 0.0004, maxblur: 0.004, bloom: 0.3, bloomThreshold: 0.92, exposure: 0.95 }; } };
  },
});
Object.assign(CUES3D, {
  hbm: (p, at) => [{ t: at(p.on), type: 'slide', dur: 1.0, gain: 0.5 }], wafers: (p, at) => [{ t: at(p.on), type: 'pop', gain: 0.6 }],
  phones: (p, at) => [0, 0.15, 0.3, 0.45, 0.6].map((dt) => ({ t: at(p.tag?.on) + dt, type: 'tock', gain: 0.4 })),
});

// ---------- what each scene loads from the model library ----------
/** Poly Haven assets (CC0: no credit required) scenes may load; every other library name must be in scripted3d.js LIBRARY */
export const CC0 = ['hdri-studio', 'hdri-sky-day', 'hdri-sky-clear', 'hdri-sky-sunset', 'hdri-loft', 'hdri-city-day', 'tex-concrete', 'tex-asphalt',
  'tex-wood', 'tex-laminate', 'tex-plaster', 'tex-terrazzo', 'plant-potted',
  // Quaternius characters and animation libraries (CC0, people.js; models3d.py import)
  'char-suit-m', 'char-suit-f', 'char-casual-m', 'char-casual-f', 'char-hoodie-m', 'char-formal-f', 'char-worker-m', 'char-worker-f', 'anim-ual1', 'anim-ual2',
  // Mesh2Motion human animations (CC0, people.js falls, swimming and reactions; scripts/motions.py)
  'anim-m2m'];
/** the library models, textures and skies a scene spec needs (scripted3d.js preloads them before building any scene, and
 *  only them: preloading the whole library made every video boot slowly). Every name must also be listed in scripted3d.js
 *  LIBRARY, which deliver.py reads to credit the models. */
export function needs(p) {
  const sets = (s) => (SET_NEEDS[s] || []);
  if (PEOPLE_TYPES.includes(p.type)) return [...new Set(peopleNeeds(p))];
  switch (p.type) {
    case 'aisle': return ['server-rack'];
    case 'euv': return ['bus-town'];
    case 'campus': return ['hdri-sky-clear', 'tex-concrete', 'tex-asphalt', 'truck-box', 'cars-generic', 'cars-service'];
    case 'ship': return ['hdri-sky-day', 'ship-container'];
    case 'power': return ['hdri-sky-sunset', 'tex-concrete'];
    case 'fab': return p.people ? ['person-cleanroom'] : [];
    case 'hero': case 'chart3d': return [...(CATALOG[p.model]?.lib ? [CATALOG[p.model].lib] : []), ...sets(p.set)];
    default: return [];
  }
}
