// "Why your next phone costs $100 more" (2026-11-21, the approved map-to-street look applied to a money story): a phone
// store's display table, the price on the screen jumping; behind the phone, the camera crossed out and the memory chip
// glowing through the back; a gaming memory kit whose price tag swaps $150 for $350; the memory streaming into an AI
// data centre; a 12-high memory stack building die by die; SK hynix's real module photo stamped sold out; back at the
// store, the spec sheet and the cheapest phone's crash; a memory factory going up beside a tower crane; and, until it
// opens, the memory leaving the store while your price tag drops in. Every event is keyed to its spoken word (Wd).
import * as THREE from 'three';
import { phone, ramStick, hbmStack, aiPackage, priceTag, roundedBox, canvasTex, MAT } from './core/models.js';
import { fit } from './core/library.js';
import { vehicles } from './core/city.js';
import { studio, spot, V, clamp, lerp, ease, W, H } from './core/stage.js';
import { T, Wd, L } from './core/timing.js';
import { card, text, chip, subscribe } from './core/ui2d.js';

const smooth = (a, b, t) => ease(clamp((t - a) / Math.max(1e-3, b - a)));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const RED = '#E4473B', GREEN = '#1E9E5A', BLUE = '#3A7BD5', INK = '#14161B', YELLOW = '#FFD23F';

/** a camera that moves through keys [time, { p, l, fov }] with eased blends */
function rig(keys) {
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.01, 2000), look = new THREE.Vector3();
  cam.go = (t) => { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
    const [ta, A] = keys[i], [tb, B] = keys[i + 1], k = smooth(ta, tb, t);
    cam.position.copy(A.p).lerp(B.p, k); look.copy(A.l).lerp(B.l, k); cam.fov = lerp(A.fov || 34, B.fov || 34, k); cam.updateProjectionMatrix(); cam.lookAt(look);
    return cam.position.distanceTo(look); };
  return cam;
}
const proj = (cam, p) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
const look = (focus, o = {}) => ({ focus, aperture: 0.00004, maxblur: 0.004, bloom: 0.14, bloomThreshold: 0.95, exposure: 1.0, sharpen: 0.35, ...o });

// ---------- the phone store: a white display table, six phones on stands, price plaques ----------
function plaque(draw) {   // a small card lying tilted on the table in front of a phone; draw(ctx, w, h) paints it
  const tex = canvasTex(512, 256, draw), m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })   /* matte: a glossy card washed out under the store lights */);
  m.rotation.x = -1.1; m.position.y = 0.16; m.receiveShadow = true; m.userData.tex = tex; return m;
}
const plaqueText = (price, sub, color = INK) => (x, w, h) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); x.fillStyle = '#8A94A8'; x.font = '700 40px Inter'; x.textAlign = 'center'; x.fillText(sub, w / 2, 78); x.fillStyle = color; x.font = '900 104px Inter'; x.fillText(price, w / 2, 200); };
const PHONES = [['$1,099', '512 GB'], ['$949', '256 GB'], ['$899', '256 GB'], ['$699', '128 GB'], ['$449', '128 GB'], ['$99', '64 GB']];   // the hero is #2; #5 the cheapest

function store(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.55;
  scene.background = new THREE.Color('#E9ECF1'); scene.fog = new THREE.Fog('#E9ECF1', 9, 26);
  const top = new THREE.Mesh(new THREE.BoxGeometry(11, 0.3, 3.4), new THREE.MeshPhysicalMaterial({ color: '#F7F7F5', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15 }));
  top.position.set(0.7, -0.15, 0); top.receiveShadow = top.castShadow = true; scene.add(top);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#C9CDD3', roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -3; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshStandardMaterial({ color: '#DCE0E6', roughness: 0.9 })); wall.position.set(0, 4, -6); scene.add(wall);
  for (let i = -3; i <= 4; i++) { const lp = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })); lp.position.set(i * 3.2, 4, -5.95); scene.add(lp); }   // glowing wall panels, out of focus
  spot(scene, '#FFF6EA', 60, V(-2, 6, 5), V(0.5, 0.6, 0), { shadow: true, angle: 0.55 }); spot(scene, '#EAF2FF', 25, V(5, 5, -3), V(1, 0.8, 0), { angle: 0.6 });
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B8BCC4', 1.1));
  const phones = [], plaques = [];
  PHONES.forEach(([price, gb], i) => {
    const x = (i - 2) * 1.4, hero = i === 2;
    const p = phone(hero ? { draw: heroScreen } : {}); p.position.set(x, 0.92, -0.1); p.rotation.x = -0.16; scene.add(p);
    const stand = roundedBox(0.5, 0.5, 0.2, 0.05, new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transmission: 0.9, roughness: 0.05, thickness: 0.2 }), 0.01); stand.rotation.x = -Math.PI / 2; stand.position.set(x, 0.1, -0.05); scene.add(stand);
    const pl = plaque(plaqueText(price, gb, i === 5 ? '#B3261E' : INK)); pl.position.set(x, 0.16, 0.85); scene.add(pl);
    phones.push(p); plaques.push(pl);
  });
  // the hero phone's back: a camera bump, and inside (seen once the back turns to glass) the board and its memory chip
  const hero = phones[2], bump = new THREE.Group();
  const bumpBase = roundedBox(0.32, 0.32, 0.03, 0.07, new THREE.MeshPhysicalMaterial({ color: '#2A2F38', metalness: 0.6, roughness: 0.25, clearcoat: 1 }), 0.006); bump.add(bumpBase);
  for (const [lx, ly] of [[-0.07, 0.07], [0.07, 0.07], [-0.07, -0.07]]) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 40), MAT.chrome()), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.032, 40), new THREE.MeshPhysicalMaterial({ color: '#05070A', roughness: 0.02, clearcoat: 1 }));
    for (const m of [ring, glass]) { m.rotation.x = Math.PI / 2; m.position.set(lx, ly, -0.02); bump.add(m); } }
  bump.position.set(0.18, 0.55, -0.06); hero.add(bump);
  const inside = new THREE.Group(); inside.position.z = -0.015; hero.add(inside);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.012), MAT.pcb()); board.position.set(0, 0.38, 0); inside.add(board);
  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, 0.03), new THREE.MeshPhysicalMaterial({ color: '#3A3E46', metalness: 0.5, roughness: 0.4 })); battery.position.set(0, -0.45, 0); inside.add(battery);
  const soc = roundedBox(0.16, 0.16, 0.02, 0.015, new THREE.MeshPhysicalMaterial({ color: '#B9BEC6', metalness: 0.9, roughness: 0.3 }), 0.003); soc.position.set(-0.1, 0.42, -0.012); inside.add(soc);
  const memM = new THREE.MeshStandardMaterial({ color: '#0E1014', emissive: '#35D0FF', emissiveIntensity: 0 }), mem = roundedBox(0.2, 0.13, 0.02, 0.012, memM, 0.003); mem.position.set(-0.02, 0.1, -0.012); inside.add(mem);
  const backs = [hero.children[0], hero.children[1]];   // the frame and the back glass of models.js phone(): they turn to see-through glass
  backs.forEach((m) => { m.material = m.material.clone(); m.material.transparent = true; m.material.depthWrite = false; });
  // the memory leaving the store at the end: small memory sticks lifting off the table and flying away to the right
  const sticks = Array.from({ length: 14 }, (_, i) => { const s = ramStick({ spreader: false }); s.scale.setScalar(0.2); s.userData.i = i; scene.add(s); return s; });
  // the "+$100" tag that drops onto your phone
  const tag = priceTag('+$100', RED); tag.scale.setScalar(0.9); scene.add(tag);
  return { scene, phones, hero, bump, mem, memM, backs, inside, sticks, tag };
}

// the hero phone's screen: a store product page; the price jumps by $100; later the spec sheet with memory highlighted
let SCREEN = () => 'price';
function heroScreen(c, w, h, tt) {
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); const s = SCREEN(tt);
  c.fillStyle = '#F1F3F5'; c.fillRect(0, 0, w, 120); c.fillStyle = '#202124'; c.font = '800 34px Inter'; c.textAlign = 'left'; c.fillText('‹  Store', 30, 84);
  const pic = c.createLinearGradient(0, 160, 0, 560); pic.addColorStop(0, '#DDE3EA'); pic.addColorStop(1, '#C3CBD6'); c.fillStyle = pic; c.beginPath(); c.roundRect(40, 150, w - 80, 400, 30); c.fill();
  c.fillStyle = '#2B3038'; c.beginPath(); c.roundRect(w / 2 - 80, 190, 160, 320, 26); c.fill(); c.fillStyle = '#4A5260'; c.beginPath(); c.roundRect(w / 2 - 70, 200, 140, 300, 20); c.fill();
  c.fillStyle = '#202124'; c.font = '800 46px Inter'; c.fillText('New Phone 256 GB', 40, 630);
  if (s.page === 'price') {
    const k = s.k;   // 0: the old price; 1: the new one
    c.font = '900 120px Inter'; c.fillStyle = k > 0.5 ? '#B0B5BC' : '#202124'; c.fillText('$799', 40, 790);
    if (k > 0.5) { const wv = c.measureText('$799').width; c.strokeStyle = RED; c.lineWidth = 9; c.beginPath(); c.moveTo(34, 752); c.lineTo(34 + (wv + 12) * clamp((k - 0.5) * 4), 752); c.stroke();
      c.globalAlpha = clamp((k - 0.6) * 3); c.fillStyle = RED; c.font = '900 150px Inter'; c.fillText('$899', 40, 960); c.globalAlpha = 1; }
    c.fillStyle = '#1A73E8'; c.beginPath(); c.roundRect(40, 1010, w - 80, 100, 50); c.fill(); c.fillStyle = '#FFFFFF'; c.font = '800 44px Inter'; c.textAlign = 'center'; c.fillText('Add to cart', w / 2, 1076);
  } else {
    const rows = [['Memory (RAM)', '8 GB', s.mem], ['Storage', '256 GB', 0], ['Camera', '50 MP', 0], ['Price', '$899', s.price]];
    rows.forEach(([a, b, hi], i) => { const y = 700 + i * 110; if (hi > 0) { c.globalAlpha = hi; c.fillStyle = i === 0 ? '#FFF3C4' : '#FDE2E0'; c.beginPath(); c.roundRect(24, y - 70, w - 48, 96, 20); c.fill(); c.globalAlpha = 1; }
      c.textAlign = 'left'; c.fillStyle = '#5F6368'; c.font = '700 38px Inter'; c.fillText(a, 44, y); c.textAlign = 'right'; c.fillStyle = '#202124'; c.font = '900 44px Inter'; c.fillText(b, w - 44, y); });
  }
}

// ---------- the AI data centre: two rows of real server racks, blue light, blinking lights ----------
async function dataCentre(E) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; studio(scene, { floor: '#0C1018', fog: '#060A12', near: 5, far: 20 }); scene.environmentIntensity = 0.3;
  const leds = [];
  for (const side of [-1, 1]) for (let j = 0; j < 11; j++) {
    const r = await fit('server-rack', 2.1); r.position.set(side * 1.5, 0, 1.5 - j * 0.78); r.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(r);
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: k % 3 ? '#3BD1FF' : '#5BFF9B', toneMapped: false }));
      m.position.set(side * (1.5 - 0.31), 0.5 + hash(j * 13 + k + side) * 1.3, 1.5 - j * 0.78 + (hash(k * 7 + j) - 0.5) * 0.45); m.userData.ph = hash(j * 31 + k * 3 + side * 5); scene.add(m); leds.push(m); }
  }
  for (const x of [-0.55, 0.55]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 12), new THREE.MeshBasicMaterial({ color: '#CFE6FF', toneMapped: false })); strip.position.set(x, 2.9, -3); scene.add(strip); }
  spot(scene, '#9CC8FF', 70, V(0, 4, 2), V(0, 0, -3), { shadow: true, angle: 0.7 }); for (const z of [-2, -6]) spot(scene, '#BFD9FF', 45, V(0, 3.2, z), V(0, 0, z - 1), { angle: 0.9 }); scene.add(new THREE.HemisphereLight('#8FAEDF', '#141A26', 1.3));
  const sticks = Array.from({ length: 36 }, (_, i) => { const s = ramStick({ spreader: false }); s.scale.setScalar(0.16); s.userData.i = i; scene.add(s); return s; });
  const tick = (tt) => leds.forEach((m) => { m.visible = ((tt * 2.3 + m.userData.ph * 7) % 1) > 0.25; });
  return { scene, sticks, tick };
}

export async function buildShots(script, E) {
  const S = script, photo = (S.photos || [])[0] || {}, img = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `data/photos/${photo.file}`; });
  const t = { hundred: Wd('hundred', 0), raised: Wd('raised', 1), camera: Wd('camera', 1), not: Wd('not', 1), memory: Wd('memory', 2), end: Wd('end', 2), cheaper: Wd('cheaper', 2),
    kit: Wd('kit', 3), fifty: Wd('fifty', 3), three: Wd('three', 4), go: Wd('go', 5), ai: Wd('AI', 5), towers: Wd('towers', 6), twelve: Wd('twelve', 6), stacked: Wd('stacked', 6),
    hynix: Wd('hynix', 7), sold: Wd('sold', 7), through: Wd('through', 7), memSize: Wd('memory', 8), price: Wd('price', 8), cheapest: Wd('cheapest', 9), sales: Wd('Sales', 9), fell: Wd('fell', 9), sixty: Wd('sixty', 9),
    factories: Wd('factories', 10), late: Wd('late', 10), first: Wd('first', 11), pay: Wd('pay', 11), sub: Wd('Subscribe', 12), wait: Wd('wait', 12), buy: Wd('buy', 12), dur: T.dur };
  const at = [0, L(3) - 0.1, L(5) - 0.1, L(6) - 0.1, L(7) - 0.1, L(8) - 0.1, L(10) - 0.1, L(11) - 0.1];
  const st = store(E), dc = await dataCentre(E);
  SCREEN = (tt) => tt < at[5] ? { page: 'price', k: smooth(t.hundred - 0.1, t.hundred + 0.7, tt) } : tt < at[7] ? { page: 'spec', mem: smooth(t.memSize - 0.1, t.memSize + 0.3, tt), price: smooth(t.price - 0.1, t.price + 0.3, tt) } : { page: 'price', k: 1 };
  const shots = [];

  // 1 · the store (lines 0-2): the price jumps; not the camera; the memory glows through the back
  {
    const cam = rig([[0, { p: V(0.15, 1.2, 4.4), l: V(0, 1.05, 0), fov: 30 }], [t.raised - 0.2, { p: V(0.05, 1.12, 3.7), l: V(0, 1.02, 0), fov: 30 }],
      [t.raised + 0.8, { p: V(1.8, 1.9, 5.4), l: V(0.6, 0.75, 0), fov: 34 }], [t.camera - 0.7, { p: V(1.4, 1.7, 4.6), l: V(0.5, 0.8, 0), fov: 34 }],
      [t.camera + 0.2, { p: V(-1.2, 1.7, -3.4), l: V(0, 1.15, -0.1), fov: 32 }], [t.memory - 0.1, { p: V(-0.9, 1.6, -3.2), l: V(0, 1.12, -0.1), fov: 32 }],
      [t.memory + 0.6, { p: V(-0.35, 1.45, -2.7), l: V(0.05, 1.2, -0.1), fov: 32 }], [at[1], { p: V(-0.3, 1.42, -2.6), l: V(0.05, 1.2, -0.1), fov: 32 }]]);
    shots.push({ at: 0, id: 'store', note: 'the price jumps; the memory glows through the back', scene: st.scene, cam,
      update(lt, tt) { const xr = smooth(t.memory - 0.1, t.memory + 0.6, tt); st.backs.forEach((m) => { m.material.opacity = 1 - 0.85 * xr; }); st.inside.visible = xr > 0.01; st.memM.emissiveIntensity = 3 * smooth(t.memory, t.memory + 0.5, tt) * (0.85 + 0.15 * Math.sin(tt * 6));
        st.phones.forEach((p) => p.userData.animate && p.userData.animate(tt)); st.sticks.forEach((s) => (s.visible = false)); st.tag.visible = false; return look(cam.go(tt), { aperture: 0.00006 }); },
      overlay(ctx, lt, d, tt) {
        chip(ctx, 540, 300, '+$100', RED, smooth(t.hundred + 0.3, t.hundred + 0.6, tt) * (1 - smooth(t.raised - 0.3, t.raised, tt)));
        chip(ctx, 540, 300, 'GALAXY S26 (US): ABOUT +$100 · BLOOMBERG', INK, smooth(t.raised - 0.1, t.raised + 0.3, tt) * (1 - smooth(t.camera - 0.8, t.camera - 0.4, tt)));
        const x = smooth(t.not - 0.05, t.not + 0.25, tt) * (1 - smooth(t.memory - 0.3, t.memory, tt));   // the camera crossed out
        if (x > 0) { const [cx, cy] = proj(cam, st.bump.getWorldPosition(new THREE.Vector3())); ctx.save(); ctx.globalAlpha = x; ctx.strokeStyle = RED; ctx.lineWidth = 22; ctx.lineCap = 'round'; const r = 120 * x;
          ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.stroke(); ctx.restore(); }
        const m = smooth(t.memory + 0.2, t.memory + 0.5, tt); if (m > 0) { const [mx, my] = proj(cam, st.mem.getWorldPosition(new THREE.Vector3())); chip(ctx, mx, my - 150, 'MEMORY CHIP', '#0B7FA8', m); }
        chip(ctx, 540, 1200, 'WHEN DOES IT GET CHEAPER?  ⏱  STAY TO THE END', INK, smooth(t.end - 0.1, t.end + 0.3, tt) * (1 - smooth(at[1] - 0.3, at[1], tt)));
      }, cues: [{ t: t.hundred, type: 'ding', gain: 0.6 }, { t: t.camera - 0.5, type: 'whoosh', gain: 0.6 }, { t: t.not, type: 'thud', gain: 0.7 }, { t: t.memory, type: 'sparkle', gain: 0.6 }, { t: t.end, type: 'tock', gain: 0.4 }] });
  }

  // 2 · the gaming memory kit (lines 3-4): its $150 tag swapped for $350
  {
    const scene = new THREE.Scene(); scene.environment = E.envMap; studio(scene, { floor: '#111318', fog: '#0A0B0F', near: 5, far: 14 });
    for (const z of [-0.13, 0.13]) { const s = ramStick(); s.rotation.z = Math.PI / 2; s.scale.setScalar(0.75); s.position.set(-0.1 + z, 1.0, z); scene.add(s); }   // standing on end: the stick is too wide for a portrait frame
    const lo = priceTag('$150', GREEN), hi = priceTag('$350+', RED); lo.position.set(0.3, 2.2, 0.35); hi.position.set(0.3, 2.2, 0.4); scene.add(lo, hi);
    spot(scene, '#FFFFFF', 45, V(2, 4, 3), V(0, 0.4, 0), { shadow: true, angle: 0.5 }); const magenta = new THREE.PointLight('#FF3FD0', 6, 6), cyan = new THREE.PointLight('#35D0FF', 6, 6);
    magenta.position.set(-2, 1, 1); cyan.position.set(2, 1, -1); scene.add(magenta, cyan, new THREE.HemisphereLight('#9AA6C0', '#0A0B0F', 0.4));
    const cam = rig([[at[1], { p: V(2.2, 1.6, 5.2), l: V(0.15, 1.35, 0), fov: 34 }], [t.three, { p: V(0.8, 1.5, 5.0), l: V(0.15, 1.35, 0), fov: 34 }], [at[2], { p: V(-0.8, 1.45, 4.8), l: V(0.15, 1.35, 0), fov: 34 }]]);
    shots.push({ at: at[1], id: 'kit', note: 'a gaming memory kit, $150 to $350', scene, cam,
      update(lt, tt) { const swap = smooth(t.three - 0.15, t.three + 0.2, tt); lo.visible = swap < 0.99; lo.position.y = 2.2 + 3 * swap; hi.visible = swap > 0.01; hi.position.y = 2.2 + 2.5 * (1 - swap);
        lo.userData.swing(tt - at[1]); hi.userData.swing(tt - t.three); magenta.intensity = lerp(6, 14, swap); return look(cam.go(tt)); },
      overlay(ctx, lt, d, tt) {
        const a = smooth(t.kit - 0.2, t.kit + 0.2, tt); if (a <= 0) return; ctx.globalAlpha = a; card(ctx, 70, 150, 940, 340, 36, 'rgba(255,255,255,0.97)');
        text(ctx, '32 GB DDR5 MEMORY KIT', 114, 226, '800 40px Inter', '#202124'); text(ctx, 'TOM\'S HARDWARE', 966, 226, '700 28px Inter', '#9AA0A6', 'right');
        const k = smooth(t.three - 0.1, t.three + 0.8, tt), X0 = 130, X1 = 950, y = (v) => lerp(450, 270, (v - 100) / 300);   // $150 last year → $350+ now
        ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 2; for (const v of [100, 200, 300, 400]) { ctx.beginPath(); ctx.moveTo(X0, y(v)); ctx.lineTo(X1, y(v)); ctx.stroke(); }
        text(ctx, 'LAST YEAR', X0, 480, '700 26px Inter', '#5F6368'); text(ctx, 'NOW', X1, 480, '700 26px Inter', '#5F6368', 'right');
        ctx.strokeStyle = k > 0 ? RED : GREEN; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(X0, y(150)); const xe = lerp(X0 + 120, X1, k); ctx.lineTo(X0 + 120, y(150)); if (k > 0) ctx.lineTo(xe, y(lerp(150, 360, k))); ctx.stroke();
        const lab = smooth(t.fifty - 0.1, t.fifty + 0.2, tt); ctx.globalAlpha = a * lab; text(ctx, '$150', X0 + 10, y(150) - 22, '900 44px Inter', GREEN);
        if (k > 0) { ctx.globalAlpha = a * k; text(ctx, '$350+', X1, y(360) - 18, '900 52px Inter', RED, 'right'); } ctx.globalAlpha = 1;
      }, cues: [{ t: t.fifty - at[1], type: 'tock', gain: 0.5 }, { t: t.three - at[1], type: 'riser', dur: 0.6, gain: 0.6 }, { t: t.three - at[1] + 0.5, type: 'thud', gain: 0.7 }] });
  }

  // 3 · the AI data centre (line 5): memory sticks stream down the aisle into the racks
  {
    const cam = rig([[at[2], { p: V(0, 1.55, 3.6), l: V(0, 1.15, -6), fov: 40 }], [at[3], { p: V(0, 1.35, 0.4), l: V(0, 1.1, -8), fov: 40 }]]);
    shots.push({ at: at[2], id: 'datacentre', note: 'the memory goes into AI data centres', scene: dc.scene, cam,
      update(lt, tt) { dc.tick(tt); dc.sticks.forEach((s) => { const i = s.userData.i, u = clamp((tt - at[2] - i * 0.06) / 1.6);
        s.visible = u > 0 && u < 1; const side = i % 2 ? 1 : -1, z = lerp(4.5, -7 + hash(i) * 2, ease(u)), x = lerp((hash(i * 3) - 0.5) * 1.6, side * 1.2, ease(u));
        s.position.set(x, lerp(1.0 + hash(i * 5) * 1.0, 0.6 + hash(i * 7) * 1.2, u), z); s.rotation.set(tt * (1 + hash(i)), tt * 1.3 + i, 0.3); });
        return look(cam.go(tt), { bloom: 0.3, bloomThreshold: 0.85, exposure: 1.25 }); },
      overlay(ctx, lt, d, tt) { chip(ctx, 540, 300, 'INTO AI DATA CENTRES', BLUE, smooth(t.ai - 0.1, t.ai + 0.2, tt)); },
      cues: [{ t: 0.1, type: 'whoosh', gain: 0.6 }, { t: t.ai - at[2], type: 'sparkle', gain: 0.6 }] });
  }

  // 4 · the memory tower (line 6): an AI chip package, then a 12-high stack building die by die
  {
    const scene = new THREE.Scene(); scene.environment = E.envMap; studio(scene, { floor: '#0E0F12', fog: '#08090B', near: 4, far: 12 });
    const pkg = aiPackage(); pkg.scale.setScalar(1.6); scene.add(pkg); const stack = hbmStack(12); stack.scale.setScalar(1.5); stack.position.set(2.4, 0, 0); scene.add(stack);
    spot(scene, '#FFE2B0', 50, V(1, 4, 3), V(1.2, 0.3, 0), { shadow: true, angle: 0.55 }); spot(scene, '#9CC8FF', 18, V(-3, 3, -2), V(1, 0.4, 0)); scene.add(new THREE.HemisphereLight('#B0B8C8', '#0A0B0E', 0.35));
    const cam = rig([[at[3], { p: V(0.4, 2.3, 2.4), l: V(0, 0.1, 0), fov: 34 }], [t.towers + 0.2, { p: V(1.4, 1.8, 3.0), l: V(1.2, 0.3, 0), fov: 34 }], [t.twelve, { p: V(4.0, 3.0, 7.0), l: V(2.4, 0.55, 0), fov: 34 }], [at[4], { p: V(4.8, 2.6, 6.6), l: V(2.4, 0.6, 0), fov: 34 }]]);
    const kOf = (tt) => smooth(t.twelve - 0.3, t.stacked + 0.4, tt);
    shots.push({ at: at[3], id: 'hbm', note: 'every AI chip carries stacks of twelve memory chips', scene, cam,
      update(lt, tt) { stack.userData.animate(kOf(tt)); pkg.userData.hbm.forEach((s, i) => s.children.forEach((l) => l.material.emissive?.set(smooth(t.towers - 0.1, t.towers + 0.3, tt) > 0.5 ? '#3A2A0A' : '#000000'))); return look(cam.go(tt), { aperture: 0.00008 }); },
      overlay(ctx, lt, d, tt) {
        chip(ctx, 540, 300, 'AI CHIP + ITS MEMORY TOWERS (HBM)', INK, smooth(t.towers - 0.2, t.towers + 0.2, tt) * (1 - smooth(t.twelve - 0.4, t.twelve - 0.1, tt)));
        const k = kOf(tt); if (k > 0) { const n = Math.min(12, Math.max(1, Math.ceil(k * 12))); ctx.globalAlpha = smooth(t.twelve - 0.3, t.twelve, tt); card(ctx, 290, 190, 500, 220, 36, 'rgba(255,255,255,0.97)');
          text(ctx, String(n), 540, 340, '900 150px Inter', n === 12 ? RED : '#202124', 'center'); text(ctx, 'MEMORY CHIPS, ONE STACK', 540, 392, '800 30px Inter', '#5F6368', 'center'); ctx.globalAlpha = 1; }
      }, cues: [...Array.from({ length: 12 }, (_, i) => ({ t: t.twelve - 0.3 - at[3] + (t.stacked + 0.7 - t.twelve) * (i + 0.5) / 12, type: 'tick', gain: 0.4 })), { t: t.stacked + 0.4 - at[3], type: 'thud', gain: 0.6 }] });
  }

  // 5 · SK hynix (line 7): its real memory module, stamped sold out through 2029 (the data centre dimmed behind)
  {
    const cam = rig([[at[4], { p: V(0, 1.4, -1.5), l: V(0, 1.2, -9), fov: 40 }], [at[5], { p: V(0, 1.4, -2.6), l: V(0, 1.2, -9), fov: 40 }]]);
    shots.push({ at: at[4], id: 'hynix', note: 'SK hynix: sold out through 2029 (real photo)', scene: dc.scene, cam,
      update(lt, tt) { dc.tick(tt); dc.sticks.forEach((s) => (s.visible = false)); return look(cam.go(tt), { exposure: 0.55 }); },
      overlay(ctx, lt, d, tt) {
        const a = smooth(at[4], at[4] + 0.35, tt); if (img && a > 0) { const z = 1 + 0.06 * (tt - at[4]) / 5; ctx.save(); ctx.globalAlpha = a; card(ctx, 60, 230, 960, 760, 30, '#FFFFFF');
          ctx.beginPath(); ctx.roundRect(80, 250, 920, 690, 22); ctx.clip(); const iw = 920 * z, ih = iw * img.height / img.width; ctx.drawImage(img, 540 - iw / 2, 250 + 345 - ih / 2 - 60 * z, iw, ih); ctx.restore();
          ctx.globalAlpha = a; text(ctx, photo.note || 'Photo: Wikimedia Commons', 540, 975, '600 24px Inter', '#5F6368', 'center'); ctx.globalAlpha = 1; }
        chip(ctx, 540, 170, 'SK HYNIX · ONE OF THE BIGGEST MEMORY MAKERS', INK, a);
        const s = smooth(t.sold - 0.05, t.sold + 0.2, tt); if (s > 0) { ctx.save(); ctx.globalAlpha = s; ctx.translate(540, 560); ctx.rotate(-0.12); ctx.scale(1.6 - 0.6 * s, 1.6 - 0.6 * s);
          ctx.strokeStyle = RED; ctx.lineWidth = 14; ctx.strokeRect(-330, -95, 660, 190); text(ctx, 'SOLD OUT', 0, 42, '900 120px Inter', RED, 'center'); ctx.restore(); }
        const years = ['2026', '2027', '2028', '2029'], y0 = smooth(t.through - 0.1, t.through + 0.2, tt); if (y0 > 0) years.forEach((yr, i) => { const k = smooth(t.through + i * 0.22, t.through + i * 0.22 + 0.2, tt);
          ctx.globalAlpha = y0; card(ctx, 90 + i * 232, 1040, 200, 120, 24, k > 0.5 ? RED : 'rgba(255,255,255,0.95)'); text(ctx, yr, 190 + i * 232, 1120, '900 52px Inter', k > 0.5 ? '#FFFFFF' : '#202124', 'center'); ctx.globalAlpha = 1; });
      }, cues: [{ t: t.sold - at[4], type: 'thud', gain: 0.8 }, ...[0, 1, 2, 3].map((i) => ({ t: t.through - at[4] + i * 0.22 + 0.1, type: 'tock', gain: 0.4 }))] });
  }

  // 6 · back at the store (lines 8-9): the spec sheet; then the cheapest phone and its sales crash
  {
    const cam = rig([[at[5], { p: V(0.1, 1.2, 3.9), l: V(0, 1.02, 0), fov: 30 }], [t.price + 0.3, { p: V(0.05, 1.12, 3.4), l: V(0, 1.0, 0), fov: 30 }],
      [t.cheapest + 0.2, { p: V(4.4, 2.7, 3.8), l: V(4.2, 0.3, 0.6), fov: 34 }], [at[6], { p: V(4.7, 3.0, 4.6), l: V(4.1, 0.3, 0.6), fov: 34 }]]);
    shots.push({ at: at[5], id: 'store-specs', note: 'check the memory size; the cheapest phones hit hardest', scene: st.scene, cam,
      update(lt, tt) { st.backs.forEach((m) => { m.material.opacity = 1; }); st.inside.visible = false; st.sticks.forEach((s) => (s.visible = false)); st.tag.visible = false; st.phones.forEach((p) => p.userData.animate && p.userData.animate(tt)); return look(cam.go(tt), { aperture: tt > t.cheapest - 0.5 ? 0.00001 : 0.00006, exposure: tt > t.cheapest - 0.5 ? 0.9 : 1.0 }); },
      overlay(ctx, lt, d, tt) {
        chip(ctx, 540, 300, 'CHECK THE MEMORY, NOT JUST THE PRICE', '#0B7FA8', smooth(t.memSize - 0.1, t.memSize + 0.2, tt) * (1 - smooth(t.cheapest - 0.6, t.cheapest - 0.2, tt)));
        const a = smooth(t.sales - 0.2, t.sales + 0.2, tt); if (a <= 0) return; ctx.globalAlpha = a; card(ctx, 70, 150, 940, 520, 36, 'rgba(255,255,255,0.97)');
        text(ctx, 'PHONES UNDER $100 SOLD', 114, 226, '800 40px Inter', '#202124'); text(ctx, 'IDC · Q2', 966, 226, '700 28px Inter', '#9AA0A6', 'right');
        const k = smooth(t.fell - 0.1, t.sixty + 0.3, tt), base = 610, full = 300;
        card(ctx, 190, base - full, 260, full, 18, '#9AA0A6', false); text(ctx, '2025', 320, base + 44, '800 32px Inter', '#5F6368', 'center');
        const h2 = full * lerp(1, 0.4, k); card(ctx, 630, base - h2, 260, h2, 18, k > 0.05 ? RED : '#9AA0A6', false); text(ctx, '2026', 760, base + 44, '800 32px Inter', '#5F6368', 'center');
        if (k > 0) { ctx.globalAlpha = a * k; text(ctx, `−${Math.round(60 * k)}%`, 760, base - h2 - 24, '900 72px Inter', RED, 'center'); } ctx.globalAlpha = 1;
      }, cues: [{ t: t.memSize - at[5], type: 'pop', gain: 0.5 }, { t: t.cheapest - at[5] - 0.3, type: 'whoosh', gain: 0.5 }, { t: t.fell - at[5], type: 'riser', dur: t.sixty - t.fell + 0.2, gain: 0.5 }, { t: t.sixty - at[5] + 0.2, type: 'thud', gain: 0.7 }] });
  }

  // 7 · the new factory (line 10): a memory fab going up beside a tower crane, pickups parked
  {
    const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.45; const sky = new THREE.Color('#A9C8E6'); scene.background = sky; scene.fog = new THREE.Fog(sky, 120, 420);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#B6AC9C', roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const sun = new THREE.DirectionalLight('#FFF1DC', 3.0); sun.position.set(-60, 90, 50); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 300 }); sun.shadow.bias = -0.0003; scene.add(sun, new THREE.HemisphereLight('#CFE3F5', '#6A604F', 0.9));
    const crane = await fit('crane-tower', 48); crane.position.set(4, 0, 8); scene.add(crane);
    const steel = new THREE.MeshStandardMaterial({ color: '#7D8590', metalness: 0.7, roughness: 0.45 }), concrete = new THREE.MeshStandardMaterial({ color: '#C9C5BD', roughness: 0.9 }), cols = [], slabs = [];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.7, 18, 0.7), steel); c.geometry.translate(0, 9, 0); c.position.set(i * 9, 0, -j * 9); c.castShadow = true; scene.add(c); cols.push(c); }
    for (const y of [0.4, 6, 12]) { const s = new THREE.Mesh(new THREE.BoxGeometry(66, 0.6, 39), concrete); s.position.set(31.5, y, -18); s.castShadow = s.receiveShadow = true; scene.add(s); slabs.push(s); }
    const kinds = await vehicles(); for (const [x, z, r] of [[-4, 14, 0.4], [3, 16, -0.3]]) { if (!kinds.Pickup) break; const v = kinds.Pickup(); v.position.set(x, 0, z); v.rotation.y = r; scene.add(v); }
    const cam = rig([[at[6], { p: V(-30, 5, 62), l: V(6, 20, -4), fov: 42 }], [at[7], { p: V(-44, 24, 74), l: V(6, 18, -6), fov: 42 }]]);
    shots.push({ at: at[6], id: 'factory', note: 'new memory factories open in late 2027', scene, cam,
      update(lt, tt) { const k = clamp((tt - at[6]) / (at[7] - at[6])); cols.forEach((c, i) => { c.scale.y = Math.max(0.01, clamp(0.25 + k * 1.2 - hash(i) * 0.4)); }); slabs[2].visible = k > 0.6; crane.rotation.y = 0.25 * Math.sin((tt - at[6]) * 0.35);
        return look(cam.go(tt), { aperture: 0.00001 }); },
      overlay(ctx, lt, d, tt) {
        chip(ctx, 540, 300, 'NEW MEMORY FACTORIES', INK, smooth(t.factories - 0.2, t.factories + 0.2, tt) * (1 - smooth(t.late - 0.3, t.late, tt)));
        const a = smooth(t.late - 0.1, t.late + 0.3, tt); if (a <= 0) return; ctx.globalAlpha = a; card(ctx, 240, 170, 600, 300, 36, '#FFFFFF');
        card(ctx, 240, 170, 600, 80, 36, RED, false); ctx.fillStyle = RED; ctx.fillRect(240, 210, 600, 40); text(ctx, 'OPENING', 540, 228, '900 38px Inter', '#FFFFFF', 'center');
        text(ctx, 'LATE 2027', 540, 390, '900 110px Inter', '#202124', 'center'); text(ctx, 'e.g. Micron, Idaho: first wafers 2H 2027', 540, 445, '600 28px Inter', '#5F6368', 'center'); ctx.globalAlpha = 1;
      }, cues: [{ t: t.late - at[6], type: 'pop', gain: 0.6 }] });
  }

  // 8 · the ending (lines 11-12): the memory leaves the store for AI; your +$100 tag drops in; subscribe
  {
    const cam = rig([[at[7], { p: V(0.6, 2.3, 7.2), l: V(0.9, 1.1, 0), fov: 36 }], [t.pay + 0.3, { p: V(0.3, 1.8, 5.4), l: V(0.1, 1.35, 0), fov: 34 }], [t.dur, { p: V(0.2, 1.75, 5.0), l: V(0.1, 1.4, 0), fov: 34 }]]);
    shots.push({ at: at[7], id: 'store-end', note: 'AI gets the memory first; you pay the difference', scene: st.scene, cam,
      update(lt, tt) { st.backs.forEach((m) => { m.material.opacity = 1; }); st.inside.visible = false; st.phones.forEach((p) => p.userData.animate && p.userData.animate(tt));
        st.sticks.forEach((s) => { const i = s.userData.i, u = clamp((tt - at[7] - i * 0.12) / 1.6); s.visible = u > 0 && u < 1; const x0 = (i % 6 - 2) * 1.4;
          s.position.set(lerp(x0, 9, ease(u)), 0.4 + Math.sin(u * Math.PI) * 1.8 + hash(i) * 0.4, lerp(0.6, -1.0, u)); s.rotation.set(0.3, tt * 2 + i, 0.2); });
        const drop = smooth(t.pay - 0.1, t.pay + 0.35, tt); st.tag.visible = drop > 0; st.tag.position.set(st.hero.position.x - 0.05, lerp(4, 2.15, drop), 0.25); st.tag.userData.swing(Math.max(0, tt - t.pay - 0.3));
        return look(cam.go(tt), { aperture: 0.00004 }); },
      overlay(ctx, lt, d, tt) {
        chip(ctx, 540, 300, 'AI GETS THE MEMORY FIRST  →', BLUE, smooth(t.first - 0.3, t.first, tt) * (1 - smooth(t.sub - 0.5, t.sub - 0.2, tt)));
        subscribe(ctx, smooth(t.sub - 0.2, t.sub + 0.3, tt) * (1 - smooth(t.wait - 0.4, t.wait - 0.1, tt)), 'AI UNMASKED');
        const c = smooth(t.wait - 0.2, t.wait + 0.1, tt); if (c > 0) { ctx.globalAlpha = c; card(ctx, 110, 420, 400, 150, 75, '#FFFFFF'); text(ctx, 'WAIT', 310, 520, '900 72px Inter', '#202124', 'center');
          const b = smooth(t.buy - 0.2, t.buy + 0.1, tt); ctx.globalAlpha = b; card(ctx, 570, 420, 400, 150, 75, RED); text(ctx, 'BUY NOW', 770, 520, '900 66px Inter', '#FFFFFF', 'center');
          ctx.globalAlpha = c; text(ctx, 'Tell me in the comments', 540, 650, '800 44px Inter', '#202124', 'center'); ctx.globalAlpha = 1; }
      }, cues: [{ t: t.first - at[7] - 0.3, type: 'whoosh', gain: 0.6 }, { t: t.pay - at[7] + 0.3, type: 'thud', gain: 0.7 }, { t: t.sub - at[7], type: 'pop', gain: 0.6 }, { t: t.wait - at[7], type: 'tock', gain: 0.4 }, { t: t.buy - at[7], type: 'tock', gain: 0.4 }] });
  }
  return shots;
}
