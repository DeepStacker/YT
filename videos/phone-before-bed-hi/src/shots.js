// WHAT HAPPENS TO YOUR BRAIN IF YOU SCROLL IN BED? : the shot list (Deep Dive 3D).
// A shot: { id, at, note, draw(lt, d, t, blit) } : render the 3D frame with E.render(...), call blit() to put it on the
// 2D canvas, then draw 2D overlays. The camera moves in EVERY shot. cut(i) = just before line i, Wd('word', i) = that word.
// Worlds: (A) the moonlit bedroom (morning in shot 10) · (B) the x-ray stage, head insides from bedtime.js.
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd, tr } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human, FACE, mixFace } from './core/human.js';
import * as SETS from './core/sets.js';
import { bedroom, BED, phone, holdPhone, beam, xrayHead, headPoint, PINEAL } from './core/bedtime.js';
import { label, pill } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const W = 1080, H = 1920;
function screen(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
// a feed that swipes up one card every `every` s (quick ease, then a pause to "watch")
const swipe = (lt, every = 1.1, dur = 0.28) => { const n = Math.floor(lt / every); return n + eio(clamp((lt - n * every) / dur)); };

/** 2D wall clock: hours as a float (22.5 = 10:30 pm) */
function clock(x, y, r, hours, sc = 1) {
  if (sc <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(12,14,20,0.85)'; ctx.beginPath(); ctx.arc(0, 0, r + 18, 0, 7); ctx.fill();
  ctx.fillStyle = '#F4F1EA'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#1A1C22'; for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * Math.PI / 6); ctx.fillRect(-4, -r + 10, 8, i % 3 ? 16 : 28); ctx.restore(); }
  const hand = (a, len, w, col) => { ctx.save(); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-w / 2, -len, w, len + 14, w / 2); ctx.fill(); ctx.restore(); };
  hand((hours % 12) / 12 * Math.PI * 2, r * 0.55, 16, '#1A1C22'); hand((hours % 1) * Math.PI * 2, r * 0.82, 10, '#D62839');
  ctx.fillStyle = '#1A1C22'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = camera(30);
  const BLOOK = { aperture: 0.004, maxblur: 0.012, bloom: 0.55, bloomThreshold: 0.55, vignette: 0.5, exposure: 1.15 };
  const XLOOK = { aperture: 0.0015, bloom: 0.6, bloomThreshold: 0.4, vignette: 0.45 };

  // ── the world ──────────────────────────────────────────────────────────
  const B = bedroom(E), hero = new Human({ shirt: '#7A6FB8', pants: '#7A6FB8' });
  hero.group.position.set(BED.hips[0], 0, BED.hips[2]); B.scene.add(hero.group);
  const P = phone(B.scene, 0.07), ray = beam(B.scene);
  const X = SETS.xrayStage(E), xh = new Human({}), xmat = SETS.xrayMaterial('#4FD1E8', 0.6); xh.setAllMaterial(xmat);
  const I = SETS.insides(); xh.spine.add(I.group); const XH = xrayHead(xh); X.scene.add(xh.group);
  const XP = phone(X.scene, 0.015), xray = beam(X.scene);
  const CYAN = new THREE.Color('#4FD1E8');
  // poses: sitting up in bed, phone in the right hand in front of the chest, looking down at it
  const HOLD = { shR: [28, -10, 12], elR: 92, shL: [12, 0, 12], elL: 60 };
  const sitBed = (h, q = {}) => { h.pose({ hipL: [86, 0, 3], hipR: [86, 0, 3], knL: 4, knR: 4, spine: [-6, 0, 0], head: [16, 0, 0], look: [0, 10], ...HOLD, ...q }); h.hips.position.y = BED.hips[1]; h.group.updateMatrixWorld(true); };
  const stand = (h, q = {}) => { h.pose({ head: [14, 0, 0], look: [0, 10], ...HOLD, ...q }); h.hips.position.y = 0.93; h.group.updateMatrixWorld(true); };
  const face = (h) => headPoint(h, [0, 0.12, 0.09]);
  const reset = () => { B.morning(0); P.group.visible = true; ray.set(V3(), V3(0, 1, 0), 0); xray.set(V3(), V3(0, 1, 0), 0); xmat.uniforms.uCol.value.copy(CYAN); XH.set({}); };
  const bedRender = (focusAt, extra = {}) => E.render(B.scene, cam, { ...BLOOK, focus: cam.position.distanceTo(focusAt), ...extra });
  const xRender = (focusAt, extra = {}) => E.render(X.scene, cam, { ...XLOOK, focus: cam.position.distanceTo(focusAt), ...extra });
  const HEAD = () => headPoint(xh, [0, 0.15, 0.02]);

  // 1 · HOOK: sitting up in bed in the dark, face lit by the phone, scrolling (push in on the face)
  { const st = cut(0);
    add({ id: 'S01', at: st, note: 'dark bedroom, face lit blue by the phone, scrolling', draw(lt, d, t, blit) {
      reset(); sitBed(hero, { head: [16, -3 + Math.sin(lt * 0.8) * 2, 0] }); holdPhone(hero, P, face(hero)); P.setFeed(swipe(lt));
      const F = face(hero); cam.position.copy(lerpV(V3(0.85, 1.25, 0.15), V3(0.42, 1.2, -0.72), eio(lt / d))); cam.lookAt(F.x, F.y - 0.12, F.z); bedRender(F); blit();
    } });
    for (let k = 0; k * 1.1 < cut(1) - st; k++) cue(st + k * 1.1, 'zip', { gain: 0.35 }); }

  // 2 · as it gets dark, the brain starts making melatonin (x-ray head, the pineal gland lights up, specks drift out)
  { const st = cut(1), mel = Wd('melatonin', 1) - st;
    add({ id: 'S02', at: st, note: 'x-ray head: pineal glows, melatonin specks drift out', draw(lt, d, t, blit) {
      reset(); stand(xh, { head: [4, -12, 0] }); XP.group.visible = false; const on = seg(lt, mel - 0.6, mel + 0.4);
      XH.set({ t: lt, mel: on, pinealGlow: 0.3 + 1.5 * on });
      const Hp = HEAD(); cam.position.copy(lerpV(V3(0.8, 1.86, 1.2), V3(0.55, 1.8, 0.9), eio(lt / d))); cam.lookAt(Hp); xRender(Hp, { exposure: lerp(0.6, 1, seg(lt, 0, 0.8)) }); blit();
      label(tr('MELATONIN'), 300, 560, ...screen(headPoint(xh, PINEAL), cam), eob(seg(lt, mel, mel + 0.3)));
    } });
    cue(st, 'whoosh'); cue(st + mel, 'sparkle', { gain: 0.7 }); }

  // 3 · the sleep hormone: back in bed, eyelids getting heavy, a slow nod
  { const st = cut(2);
    add({ id: 'S03', at: st, note: 'bed: eyelids heavy, slow nod, SLEEP HORMONE pill', draw(lt, d, t, blit) {
      reset(); const k = eio(seg(lt, 0.2, d * 0.8)), nod = Math.max(0, Math.sin((lt - 1.2) * 2.2)) * k;
      sitBed(hero, { ...mixFace(FACE.neutral, FACE.sleepy, k), lid: lerp(0, 0.62, k), mouth: 0.35 * Math.max(0, Math.sin((lt - 0.6) * 1.8)) * k, head: [16 + 9 * nod, 0, 3 * k], spine: [-6 + 3 * nod, 0, 0] });   // drowsy, a small yawn holdPhone(hero, P, face(hero)); P.setFeed(1.0);
      const F = face(hero); cam.position.copy(lerpV(V3(-0.55, 1.35, -0.55), V3(-0.4, 1.3, -0.82), eio(lt / d))); cam.lookAt(F.x, F.y - 0.08, F.z); bedRender(F); blit();
      pill(tr('SLEEP HORMONE'), 540, 330, eob(seg(lt, 0.2, 0.45)), '#C7A4FF');
    } });
    cue(st, 'whoosh'); cue(st + 0.2, 'pop', { gain: 0.5 }); }

  // 4 · the screen blasts out blue light (side view: a beam from phone to face)
  { const st = cut(3), blue = Wd('blue', 3) - st;
    add({ id: 'S04', at: st, note: 'side view: blue beam from the screen into the eyes', draw(lt, d, t, blit) {
      reset(); sitBed(hero); holdPhone(hero, P, face(hero)); P.setFeed(swipe(lt + 3));
      const F = face(hero), eyes = headPoint(hero, [0, 0.124, 0.1]); ray.set(P.group.position, eyes, 0.14 * eo(seg(lt, blue - 0.15, blue + 0.3)) * (0.85 + 0.15 * Math.sin(lt * 9)));
      const mid = P.group.position.clone().lerp(F, 0.5); cam.position.copy(lerpV(V3(1.85, 1.42, -1.15), V3(1.6, 1.4, -1.3), eio(lt / d))); cam.lookAt(mid); bedRender(mid); blit();
      pill(tr('BLUE LIGHT'), 540, 330, eob(seg(lt, blue, blue + 0.25)), '#6FB2FF');
    } });
    cue(st, 'whoosh'); cue(st + blue, 'sizzle', { dur: 1.2, gain: 0.5 }); }

  // 5 · cells in the eyes read it as daytime (x-ray: beam into the eye, retinas light up, a signal runs to the brain)
  { const st = cut(4), cells = Wd('cells', 4) - st, day = Wd('daytime', 4) - st;
    add({ id: 'S05', at: st, note: 'x-ray eye: retinas glow, signal runs to the brain, DAYTIME?', draw(lt, d, t, blit) {
      reset(); stand(xh); holdPhone(xh, XP, headPoint(xh, [0, 0.12, 0.09])); XP.setFeed(4);
      const eyes = headPoint(xh, [0, 0.124, 0.1]); xray.set(XP.group.position, eyes, 0.2);
      const r = seg(lt, cells - 0.2, cells + 0.4); XH.set({ t: lt, mel: 0.6, retina: 0.3 + 2.2 * r, signal: lt > cells ? ((lt - cells) * 0.9) % 1 : -1 });
      const Hp = headPoint(xh, [0, 0.13, 0.04]); cam.position.copy(lerpV(V3(0.6, 1.72, 0.7), V3(0.42, 1.7, 0.55), eio(lt / d))); cam.lookAt(Hp); xRender(Hp, { aperture: 0.002 }); blit();
      label(tr('LIGHT SENSORS'), 300, 1150, ...screen(headPoint(xh, [0.041, 0.124, 0.075]), cam), eob(seg(lt, cells, cells + 0.3)));
      pill(tr('DAYTIME?'), 540, 330, eob(seg(lt, day, day + 0.25)), '#FFD43B');
    } });
    cue(st, 'whoosh'); cue(st + cells, 'sparkle', { gain: 0.5 }); cue(st + day, 'pop'); }

  // 6 · the brain hits the brakes on melatonin (specks freeze and fade, the gland turns red)
  { const st = cut(5), brake = Wd('brakes', 5) - st;
    add({ id: 'S06', at: st, note: 'x-ray head: melatonin freezes and fades, pineal goes red', draw(lt, d, t, blit) {
      reset(); stand(xh, { head: [6, 10, 0] }); XP.group.visible = false; const k = eo(seg(lt, brake - 0.15, brake + 0.5));
      XH.set({ t: 0.9 + Math.min(lt, brake) + (lt > brake ? (lt - brake) * 0.1 : 0), mel: 1, flow: 1, fade: k, pinealCol: k > 0.3 ? '#FF4A4A' : '#A57CFF', pinealGlow: 1.4 });
      const Hp = HEAD(); cam.position.copy(lerpV(V3(-0.75, 1.85, 1.1), V3(-0.55, 1.8, 0.85), eio(lt / d))); cam.lookAt(Hp); xRender(Hp); blit();
      pill(tr('MELATONIN ↓'), 540, 330, eob(seg(lt, brake, brake + 0.25)), '#FF5A5A');
    } });
    cue(st, 'whoosh'); cue(st + brake, 'thud', { gain: 0.6 }); }

  // 7 · in one study it kicked in about an hour and a half late (wide bedroom orbit, a clock spins forward)
  { const st = cut(6), kick = Wd('kicked', 6) - st, late = Wd('late', 6) - st;
    add({ id: 'S07', at: st, note: 'wide bed orbit, clock spins 10:30 to midnight, +1.5 HOURS', draw(lt, d, t, blit) {
      reset(); sitBed(hero); holdPhone(hero, P, face(hero)); P.setFeed(swipe(lt + 6, 0.9));
      const a = lerp(0.55, 0.15, eio(lt / d)), C0 = V3(0, 0.95, -1.3); cam.position.set(Math.sin(a) * 2.9, 1.5, -1.3 + Math.cos(a) * 2.9); cam.lookAt(C0.x, C0.y + 0.25, C0.z); bedRender(C0); blit();
      const h = 22.5 + 1.5 * eio(seg(lt, kick, late + 0.2)); clock(540, 330, 120, h, eob(seg(lt, 0, 0.3)));
      pill(tr('+1.5 HOURS'), 540, 560, eob(seg(lt, late, late + 0.25)), '#FF8A8A');
    } });
    cue(st, 'whoosh'); for (let k = 0; k < 6; k++) cue(st + kick + k * (late - kick) / 6, 'tock', { gain: 0.6 }); cue(st + late, 'pop'); }

  // 8 · every new video feeds the brain (POV over the shoulder onto the screen) …
  const brainAt = Wd('brain', 7) - 0.08;
  { const st = cut(7);
    add({ id: 'S08', at: st, note: 'over-the-shoulder: feed swiping fast', draw(lt, d, t, blit) {
      reset(); sitBed(hero); holdPhone(hero, P, face(hero)); P.setFeed(swipe(lt + 9, 0.55, 0.2));
      const F = face(hero), Pp = P.group.position; cam.position.copy(lerpV(V3(0.24, 1.42, -1.42), V3(0.16, 1.36, -1.3), eio(lt / d))); cam.lookAt(Pp); bedRender(Pp, { aperture: 0.006 }); blit();
    } });
    for (let k = 0; st + k * 0.55 < brainAt; k++) cue(st + k * 0.55, 'zip', { gain: 0.4 }); }
  // … and the brain flashes with every swipe
  { const st = brainAt, end = cut(8);
    add({ id: 'S08b', at: st, note: 'x-ray brain flashes on each swipe', draw(lt, d, t, blit) {
      reset(); stand(xh, { head: [12, 0, 0] }); holdPhone(xh, XP, headPoint(xh, [0, 0.12, 0.09])); XP.setFeed(swipe(lt + 12, 0.55, 0.2));
      const fl = Math.exp(-((lt % 0.55)) * 7); XH.set({ t: lt, brainGlow: 0.3 + 0.55 * fl });
      const Hp = HEAD(); cam.position.copy(lerpV(V3(0.25, 2.05, 1.0), V3(0.15, 1.98, 0.8), eio(lt / d))); cam.lookAt(Hp); xRender(Hp, { bloom: 0.6 }); blit();
      pill(tr('NEW!'), 540, 330, 0.85 + 0.25 * fl, '#FFD43B');
    } });
    for (let k = 0; st + k * 0.55 < end; k++) cue(st + k * 0.55, 'pop', { gain: 0.45 }); }

  // 9 · wide awake when it should be winding down (front x-ray head, brain blazing, no melatonin)
  { const st = cut(8), wide = Wd('wide', 8) - st;
    add({ id: 'S09', at: st, note: 'front x-ray head: brain blazing, WIDE AWAKE', draw(lt, d, t, blit) {
      reset(); stand(xh, { head: [2, 0, 0], look: [0, 0] }); XP.group.visible = false;
      XH.set({ t: lt, brainGlow: 0.7 + 0.15 * Math.sin(lt * 13), pinealCol: '#FF4A4A', pinealGlow: 0.6 });
      xmat.uniforms.uCol.value.copy(CYAN).lerp(new THREE.Color('#FFE680'), 0.25 * seg(lt, wide, wide + 0.4));
      const Hp = HEAD(); cam.position.copy(lerpV(V3(0, 1.74, 1.25), V3(0, 1.73, 0.95), eio(lt / d))); cam.position.x += Math.sin(lt * 30) * 0.002; cam.lookAt(Hp); xRender(Hp, { bloom: 0.65 }); blit();
      pill(tr('WIDE AWAKE'), 540, 330, eob(seg(lt, wide, wide + 0.25)), '#FFD43B');
    } });
    cue(st, 'whoosh'); cue(st + wide, 'alarm', { dur: 1.2, gain: 0.45 }); }

  // 10 · later, lighter, groggy: morning sun, slumped and squinting
  { const st = cut(9), w = ['later', 'lighter', 'groggy'].map((x) => Wd(x, 9) - st);
    add({ id: 'S10', at: st, note: 'morning: groggy, three pills pop in on their words', draw(lt, d, t, blit) {
      reset(); B.morning(1); P.group.visible = false; const sway = Math.sin(lt * 1.6);
      sitBed(hero, { ...mixFace(FACE.sleepy, FACE.angry, 0.3), head: [22 + 4 * sway, 6 * sway, 6], spine: [6, 0, 3], lid: 0.55 + 0.1 * Math.sin(lt * 0.9), look: [0, 6], shR: [10, 0, 10], elR: 30, shL: [10, 0, 10], elL: 30 });
      const F = face(hero); cam.position.copy(lerpV(V3(0.95, 1.45, 0.55), V3(0.75, 1.42, 0.2), eio(lt / d))); cam.lookAt(F.x, F.y - 0.06, F.z); bedRender(F, { exposure: 1.0, bloom: 0.35, bloomThreshold: 0.75 }); blit();
      ['SLEEP LATER', 'SLEEP LIGHTER', 'GROGGY'].forEach((s, i) => pill(tr(s), 540, 190 + i * 120, eob(seg(lt, w[i], w[i] + 0.25)), ['#FF8A8A', '#FFB347', '#FFD43B'][i], 'rgba(12,14,20,0.8)', 54));
    } });
    cue(st, 'whoosh'); w.forEach((x) => cue(st + x, 'pop', { gain: 0.6 })); }

  // 11 · the phone goes to bed first: face-down on the duvet, screen off, eyes close
  { const st = cut(10), ph = Wd('phone', 10) - st, bed = Wd('bed', 10) - st;
    const DOWN = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI / 2);   // face-down on the duvet
    add({ id: 'S11', at: st, note: 'phone goes face-down on the duvet, eyes close', draw(lt, d, t, blit) {
      reset(); const k = eio(seg(lt, ph - 0.1, ph + 0.7)), z = eio(seg(lt, bed, d));
      sitBed(hero, { shR: [lerp(28, 38, k), lerp(-10, -4, k), lerp(12, 8, k)], elR: lerp(92, 12, k), head: [lerp(16, 4, k), 0, 0], ...mixFace(FACE.neutral, FACE.happy, 0.5 * z), lid: lerp(0.1, 1, z), look: [0, 0] });   // content as the eyes close
      holdPhone(hero, P, face(hero)); P.group.quaternion.slerp(DOWN, k);   // the hand carries it down and lays it flat
      P.setFeed(swipe(2), 1 - seg(lt, ph + 0.5, ph + 0.8));
      const F = face(hero), C0 = V3(0.2, 0.82, -1.15); cam.position.copy(lerpV(V3(3.0, 1.5, -0.55), V3(2.7, 1.42, -0.75), eio(lt / d))); cam.lookAt(C0); bedRender(F, { exposure: lerp(1.15, 1.0, z), focus: cam.position.distanceTo(F) - 0.2 }); blit();
    } });
    cue(st, 'whoosh'); cue(st + ph + 0.7, 'thud', { gain: 0.4 }); }

  return { shots: S, cues: CUES };
}
