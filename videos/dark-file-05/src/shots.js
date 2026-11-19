// DARK FILE 05: GTA 6 LEAKED FROM A HOTEL ROOM (Sept 2022, per Engadget/BBC reporting): the shot list.
// No Rockstar footage, images or logos (Rockstar forbids game footage in monetised videos): the clips are abstract tiles,
// the work chat is a labelled reconstruction, and the hacker stays an unnamed dim silhouette.
// The last line ("...from one hotel room.") ends on the opening frame, so a replay loops without a seam.
import * as THREE from 'three';
import { ctx, setCtx, clamp, lerp, seg, eo, eio, eob, rr } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets3d.js';
import * as K from './core/kit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const NIGHT = { exposure: 1.25, bloom: 0.85, bloomThreshold: 0.55, vignette: 0.6, grain: 0.05, warm: 0 };
const GREY = '#6A6458', MONO = 'FreeMono', SANS = 'Inter', P_RED = '#E4322B';
const HEAD = { title: 'Work chat · #team', sub: 'reconstruction, not the real messages' };

/** 90 abstract "clip" tiles filling a 9×10 grid (n shown), with a red LEAKED stamp (stamp 0..1); never game imagery */
function clipGrid(n, stamp, label = true) {
  const cols = 9, w = 92, h = 64, gx = 8, x0 = 540 - (cols * (w + gx) - gx) / 2, y0 = 470;
  ctx.save(); rr(x0 - 30, y0 - 90, cols * (w + gx) + 52, 10 * (h + gx) + 150, 24); ctx.fillStyle = 'rgba(12,12,16,0.82)'; ctx.fill();
  ctx.font = `700 34px ${MONO}`; ctx.fillStyle = K.P.cream; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`UPLOADING  ${Math.floor(n)}/90 CLIPS`, x0, y0 - 45);
  for (let i = 0; i < 90; i++) {
    const x = x0 + (i % cols) * (w + gx), y = y0 + Math.floor(i / cols) * (h + gx);
    rr(x, y, w, h, 8);
    if (i < n) { const hue = (i * 47) % 360; ctx.fillStyle = `hsl(${hue},${20 + (i * 13) % 25}%,${22 + (i * 7) % 14}%)`; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + w / 2 - 9, y + h / 2 - 12); ctx.lineTo(x + w / 2 + 13, y + h / 2); ctx.lineTo(x + w / 2 - 9, y + h / 2 + 12); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); }
    else { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  if (label) { ctx.font = `600 26px ${SANS}`; ctx.fillStyle = 'rgba(237,234,228,0.55)'; ctx.fillText('illustration, not the leaked footage', x0, y0 + 10 * (h + gx) + 22); }
  if (stamp > 0) { ctx.translate(540, 830); ctx.rotate(-0.12); const s = lerp(1.7, 1, eo(clamp(stamp))); ctx.scale(s, s); ctx.globalAlpha = clamp(stamp * 2);
    rr(-230, -62, 460, 124, 12); ctx.strokeStyle = P_RED; ctx.lineWidth = 12; ctx.stroke(); ctx.font = `700 96px ${MONO}`; ctx.fillStyle = P_RED; ctx.textAlign = 'center'; ctx.fillText('LEAKED', 0, 6); }
  ctx.restore();
}

/** the kit: an unbranded TV stick, a phone and a keyboard, each popping in at its word (k = [stick, phone, keyboard] 0..1) */
function kitItems(k) {
  const item = (x, y, p, drawIt, name) => { if (p <= 0) return; ctx.save(); ctx.translate(x, lerp(y + 60, y, eob(p))); ctx.globalAlpha = clamp(p * 2); drawIt();
    ctx.font = `800 36px ${SANS}`; ctx.fillStyle = K.P.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, 0, 150); ctx.restore(); };
  const a = clamp(k[0] * 3); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; rr(80, 400, 920, 740, 28); ctx.fillStyle = 'rgba(12,12,16,0.88)'; ctx.fill(); ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(228,50,43,0.6)'; ctx.shadowBlur = 30;
  item(540, 560, k[0], () => { rr(-190, -42, 300, 84, 22); ctx.fillStyle = '#1B1C22'; ctx.fill(); rr(110, -26, 90, 52, 8); ctx.fillStyle = '#9AA0AA'; ctx.fill();
    ctx.beginPath(); ctx.arc(-150, 0, 9, 0, Math.PI * 2); ctx.fillStyle = P_RED; ctx.fill(); }, 'TV STICK');
  item(290, 900, k[1], () => { rr(-62, -115, 124, 230, 20); ctx.fillStyle = '#1B1C22'; ctx.fill(); rr(-52, -100, 104, 196, 10); ctx.fillStyle = '#3A1210'; ctx.fill(); }, 'PHONE');
  item(760, 900, k[2], () => { rr(-190, -70, 380, 140, 16); ctx.fillStyle = '#1B1C22'; ctx.fill(); ctx.fillStyle = '#34363F';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) { rr(-172 + c * 31.5, -56 + r * 30, 26, 24, 4); ctx.fill(); } }, 'KEYBOARD');
  ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.1);
  const cam = camera(34);
  const D = SETS.deskNight();
  const CW = SETS.caseWall([0, 1, 2].map((k) => { const c = document.createElement('canvas'); c.width = 360; c.height = 420; const g = c.getContext('2d'), prev = ctx; setCtx(g); g.fillStyle = '#D8CFBA'; g.fillRect(0, 0, 360, 420); g.save(); g.translate(180, 210); g.scale(1.5, 1.5); K.polaroid(0, 0, 1, 0, ['glow', 'dark', 'glow'][k]); g.restore(); setCtx(prev); return c; }));
  const eng = new Human({ face: false }); const wm = SETS.witnessMat(); wm.uniforms.uRim.value.multiplyScalar(0.55); eng.setAllMaterial(wm); D.scene.add(eng.group);   // a dim rim: an anonymous person in the dark
  const seat = (lean = 0, head = [8, 0, 0]) => { eng.group.visible = true; eng.group.position.set(0, 0, -1.22); eng.group.rotation.set(0, Math.PI, 0); eng.hips.position.y = 0.66;
    eng.pose({ hipL: [88, 0, 4], hipR: [88, 0, 4], knL: 88, knR: 88, spine: [10 + lean, 0, 0], head, shL: [55, 0, 10], shR: [55, 0, 10], elL: 50, elR: 50 }); };
  const render = (scene, focusP, extra = {}) => { if (cam.fov !== (extra.fov || 34)) { cam.fov = extra.fov || 34; cam.updateProjectionMatrix(); } E.render(scene, cam, { ...NIGHT, focus: cam.position.distanceTo(focusP), aperture: 0.0012, ...extra }); };
  const hand = (t) => V3(Math.sin(t * 0.9) * 0.008 + Math.sin(t * 2.3) * 0.003, Math.sin(t * 1.3) * 0.006, 0);
  const LAPTOP = V3(0, 0.95, -2.17);
  const desk = (t, o, from, to, k, look = LAPTOP, extra = {}) => { D.update(t, o); cam.position.copy(lerpV(from, to, k).add(hand(t))); cam.lookAt(look); render(D.scene, look, extra); };
  const blurDesk = (t, k) => { seat(); desk(t, { glow: 1 + 0.15 * Math.sin(t * 3) }, V3(0.5, 1.35, -0.5), V3(0.42, 1.3, -0.8), k, LAPTOP, { aperture: 0.012, maxblur: 0.016, exposure: 0.95 }); };
  const wide = (t, k) => { seat(0, [6 + 4 * Math.sin(t * 1.3), 0, 0]); desk(t, { glow: 1 }, V3(2.4, 1.6, 0.9), V3(2.0, 1.5, 0.5), k, V3(0, 0.9, -2.15), { fov: 40, aperture: 0.012, maxblur: 0.016 }); };
  const side = (t, k) => { seat(); desk(t, { glow: 1.2 }, V3(1.05, 1.25, -1.2), V3(0.7, 1.12, -1.55), k, LAPTOP, { fov: 40, exposure: 1.3 }); };
  const caseWallShot = (lt, d, t) => { cam.position.copy(lerpV(V3(0.4, 0.3, 9.5), V3(0.2, 0.2, 7.2), eio(lt / d)).add(hand(t))); cam.lookAt(0, 0.2, 0); render(CW.scene, V3(0, 0.2, 0), { bloom: 0.4 }); };

  // 0 · hook: the 90 clips fill in and get stamped LEAKED (the loop lands here, on an empty grid)
  { const d0 = L(1) - 0.1;
    add({ id: 'S00', at: 0, note: 'blurred hotel desk; 90 clip tiles fill, LEAKED stamp', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d)); blit(); clipGrid(90 * eio(seg(lt, 0.15, d0 - 0.9)), seg(lt, d0 - 0.8, d0 - 0.4));
    } });
    cue(0.15, 'slide', { dur: d0 - 1, gain: 0.3 }); cue(d0 - 0.8, 'slam', { gain: 0.6 }); }

  // 1 · Sept 2022: a British teenager, on bail (wide, soft)
  { const st = cut(1);
    add({ id: 'S01', at: st, note: 'wide room; date types on', draw(lt, d, t, blit) {
      wide(t, eio(lt / d)); blit(); K.dateStamp('SEPT 2022', 'A TEENAGER ON BAIL', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 2 · a hotel for his safety, no internet
  { const st = cut(2), no = Wd('internet', 2) - st;
    add({ id: 'S02', at: st, note: 'side close-up; HOTEL ROOM card, NO INTERNET', draw(lt, d, t, blit) {
      side(t, eio(lt / d)); blit();
      const rows = [['A HOTEL ROOM', 40, GREY, 90], ['for his own safety', 56, K.P.ink, 180]]; if (lt > no - 0.3) rows.push(['NO INTERNET', 78, K.P.redDeep, 290]);
      K.paper(540, 760, 860, 380, -0.02, rows, eob(clamp(lt / 0.35)));
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(st + no - 0.3, 'thud', { gain: 0.5 }); }

  // 3 · but he has a TV stick, a phone and a keyboard
  { const st = cut(3), w = ['stick', 'phone', 'keyboard'].map((x) => Wd(x, 3) - st);
    add({ id: 'S03', at: st, note: 'the three devices pop in on their words', draw(lt, d, t, blit) {
      blurDesk(t, eio(lt / d) * 0.5); blit(); kitItems(w.map((x) => seg(lt, x - 0.2, x + 0.2)));
    } });
    w.forEach((x) => cue(st + x - 0.2, 'pop', { gain: 0.45 })); }

  // 4 · he gets into a Rockstar employee's work chat (reconstruction)
  { const st = cut(4);
    const MSG = [{ who: 'u', text: 'Morning all. New build notes are up.', at: st - 1 }, { who: 'b', text: "Hi everyone. I'm the attacker.", at: st + 0.6 }];
    add({ id: 'S04', at: st, note: 'side close-up; the work chat, an intruder posts', draw(lt, d, t, blit) {
      side(t, 0.6 + 0.4 * eio(lt / d)); blit(); K.chatApp(MSG, t, 1290, 0.12, 50, HEAD);
    } });
    cue(st + 0.6, 'pop', { gain: 0.5 }); }

  // 5 · ninety clips of the unreleased game, then a threat to leak its code
  { const st = cut(5), th = Wd('threatens', 5) - st;
    add({ id: 'S05', at: st, note: 'grid fills to 90; THREAT card on "threatens"', draw(lt, d, t, blit) {
      blurDesk(t, 0.5); blit(); clipGrid(90 * eio(seg(lt, 0, th - 0.2)), 0);
      if (lt > th - 0.2) K.paper(540, 1060, 820, 230, 0.03, [['NEXT, HE THREATENS', 38, GREY, 70], ['to leak the code', 64, K.P.redDeep, 160]], eob(seg(lt, th - 0.2, th + 0.15)));
    } });
    cue(st, 'slide', { dur: th - 0.3, gain: 0.35 }); cue(st + th - 0.2, 'slam', { gain: 0.6 }); }

  // 6 · would you believe a TV stick did this? (wide)
  { const st = cut(6);
    add({ id: 'S06', at: st, note: 'wide room, soft focus', draw(lt, d, t, blit) { wide(t, eio(lt / d)); blit(); } });
    cue(st, 'whoosh', { gain: 0.4 }); }

  // 7 · Rockstar says: $5 million, thousands of staff hours
  { const st = cut(7), hr = Wd('hours', 7) - st;
    add({ id: 'S07', at: st, note: 'case wall; paper card $5,000,000 + staff hours', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit();
      const rows = [['ROCKSTAR SAYS IT COST', 38, GREY, 90], ['$5,000,000', 104, K.P.redDeep, 210]]; if (lt > hr - 0.4) rows.push(['+ thousands of staff hours', 46, K.P.ink, 320]);
      K.paper(540, 780, 880, 400, -0.02, rows, eob(clamp(lt / 0.35)));
    } });
    cue(st, 'pop', { gain: 0.4 }); cue(st + hr - 0.4, 'thud', { gain: 0.5 }); }

  // 8 · 2023: a secure hospital, no end date
  { const st = cut(8);
    add({ id: 'S08', at: st, note: 'case wall; the sentence types on', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('DEC 2023', 'SECURE HOSPITAL. NO END DATE.', clamp(lt / 1.8), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 9 · because he still wanted to go back to hacking (the empty chair, the screen still on)
  { const st = cut(9);
    add({ id: 'S09', at: st, note: 'empty chair, screen glowing alone, slow push', draw(lt, d, t, blit) {
      eng.group.visible = false; desk(t, { glow: 1.2 + 0.15 * Math.sin(t * 2) }, V3(1.3, 1.6, 0.4), V3(0.9, 1.45, -0.2), eio(lt / d), V3(0, 0.8, -1.9), { fov: 40, exposure: 1.15 }); blit();
    } });
    cue(st, 'slide', { dur: 3, gain: 0.4 }); }

  // 10 · today the game is out
  { const st = cut(10);
    add({ id: 'S10', at: st, note: 'case wall; NOV 19 2026 date', draw(lt, d, t, blit) {
      caseWallShot(lt, d, t); blit(); K.dateStamp('NOV 19, 2026', 'THE GAME IS OUT', clamp(lt / 1.4), 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.4 }); }

  // 11 · Dark File 05 is stamped; subscribe for File 06
  { const st = cut(11), five = Wd('five', 11) - st, sub = Wd('subscribe', 11) - st;
    add({ id: 'S11', at: st, note: 'case file slams, FILE 05 stamp, subscribe line types', draw(lt, d, t, blit) {
      cam.position.set(0.1, 0.1, 6.5); cam.lookAt(0, 0.1, 0); render(CW.scene, V3(0, 0, 0), { bloom: 0.4, aperture: 0.01, maxblur: 0.014, exposure: 0.9 }); blit();
      K.caseFile(540, lerp(1500, 900, eob(seg(lt, 0, 0.45))), 1.3, 'DARK FILE 05 · THE LEAK', lt > five ? seg(lt, five, five + 0.25) : 0, -0.04, 'FILE 05');
      K.dateStamp('SUBSCRIBE', 'FILE 06 IS NEXT', lt > sub ? seg(lt, sub, sub + 1.0) : 0, 80, 300);
    } });
    cue(st, 'whoosh', { gain: 0.6 }); cue(st + 0.4, 'thud', { gain: 0.5 }); cue(st + five, 'slam'); }

  // 12 · "...came from one hotel room.": the opening framing, the empty grid about to fill
  { const st = cut(12);
    add({ id: 'S12', at: st, note: 'loop shot: same framing as S00, empty grid', draw(lt, d, t, blit) {
      blurDesk(t, 0); blit(); clipGrid(0, 0);
    } });
    cue(st, 'slide', { dur: 1.2, gain: 0.3 }); }

  return { shots: S, cues: CUES };
}
