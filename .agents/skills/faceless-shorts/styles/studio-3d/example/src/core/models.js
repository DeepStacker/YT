// Studio 3D models (2026-11-21, owner: 3D must look "designed and rendered by a professional designer"; the old Night
// File clip was dark and unclear). Every model is built from geometry, not images, with physically based materials:
// brushed and polished metals, clear-coated plastic, glass, emissive LEDs that bloom. Animated parts take film time t,
// so a frame never depends on the frame before it (frames render in parallel).
import * as THREE from 'three';

// ---------- materials ----------
// brushed metal: fine streaks in the roughness, so light breaks into a soft anisotropic sheen instead of a flat blur
let BRUSH = null;
const brushed = () => BRUSH ??= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#7A7A7A'; x.fillRect(0, 0, 1024, 256); for (let i = 0; i < 1400; i++) { const v = 90 + ((i * 7919) % 90); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect((i * 263) % 1024, (i * 131) % 256, 120 + (i % 200), 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 16; return t; })();
export const MAT = {
  gunmetal: () => new THREE.MeshPhysicalMaterial({ color: '#2B2F36', metalness: 0.85, roughness: 0.42, roughnessMap: brushed(), clearcoat: 0.4, clearcoatRoughness: 0.2 }),
  alu: () => new THREE.MeshPhysicalMaterial({ color: '#C9CED6', metalness: 1, roughness: 0.4, roughnessMap: brushed() }),
  chrome: () => new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', metalness: 1, roughness: 0.06 }),
  gold: () => new THREE.MeshPhysicalMaterial({ color: '#F2C14E', metalness: 1, roughness: 0.22 }),
  blackPlastic: () => new THREE.MeshPhysicalMaterial({ color: '#0E0F12', metalness: 0, roughness: 0.45, clearcoat: 0.3 }),
  pcb: () => new THREE.MeshPhysicalMaterial({ color: '#0E2A1C', metalness: 0.2, roughness: 0.5 }),
  titanium: () => new THREE.MeshPhysicalMaterial({ color: '#8E939C', metalness: 0.95, roughness: 0.3 }),
  glow: (c, i = 4) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: c, emissiveIntensity: i }),
};

/** a rounded rectangle (w x h) extruded to depth d, centred, with a soft bevel */
export function roundedBox(w, h, d, r, mat, bevel = 0.012) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 16 });
  g.translate(0, 0, -(d - 2 * bevel) / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
/** a canvas texture; draw(ctx, w, h) paints it once (or again each frame when the caller sets needsUpdate) */
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.userData = { ctx: x, w, h }; return t;
}
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
/** "$46.7B" counted up to k (0..1), keeping its format */
const countText = (text, k) => { const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(text); if (!m) return text; const dec = (m[2].split('.')[1] || '').length; return m[1] + (parseFloat(m[2].replace(/,/g, '')) * Math.min(1, k)).toFixed(dec) + m[3]; };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- a graphics card: shroud, twin fans, fin stack, PCB with gold contacts, backplate, bracket, light bar ----------
export function gpu() {
  const g = new THREE.Group(), fans = [];
  const shroud = roundedBox(2.7, 1.1, 0.16, 0.09, MAT.gunmetal()); shroud.position.z = 0.12; g.add(shroud);
  // the shroud's face: two fan openings with chrome rings, a dark recess and the fan itself
  for (const fx of [-0.64, 0.64]) {
    const ring = mesh(new THREE.TorusGeometry(0.43, 0.028, 24, 96), MAT.chrome()); ring.position.set(fx, 0, 0.205); g.add(ring);
    const hole = mesh(new THREE.CircleGeometry(0.42, 96), new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 })); hole.position.set(fx, 0, 0.198); g.add(hole);
    const fan = new THREE.Group(); fan.position.set(fx, 0, 0.19);
    const hub = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 64), MAT.blackPlastic()); hub.rotation.x = Math.PI / 2; fan.add(hub);
    const cap = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.052, 64), MAT.alu()); cap.rotation.x = Math.PI / 2; cap.position.z = 0.002; fan.add(cap);
    const bladeMat = new THREE.MeshPhysicalMaterial({ color: '#16181C', roughness: 0.38, clearcoat: 0.6 });
    for (let i = 0; i < 11; i++) {   // swept blades: tilted and twisted, so light rolls across them as they turn
      const b = mesh(new THREE.BoxGeometry(0.27, 0.1, 0.012), bladeMat); b.position.set(0.25, 0, 0); b.rotation.set(0.45, 0, 0.32);
      const arm = new THREE.Group(); arm.rotation.z = (i / 11) * Math.PI * 2; arm.add(b); fan.add(arm);
    }
    g.add(fan); fans.push(fan);
  }
  // a thin light bar along the top edge and a brushed nameplate between the fans
  const bar = mesh(new THREE.BoxGeometry(2.3, 0.018, 0.02), MAT.glow('#35D0FF', 6), false); bar.position.set(0, 0.53, 0.205); g.add(bar);
  const plate = mesh(new THREE.PlaneGeometry(0.34, 0.09), new THREE.MeshPhysicalMaterial({
    map: canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#B9BEC6'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 2) { x.fillStyle = `rgba(255,255,255,${0.05 + 0.1 * hash(i)})`; x.fillRect(0, i, w, 1); }
      x.fillStyle = '#15171B'; x.font = '900 70px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STACK X9', w / 2, h / 2 + 4); }),
    metalness: 0.9, roughness: 0.3 }), false); plate.position.set(0, -0.44, 0.206); g.add(plate);
  // fin stack between shroud and PCB: seen from any oblique angle
  const fin = new THREE.BoxGeometry(0.008, 0.96, 0.15), finMat = MAT.alu();
  const fins = new THREE.InstancedMesh(fin, finMat, 120); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { m4.makeTranslation(-1.28 + i * 0.0215, 0, -0.03); fins.setMatrixAt(i, m4); } fins.castShadow = fins.receiveShadow = true; g.add(fins);
  // heat pipes: copper curves running through the fins
  const copper = new THREE.MeshPhysicalMaterial({ color: '#D9824B', metalness: 1, roughness: 0.25 });
  for (const py of [-0.3, -0.1, 0.1, 0.3]) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.25, py, -0.03), new THREE.Vector3(1.2, py, -0.03), new THREE.Vector3(1.32, py + 0.08, 0.02)]);
    g.add(mesh(new THREE.TubeGeometry(curve, 64, 0.022, 16), copper));
  }
  // PCB with components and the gold edge connector
  const pcb = mesh(new THREE.BoxGeometry(2.62, 1.0, 0.035), MAT.pcb()); pcb.position.z = -0.125; g.add(pcb);
  const fingers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.09, 0.037), MAT.gold(), 40);
  for (let i = 0; i < 40; i++) { m4.makeTranslation(-0.95 + i * 0.03, -0.545, -0.125); fingers.setMatrixAt(i, m4); } g.add(fingers);
  const backplate = roundedBox(2.68, 1.06, 0.025, 0.05, new THREE.MeshPhysicalMaterial({ color: '#1B1D21', metalness: 0.9, roughness: 0.42 })); backplate.position.z = -0.16; g.add(backplate);
  // I/O bracket with ports, and the power connector on top
  const bracket = mesh(new THREE.BoxGeometry(0.03, 1.22, 0.42), MAT.alu()); bracket.position.set(-1.38, -0.02, 0); g.add(bracket);
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.BoxGeometry(0.035, 0.12, 0.07), MAT.blackPlastic()); p.position.set(-1.385, -0.35 + i * 0.2, 0.05); g.add(p); }
  const power = mesh(new THREE.BoxGeometry(0.22, 0.07, 0.12), MAT.blackPlastic()); power.position.set(0.95, 0.575, -0.05); g.add(power);
  g.userData.animate = (t) => { fans.forEach((f, i) => (f.rotation.z = -t * (5.5 + i * 0.4))); };
  return g;
}

// ---------- a phone: titanium frame, glass back, live trading chart on the screen ----------
export function phone(show = {}) {   // show: { title, value, change } drawn as a live chart, or { draw(ctx, w, h, t) } for a video's own screen; without it a plain lock screen (a made-up chart misled viewers)
  const g = new THREE.Group();
  g.add(roundedBox(0.78, 1.62, 0.08, 0.13, MAT.titanium(), 0.018));
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1C2230', metalness: 0.1, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  const back = roundedBox(0.74, 1.58, 0.01, 0.12, glass, 0.004); back.position.z = -0.038; g.add(back);
  // the screen: a rounded panel whose picture is redrawn each frame (a price chart that climbs)
  const shape = new THREE.Shape(); const W = 0.72, H = 1.56, r = 0.1, x = -W / 2, y = -H / 2;
  shape.moveTo(x + r, y); shape.lineTo(x + W - r, y); shape.quadraticCurveTo(x + W, y, x + W, y + r); shape.lineTo(x + W, y + H - r); shape.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
  shape.lineTo(x + r, y + H); shape.quadraticCurveTo(x, y + H, x, y + H - r); shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  const sg = new THREE.ShapeGeometry(shape, 24); const uv = sg.attributes.uv, pos = sg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - x) / W, (pos.getY(i) - y) / H);
  const tex = canvasTex(1080, 2340, () => {}); tex.userData.s = 2;   // drawn at double size: the screen stays sharp in close-ups and 4K
  const screen = mesh(sg, new THREE.MeshPhysicalMaterial({ color: '#000000', emissive: '#FFFFFF', emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }), false);
  screen.position.z = 0.0405; screen.name = 'screen'; g.add(screen);   // named: an AI plate can play on it (plates.js)
  const island = roundedBox(0.2, 0.05, 0.004, 0.025, new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.2 }), 0.001); island.position.set(0, 0.72, 0.043); g.add(island);
  for (const [by, bh] of [[0.35, 0.16], [0.13, 0.16], [0.42, 0.24]]) { const b = mesh(new THREE.BoxGeometry(0.012, bh, 0.03), MAT.titanium()); b.position.set(by === 0.42 ? 0.396 : -0.396, by, 0); g.add(b); }
  g.userData.animate = (t) => {   // a chart that draws itself and a price that counts up
    const { ctx: c, s: S } = tex.userData, w = 540, h = 1170, k = Math.min(1, Math.max(0, (t - 0.2) / 2.4)); c.setTransform(S, 0, 0, S, 0, 0);   // t: seconds into the shot
    if (show.draw) { show.draw(c, w, h, t); tex.needsUpdate = true; return; }   // a video's own screen (e.g. a store page), drawn on a 540 x 1170 canvas
    const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0B1020'); bg.addColorStop(1, '#05070D'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    if (!show.title && !show.value) {   // a current-phone lock screen: soft dusk wallpaper, date over a thin clock (the saturated blue glow read as dated)
      const wp = c.createLinearGradient(0, 0, w * 0.4, h); wp.addColorStop(0, '#2E3A66'); wp.addColorStop(0.45, '#9C5F86'); wp.addColorStop(0.8, '#E59A73'); wp.addColorStop(1, '#F3C58E'); c.fillStyle = wp; c.fillRect(0, 0, w, h);
      const hz = c.createRadialGradient(w * 0.7, h * 0.85, 10, w * 0.7, h * 0.85, h * 0.5); hz.addColorStop(0, 'rgba(255,236,200,0.55)'); hz.addColorStop(1, 'rgba(255,236,200,0)'); c.fillStyle = hz; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.92)'; c.textAlign = 'center'; c.font = '600 30px Inter'; c.fillText('Sunday 22 November', w / 2, 200); c.font = '300 150px Inter'; c.fillText('9:41', w / 2, 345);
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.roundRect(w / 2 - 70, h - 40, 140, 10, 5); c.fill(); tex.needsUpdate = true; return; }
    c.fillStyle = '#8A94A8'; c.font = '800 30px Inter'; c.textAlign = 'left'; c.fillText(String(show.title || 'AI CHIP INDEX').toUpperCase(), 40, 140);
    const value = show.value ? countText(show.value, k) : '$' + (412 + 233 * k).toFixed(2); let fs = 84; do { c.font = `900 ${fs}px Inter`; fs -= 4; } while (fs > 40 && c.measureText(value).width > w - 80);
    c.fillStyle = '#FFFFFF'; c.fillText(value, 40, 230);
    const down = /^\s*[-−]/.test(show.value || ''), hue = down ? '228,71,59' : '52,210,122';   // a falling figure draws a falling red line
    if (show.change) { c.fillStyle = `rgb(${hue})`; c.font = '900 34px Inter'; c.fillText(show.change, 40, 285); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 420 + i * 110); c.lineTo(w - 30, 420 + i * 110); c.stroke(); }
    const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([40 + u * (w - 80), 950 - (down ? 1 - u : u) * 430 - Math.sin(u * 19) * 40 * (1 - u * 0.5) - hash(i) * 30]); }
    const n = Math.max(2, Math.round(pts.length * k));
    const fill = c.createLinearGradient(0, 500, 0, 980); fill.addColorStop(0, `rgba(${hue},0.45)`); fill.addColorStop(1, `rgba(${hue},0)`);
    c.beginPath(); c.moveTo(pts[0][0], 980); for (let i = 0; i < n; i++) c.lineTo(...pts[i]); c.lineTo(pts[n - 1][0], 980); c.closePath(); c.fillStyle = fill; c.fill();
    c.beginPath(); for (let i = 0; i < n; i++) (i ? c.lineTo(...pts[i]) : c.moveTo(...pts[i])); c.strokeStyle = `rgb(${hue})`; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke();
    const [ex, ey] = pts[n - 1]; c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex, ey, 12, 0, 7); c.fill();
    tex.needsUpdate = true;
  };
  return g;
}

// ---------- coins: a gold coin with a stamped face and a reeded edge ----------
export function coinFactory() {
  const face = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.strokeStyle = '#FFFFFF'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 18, 0, 7); x.stroke();
    x.fillStyle = '#FFFFFF'; x.font = '900 150px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', w / 2, h / 2 + 8); }, false);
  const edge = canvasTex(512, 16, (x, w, h) => { for (let i = 0; i < w; i += 4) { x.fillStyle = i % 8 ? '#FFFFFF' : '#606060'; x.fillRect(i, 0, 4, h); } }, false);
  const faceMat = new THREE.MeshPhysicalMaterial({ color: '#F2C14E', metalness: 1, roughness: 0.24, bumpMap: face, bumpScale: 2.2 });
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: '#E0AC3A', metalness: 1, roughness: 0.3, bumpMap: edge, bumpScale: 1.5 });
  const geo = new THREE.CylinderGeometry(0.15, 0.15, 0.028, 72);
  return () => { const m = new THREE.Mesh(geo, [edgeMat, faceMat, faceMat]); m.castShadow = m.receiveShadow = true; return m; };
}
/** where a dropped coin is at time u after release: falls, bounces twice, settles flat. Returns { y, tumble, flat } */
export function coinDrop(u, h0 = 2.6, rest = 0.014) {
  const g = 9.8, t1 = Math.sqrt(2 * (h0 - rest) / g), v1 = g * t1 * 0.38, t2 = (2 * v1) / g, v2 = v1 * 0.38, t3 = (2 * v2) / g;
  if (u < 0) return { y: h0, tumble: 0, flat: 0 };
  if (u < t1) return { y: h0 - 0.5 * g * u * u, tumble: u * 11, flat: 0 };
  if (u < t1 + t2) { const s = u - t1; return { y: rest + v1 * s - 0.5 * g * s * s, tumble: t1 * 11 + s * 6, flat: Math.min(1, s / t2) * 0.6 }; }
  if (u < t1 + t2 + t3) { const s = u - t1 - t2; return { y: rest + v2 * s - 0.5 * g * s * s, tumble: t1 * 11 + t2 * 6, flat: 0.6 + 0.4 * (s / t3) }; }
  return { y: rest, tumble: t1 * 11 + t2 * 6, flat: 1 };
}

// ---------- a data-centre server rack: framed doorless rack, server faces, blinking LEDs ----------
export function rackFaceTexture(seed) {
  return canvasTex(256, 768, (x, w, h) => {
    x.fillStyle = '#0D0F13'; x.fillRect(0, 0, w, h);
    for (let u = 0; u < 24; u++) {   // 24 server units: bezel, drive bays, vent holes
      const y = 12 + u * 31; x.fillStyle = hash(seed + u) > 0.7 ? '#1D2129' : '#171A20'; x.fillRect(10, y, w - 20, 28);
      x.fillStyle = '#262B34'; for (let b = 0; b < 6; b++) x.fillRect(16 + b * 22, y + 4, 18, 20);
      x.fillStyle = '#07080A'; for (let v = 0; v < 14; v++) x.fillRect(150 + v * 6, y + 8, 3, 12);
    }
  });
}
export function rack(seed) {
  const g = new THREE.Group();
  const body = mesh(new THREE.BoxGeometry(0.62, 2.1, 1.05), new THREE.MeshPhysicalMaterial({ color: '#16181D', metalness: 0.7, roughness: 0.45 })); body.position.y = 1.05; g.add(body);
  const face = mesh(new THREE.PlaneGeometry(0.56, 2.0), new THREE.MeshPhysicalMaterial({ map: rackFaceTexture(seed), metalness: 0.5, roughness: 0.5 }), false);
  face.position.set(0, 1.05, 0.527); g.add(face);
  for (const sx of [-0.3, 0.3]) { const post = mesh(new THREE.BoxGeometry(0.03, 2.12, 0.04), MAT.alu()); post.position.set(sx, 1.05, 0.53); g.add(post); }
  return g;
}
/** blinking status LEDs for many racks at once, one InstancedMesh: setFrame(t) picks colours deterministically */
export function rackLeds(positions) {
  const n = positions.length, im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.012, 0.004), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  const m4 = new THREE.Matrix4(); positions.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m4); });
  const C = [new THREE.Color(0.2, 4, 1.2), new THREE.Color(0.2, 1.6, 5), new THREE.Color(5, 2.2, 0.2), new THREE.Color(0.02, 0.05, 0.02)];
  im.userData.setFrame = (t) => { for (let i = 0; i < n; i++) { const r = hash(i * 7.3 + Math.floor(t * (3 + (i % 5)))); im.setColorAt(i, r < 0.55 ? C[0] : r < 0.75 ? C[1] : r < 0.82 ? C[2] : C[3]); } im.instanceColor.needsUpdate = true; };
  im.userData.setFrame(0); return im;
}

// ---------- the channel's brand mark in 3D: three layers, the top one lifting at its corner ----------
export function brandMark() {
  const g = new THREE.Group(), cols = [['#3A7BD5', '#2A5FA8'], ['#3FA45B', '#2E7E45'], ['#FFD23F', '#E0A91C']];
  cols.forEach(([c], i) => {
    const slab = roundedBox(1, 1, 0.16, 0.06, new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
    slab.rotation.x = -Math.PI / 2; slab.position.y = i * 0.24; g.add(slab);
  });
  g.rotation.y = Math.PI / 4; return g;
}

// ---------- desk still life: wood, a watch, a laptop, a glass of water, a mug, a bank card (2026-11-21, owner: "add
// several kinds of object with different kinds of detailing") ----------
/** a walnut desk top: procedural grain in colour and roughness */
export function woodDesk(w = 9, d = 5) {
  const grain = (rough) => canvasTex(2048, 1024, (x, W, H) => {
    x.fillStyle = rough ? '#8C8C8C' : '#5A3A24'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {   // long wavy fibres, darker rings, a few knots
      const y = (i * 37) % H, a = 0.05 + 0.12 * hash(i), c = rough ? (hash(i + 3) > 0.5 ? 170 : 110) : null;
      x.strokeStyle = rough ? `rgba(${c},${c},${c},${a * 2})` : (hash(i + 1) > 0.6 ? `rgba(40,22,12,${a * 2})` : `rgba(140,96,64,${a})`);
      x.lineWidth = 1 + hash(i + 2) * 3; x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= W; px += 64) x.lineTo(px, y + Math.sin(px * 0.004 + i) * 6 + Math.sin(px * 0.017 + i * 0.3) * 2); x.stroke();
    }
  }, !rough);
  const map = grain(false), rmap = grain(true); [map, rmap].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1); });
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), new THREE.MeshPhysicalMaterial({ map, roughnessMap: rmap, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35 }));
  top.position.y = -0.06; top.receiveShadow = true; return top;
}

/** a wristwatch: brushed steel case and bezel, sapphire crystal, sunburst dial with indices and a date window,
 *  moving hands, knurled crown, leather strap with stitching. Lies flat; animate(t) moves the hands */
export function watch() {
  const g = new THREE.Group(), steel = MAT.alu(); steel.color.set('#D8DCE2');
  const prof = [[0, 0], [0.46, 0], [0.5, 0.03], [0.5, 0.1], [0.47, 0.13], [0.43, 0.135]].map(([r, y]) => new THREE.Vector2(r, y));
  const kase = mesh(new THREE.LatheGeometry(prof, 128), steel); g.add(kase);
  const bezel = mesh(new THREE.TorusGeometry(0.445, 0.022, 24, 128), MAT.chrome()); bezel.rotation.x = Math.PI / 2; bezel.position.y = 0.135; g.add(bezel);
  const dialTex = canvasTex(1024, 1024, (x, W, H) => {
    const c = W / 2, gr = x.createRadialGradient(c, c, 20, c, c, c); gr.addColorStop(0, '#1F3B6E'); gr.addColorStop(1, '#0A1530'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 360; i++) { x.strokeStyle = `rgba(255,255,255,${0.02 + 0.03 * hash(i)})`; x.lineWidth = 2; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(i / 57.3) * c, c + Math.sin(i / 57.3) * c); x.stroke(); }   // sunburst
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r0 = big ? 380 : 430;
      x.strokeStyle = big ? '#F2F4F7' : 'rgba(242,244,247,0.6)'; x.lineWidth = big ? 18 : 4; x.beginPath(); x.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); x.lineTo(c + Math.sin(a) * 470, c - Math.cos(a) * 470); x.stroke(); }
    x.fillStyle = '#F2F4F7'; x.font = '900 44px Inter'; x.textAlign = 'center'; x.fillText('PEEL', c, 330); x.font = '800 26px Inter'; x.fillText('AUTOMATIC', c, 650);
    x.fillStyle = '#FFFFFF'; x.fillRect(690, 482, 70, 60); x.fillStyle = '#111'; x.font = '900 40px Inter'; x.fillText('21', 725, 527);   // date window
  });
  const dial = mesh(new THREE.CircleGeometry(0.43, 128), new THREE.MeshPhysicalMaterial({ map: dialTex, metalness: 0.4, roughness: 0.35, clearcoat: 0.6 }), false);
  dial.rotation.x = -Math.PI / 2; dial.position.y = 0.105; g.add(dial);
  const hands = [[0.27, 0.035, '#F2F4F7'], [0.38, 0.025, '#F2F4F7'], [0.41, 0.008, '#E4473B']].map(([len, w, c], i) => {
    const h = mesh(new THREE.BoxGeometry(w, 0.006, len), new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.8, roughness: 0.2 })); h.position.set(0, 0, -len / 2 + 0.04);
    const p = new THREE.Group(); p.position.y = 0.112 + i * 0.006; p.add(h); g.add(p); return p;
  });
  const pin = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 32), MAT.chrome()); pin.position.y = 0.12; g.add(pin);
  const crystal = mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.03, 128), new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.03, ior: 1.77, roughness: 0, metalness: 0, clearcoat: 1 }), false);
  crystal.position.y = 0.13; g.add(crystal);
  const crown = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 24), steel); crown.rotation.z = Math.PI / 2; crown.position.set(0.53, 0.065, 0); g.add(crown);
  for (let i = 0; i < 24; i++) { const k = mesh(new THREE.BoxGeometry(0.08, 0.008, 0.008), steel); const a = (i / 24) * Math.PI * 2; k.position.set(0.53, 0.065 + Math.sin(a) * 0.061, Math.cos(a) * 0.061); k.rotation.x = -a; g.add(k); }   // knurling
  const leather = canvasTex(256, 1024, (x, W, H) => { x.fillStyle = '#6B3A1F'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(0,0,0,${0.08 * hash(i)})`; x.fillRect(hash(i + 9) * W, hash(i + 5) * H, 3, 3); }
    x.strokeStyle = '#E8D3B0'; x.lineWidth = 4; x.setLineDash([16, 12]); for (const sx of [22, W - 22]) { x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx, H); x.stroke(); } });
  for (const sz of [-1, 1]) {   // strap halves curving down off the desk plane
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.07, sz * 0.48), new THREE.Vector3(0, 0.05, sz * 0.95), new THREE.Vector3(0, 0.02, sz * 1.5)]);
    const strap = mesh(new THREE.TubeGeometry(curve, 48, 0.02, 8), new THREE.MeshPhysicalMaterial({ map: leather, roughness: 0.6, sheen: 0.4 }));
    strap.scale.set(10, 1, 1); g.add(strap);
  }
  g.userData.animate = (t) => { const s = Math.floor(t * 4) / 4; hands[2].rotation.y = -s * Math.PI * 2 / 60; hands[1].rotation.y = -(t / 3600 + 0.17) * Math.PI * 2; hands[0].rotation.y = -(t / 43200 + 0.36) * Math.PI * 2; };
  return g;
}

/** a laptop: aluminium shell, individual keys with legends, trackpad, a live dashboard on the screen */
export function laptop(show = {}) {   // show: { title, value } puts that figure on the dashboard, { draw(ctx, w, h, t) } a video's own screen (sheet() below); without it a plain desktop
  const g = new THREE.Group(), alu = MAT.alu(); alu.color.set('#B7BCC4');
  const base = roundedBox(2.6, 1.75, 0.07, 0.08, alu); base.rotation.x = -Math.PI / 2; base.position.y = 0.035; g.add(base);
  const deck = mesh(new THREE.BoxGeometry(2.3, 0.004, 0.95), new THREE.MeshStandardMaterial({ color: '#0D0E10', roughness: 0.7 })); deck.position.set(0, 0.071, -0.22); g.add(deck);
  const keyGeo = new THREE.BoxGeometry(0.15, 0.02, 0.15), keys = new THREE.InstancedMesh(keyGeo, new THREE.MeshPhysicalMaterial({ color: '#1A1B1E', roughness: 0.6, clearcoat: 0.15 }), 70);   // matte keys: a legend atlas on instanced keys tiled into dots
  const m4 = new THREE.Matrix4(); let n = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { m4.makeTranslation(-1.07 + c * 0.165 + (r % 2) * 0.04, 0.083, -0.6 + r * 0.17); keys.setMatrixAt(n++, m4); }
  keys.castShadow = keys.receiveShadow = true; g.add(keys);
  const pad = roundedBox(1.0, 0.6, 0.006, 0.04, new THREE.MeshPhysicalMaterial({ color: '#A9AEB6', metalness: 0.3, roughness: 0.25, clearcoat: 1 }), 0.002); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.072, 0.5); g.add(pad);
  const lid = new THREE.Group(); lid.position.set(0, 0.07, -0.86); lid.rotation.x = -0.32; g.add(lid);
  const shell = roundedBox(2.6, 1.7, 0.05, 0.08, alu); shell.position.y = 0.85; lid.add(shell);
  const screenTex = canvasTex(1600, 1000, () => {});
  const scr = mesh(new THREE.PlaneGeometry(2.42, 1.52), new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#FFF', emissiveMap: screenTex, emissiveIntensity: show.glow ?? 0.9, roughness: show.draw ? 0.75 : 0.3, clearcoat: show.draw ? 0 : 0.2 }), false);   // a video's own screen (a spreadsheet to read) gets an anti-glare panel; a matte panel: a glossy one mirrored the key light and washed the picture out
  scr.position.set(0, 0.86, 0.027); scr.name = 'screen'; lid.add(scr);   // named: an AI plate can play on it (plates.js)
  g.userData.animate = (t) => {   // a revenue dashboard: bars grow, a counter ticks
    const { ctx: c, w, h } = screenTex.userData, k = Math.min(1, Math.max(0, (t - 0.3) / 2.5));   // t: seconds into the shot
    if (show.draw) { c.save(); show.draw(c, w, h, t); c.restore(); screenTex.needsUpdate = true; return; }
    c.textAlign = 'left';
    if (!show.title && !show.value) { const wp = c.createLinearGradient(0, 0, w, h); wp.addColorStop(0, '#1E3A8A'); wp.addColorStop(1, '#0B1226'); c.fillStyle = wp; c.fillRect(0, 0, w, h);
      for (const [x0, y0, ww, hh] of [[140, 150, 620, 420], [820, 260, 640, 480]]) { c.fillStyle = 'rgba(240,244,250,0.92)'; c.beginPath(); c.roundRect(x0, y0, ww, hh, 18); c.fill(); c.fillStyle = 'rgba(20,30,50,0.12)';
        for (let i = 0; i < 6; i++) c.fillRect(x0 + 40, y0 + 80 + i * 52, (ww - 80) * (0.5 + 0.5 * hash(i + x0)), 18); }
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.roundRect(w / 2 - 330, h - 110, 660, 80, 24); c.fill(); screenTex.needsUpdate = true; return; }
    c.fillStyle = '#0E1320'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFFFFF'; c.font = '900 56px Inter'; c.fillText(String(show.title || ''), 70, 110);
    const v = countText(String(show.value || ''), k); let fs = 120; do { c.font = `900 ${fs}px Inter`; fs -= 6; } while (fs > 50 && c.measureText(v).width > w - 160); c.fillStyle = '#34D27A'; c.fillText(v, 70, 260);
    c.fillStyle = '#1E2638'; c.beginPath(); c.roundRect(70, 520, w - 140, 90, 45); c.fill();   // one meter that fills: the figure, not a made-up revenue chart
    c.fillStyle = '#3A7BD5'; c.beginPath(); c.roundRect(70, 520, Math.max(90, (w - 140) * 0.8 * k), 90, 45); c.fill();
    screenTex.needsUpdate = true;
  };
  return g;
}

/** a spreadsheet screen painter for laptop({ draw }) (2026-11-24, "data inside the world", after Tapri Economist's salary sheet
 *  on a laptop): { title, cols: [...], rows: [[...], ...], hi: { row, at, color } }. Rows fill in one after another from
 *  t = 0.3 s; at hi.at (shot seconds) the row lights up. Numbers are right-aligned; "-" values red, "+" values green. Sized
 *  to read from an over-the-shoulder camera: keep it to about 7 rows of 3-4 short columns. */
export function sheet({ title = '', cols = [], rows = [], hi = null } = {}) {
  return (c, w, h, t) => {
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1E7A46'; c.fillRect(0, 0, w, 96); c.fillStyle = '#FFFFFF'; c.font = '800 46px Inter'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(String(title), 40, 50, w - 80);
    c.fillStyle = '#F1F3F4'; c.fillRect(0, 96, w, 56); c.fillStyle = '#5F6368'; c.font = '700 30px Inter';   // the column letters and the row numbers
    const n = Math.max(1, cols.length), gx = 70, cw = (w - gx) / n, rh = Math.min(118, (h - 152 - 40) / (rows.length + 1));
    for (let j = 0; j < n; j++) { c.textAlign = 'center'; c.fillText(String.fromCharCode(65 + j), gx + cw * (j + 0.5), 125); }
    const cell = (txt, j, y, bold, color) => { const num = /^[-+$€£₹]?\s*[\d.,]+%?$|^[-+]?[$€£₹]/.test(txt); c.font = `${bold ? 800 : 600} ${Math.round(rh * 0.42)}px Inter`; c.fillStyle = color || (num && /^-/.test(txt) ? '#C5221F' : num && /^\+/.test(txt) ? '#188038' : '#202124');
      c.textAlign = num && j > 0 ? 'right' : 'left'; c.fillText(txt, num && j > 0 ? gx + cw * (j + 1) - 26 : gx + cw * j + 26, y, cw - 40); };
    const y0 = 152, show = Math.floor(Math.max(0, t - 0.3) / 0.22);   // a row appears every 0.22 s
    for (let i = 0; i <= rows.length; i++) {
      const y = y0 + i * rh, lit = hi && i - 1 === hi.row && t >= hi.at; if (i > 0 && i - 1 >= show) break;
      c.fillStyle = i === 0 ? '#E8F0FE' : lit ? (hi.color || '#F5B800') : i % 2 ? '#FFFFFF' : '#F8F9FA'; c.fillRect(gx, y, w - gx, rh);   // a pale yellow highlight vanished in the screen's glow
      c.fillStyle = '#5F6368'; c.font = '700 28px Inter'; c.textAlign = 'center'; c.fillText(String(i + 1), gx / 2, y + rh / 2);
      (i === 0 ? cols : rows[i - 1]).forEach((v, j) => cell(String(v), j, y + rh / 2, i === 0 || lit));
    }
    c.strokeStyle = '#DADCE0'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i <= Math.min(rows.length, show) + 1; i++) { c.moveTo(0, y0 + i * rh); c.lineTo(w, y0 + i * rh); }
    for (let j = 0; j <= n; j++) { c.moveTo(gx + cw * j, 96); c.lineTo(gx + cw * j, y0 + (Math.min(rows.length, show) + 1) * rh); }
    c.stroke();
  };
}

/** a drinking glass with water and ice: real refraction (transmission), a thick base, a meniscus */
export function waterGlass() {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.03, ior: 1.5, roughness: 0.0, metalness: 0, clearcoat: 1, specularIntensity: 1, envMapIntensity: 1.6 });
  const outer = [[0, 0], [0.3, 0], [0.315, 0.012], [0.34, 0.9], [0.332, 0.905], [0.322, 0.9], [0.3, 0.07], [0, 0.07]].map(([r, y]) => new THREE.Vector2(r, y));   // thin wall, thick base
  const glass = new THREE.Mesh(new THREE.LatheGeometry(outer, 128), glassMat); glass.castShadow = true; g.add(glass);
  const waterMat = new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.5, ior: 1.33, roughness: 0.02, attenuationColor: '#6FB6E0', attenuationDistance: 0.45, envMapIntensity: 1.4 });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.3, 0.52, 128), waterMat); water.position.y = 0.33; g.add(water);
  const surface = new THREE.Mesh(new THREE.CircleGeometry(0.316, 96), new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', metalness: 0, roughness: 0.02, transmission: 0.6, ior: 1.33, envMapIntensity: 2 }));
  surface.rotation.x = -Math.PI / 2; surface.position.y = 0.592; g.add(surface);   // a bright meniscus that catches the light
  [[0.07, 0.62, 0.04, 0.3], [-0.09, 0.6, -0.07, 1.1], [0.0, 0.66, -0.12, 2.0]].forEach(([x, y, z, r]) => {   // ice floats at the surface, so it shows
    const ice = roundedBox(0.16, 0.14, 0.16, 0.03, new THREE.MeshPhysicalMaterial({ color: '#F4FBFF', transmission: 0.85, thickness: 0.15, ior: 1.31, roughness: 0.18, envMapIntensity: 1.5 }), 0.02);
    ice.position.set(x, y, z); ice.rotation.set(r * 0.2, r, r * 0.15); g.add(ice);
  });
  return g;
}

/** a glossy ceramic mug with coffee and crema */
export function mug() {
  const g = new THREE.Group(), ceramic = new THREE.MeshPhysicalMaterial({ color: '#F3F1EC', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
  const prof = [[0, 0], [0.28, 0], [0.3, 0.02], [0.31, 0.6], [0.29, 0.6], [0.28, 0.04], [0, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 96), ceramic));
  const handle = mesh(new THREE.TorusGeometry(0.15, 0.035, 24, 64, Math.PI * 1.2), ceramic); handle.position.set(0.33, 0.32, 0); handle.rotation.z = -Math.PI * 0.6; g.add(handle);
  const crema = canvasTex(512, 512, (x, W, H) => { const r = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); r.addColorStop(0, '#C58A55'); r.addColorStop(0.6, '#8A5530'); r.addColorStop(1, '#3B2114'); x.fillStyle = r; x.fillRect(0, 0, W, H); });
  const coffee = mesh(new THREE.CircleGeometry(0.285, 64), new THREE.MeshPhysicalMaterial({ map: crema, roughness: 0.25, clearcoat: 0.6 }), false); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.52; g.add(coffee);
  return g;
}

/** a metal bank card: brushed gradient face, embossed number, gold chip with contacts, contactless mark */
export function bankCard() {
  const face = canvasTex(1712, 1080, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1C2541'); gr.addColorStop(1, '#0B132B'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < H; i += 3) { x.fillStyle = `rgba(255,255,255,${0.015 + 0.02 * hash(i)})`; x.fillRect(0, i, W, 1); }
    x.fillStyle = '#E8EAF0'; x.font = '900 90px Inter'; x.fillText('PEEL BANK', 110, 190);
    x.font = '800 104px Inter'; x.letterSpacing = '12px'; x.fillText('4921  0057  2026  1121', 110, 760); x.letterSpacing = '0px';
    x.font = '800 54px Inter'; x.fillText('A. HOLDER        12/30', 110, 900);
    x.strokeStyle = '#E8EAF0'; x.lineWidth = 12; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(1450, 460, 40 + i * 34, -0.7, 0.7); x.stroke(); }
  });
  const g = new THREE.Group();
  const body = roundedBox(0.856, 0.54, 0.012, 0.035, new THREE.MeshPhysicalMaterial({ color: '#202638', metalness: 0.8, roughness: 0.35 }), 0.003); g.add(body);
  const front = mesh(new THREE.PlaneGeometry(0.85, 0.534), new THREE.MeshPhysicalMaterial({ map: face, bumpMap: face, bumpScale: 0.6, metalness: 0.6, roughness: 0.32, clearcoat: 0.8 }), false); front.position.z = 0.0062; g.add(front);
  const chipTex = canvasTex(256, 200, (x, W, H) => { x.fillStyle = '#E2B65A'; x.fillRect(0, 0, W, H); x.strokeStyle = '#9C7426'; x.lineWidth = 6;
    x.strokeRect(10, 10, W - 20, H - 20); x.beginPath(); x.moveTo(W / 2, 10); x.lineTo(W / 2, H - 10); x.moveTo(10, H / 3); x.lineTo(W - 10, H / 3); x.moveTo(10, 2 * H / 3); x.lineTo(W - 10, 2 * H / 3); x.stroke(); });
  const chip = roundedBox(0.1, 0.08, 0.003, 0.012, new THREE.MeshPhysicalMaterial({ map: chipTex, metalness: 1, roughness: 0.22 }), 0.001); chip.position.set(-0.27, 0.04, 0.007); g.add(chip);
  return g;
}

// ---------- the vault: gold bars and banknote bundles ----------
/** a trapezoid gold bar with a stamped top (bump), instanced into stacks by the caller */
export function goldBarGeometryAndMaterial() {
  const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.42, 0.16), new THREE.Vector2(-0.42, 0.16)]);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 }); geo.translate(0, 0, -0.21);
  const stamp = canvasTex(1024, 512, (x, W, H) => { x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = '900 90px Inter';
    x.fillText('FINE GOLD', W / 2, 170); x.font = '900 120px Inter'; x.fillText('999.9', W / 2, 310); x.font = '800 60px Inter'; x.fillText('1 KG  ·  PTS', W / 2, 410);
    x.strokeStyle = '#FFFFFF'; x.lineWidth = 10; x.strokeRect(60, 40, W - 120, H - 80); }, false);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#E8B54A', metalness: 1, roughness: 0.2, bumpMap: stamp, bumpScale: 1.6 });
  return { geo, mat };
}
/** a bundle of banknotes: a generic note design (not any real currency), a paper band, ragged stacked edges */
export function cashBundle() {
  const note = canvasTex(1024, 440, (x, W, H) => { x.fillStyle = '#C9DCC0'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(40,90,60,${0.15 + 0.15 * hash(i)})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(W / 2, H / 2, 40 + i * 3, 20 + i * 1.3, 0, 0, 7); x.stroke(); }   // guilloche
    x.fillStyle = '#244E36'; x.font = '900 120px Inter'; x.fillText('100', 40, 140); x.fillText('100', W - 260, H - 40); x.font = '900 46px Inter'; x.textAlign = 'center'; x.fillText('PEEL THE STACK', W / 2, 60);
    x.strokeStyle = '#244E36'; x.lineWidth = 8; x.strokeRect(14, 14, W - 28, H - 28); });
  const g = new THREE.Group(), paper = new THREE.MeshPhysicalMaterial({ map: note, roughness: 0.75, sheen: 0.3 });
  for (let i = 0; i < 12; i++) { const n = mesh(new THREE.BoxGeometry(0.62, 0.006, 0.27), paper); n.position.set((hash(i) - 0.5) * 0.012, i * 0.0065, (hash(i + 4) - 0.5) * 0.01); n.rotation.y = (hash(i + 8) - 0.5) * 0.02; g.add(n); }
  const band = mesh(new THREE.BoxGeometry(0.1, 0.085, 0.276), new THREE.MeshPhysicalMaterial({ color: '#E9DFC8', roughness: 0.7 })); band.position.y = 0.038; g.add(band);
  return g;
}

// ---------- semiconductors: a wafer, a packaged chip, a clean-room fab bay, a route map, a framed photo ----------
/** a 300 mm silicon wafer: mirror-polished, rainbow thin-film sheen (iridescence), a grid of dies, the orientation notch */
export function wafer() {
  const g = new THREE.Group();
  const dies = canvasTex(2048, 2048, (x, W, H) => {
    x.fillStyle = '#6E7480'; x.fillRect(0, 0, W, H); const c = W / 2, R = W / 2 - 8, s = 64;
    for (let i = 0; i < W / s; i++) for (let j = 0; j < H / s; j++) {
      const px = i * s, py = j * s; if (Math.hypot(px + s / 2 - c, py + s / 2 - c) > R - s * 0.75) continue;
      x.fillStyle = `hsl(${205 + 20 * hash(i * 7 + j)}, 12%, ${40 + 10 * hash(i * 31 + j)}%)`; x.fillRect(px + 3, py + 3, s - 6, s - 6);   // silvery dies: per-die rainbow hues read as a disco ball
      x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(px + 10, py + 10, s - 30, 6); x.fillRect(px + 10, py + 24, s - 40, 4);   // circuit blocks inside each die
    }
  });
  const disc = mesh(new THREE.CylinderGeometry(1, 1, 0.012, 192), [
    new THREE.MeshPhysicalMaterial({ color: '#9BA2AE', metalness: 1, roughness: 0.15 }),
    new THREE.MeshPhysicalMaterial({ map: dies, metalness: 0.45, roughness: 0.22, iridescence: 0.35, iridescenceIOR: 1.35, iridescenceThicknessRange: [150, 650], clearcoat: 0.6 }),
    new THREE.MeshPhysicalMaterial({ color: '#8E949E', metalness: 1, roughness: 0.25 })]);
  g.add(disc); return g;
}
/** a packaged AI accelerator: green substrate, a mirror-finish lid with laser-etched markings, tiny capacitors, gold pads */
export function chip() {
  const g = new THREE.Group();
  const sub = roundedBox(1.2, 1.2, 0.05, 0.04, new THREE.MeshPhysicalMaterial({ color: '#1F5A33', roughness: 0.45, clearcoat: 0.5 }), 0.01); sub.rotation.x = -Math.PI / 2; g.add(sub);
  const etch = canvasTex(1024, 1024, (x, W, H) => { x.fillStyle = '#C9CED6'; x.fillRect(0, 0, W, H); for (let i = 0; i < H; i += 2) { x.fillStyle = `rgba(255,255,255,${0.05 * hash(i)})`; x.fillRect(0, i, W, 1); }
    x.fillStyle = 'rgba(30,34,40,0.75)'; x.font = '900 120px Inter'; x.textAlign = 'center'; x.fillText('PTS', W / 2, 440); x.font = '800 56px Inter'; x.fillText('AI ACCELERATOR  N3', W / 2, 560); x.fillText('2026  ·  TAIWAN', W / 2, 640); });
  const lid = roundedBox(0.82, 0.82, 0.06, 0.06, new THREE.MeshPhysicalMaterial({ map: etch, metalness: 1, roughness: 0.18 }), 0.012); lid.rotation.x = -Math.PI / 2; lid.position.y = 0.055; g.add(lid);
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.02, 0.018), new THREE.MeshPhysicalMaterial({ color: '#8C6A3F', metalness: 0.5, roughness: 0.4 }), 64); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 64; i++) { const side = i % 4, k = Math.floor(i / 4) / 16 - 0.47; const [x, z] = [[k, -0.53], [k, 0.53], [-0.53, k], [0.53, k]][side]; m4.makeTranslation(x, 0.035, z); caps.setMatrixAt(i, m4); }
  caps.castShadow = true; g.add(caps); return g;
}
/** an abstract route map: a dark grid, glowing pins with labels drawn by the caller, an arc that draws itself (k 0..1) */
export function routeMap(points) {
  const g = new THREE.Group();
  const grid = canvasTex(1024, 1024, (x, W, H) => { x.fillStyle = '#0B1220'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(90,140,220,0.18)'; x.lineWidth = 2; for (let i = 0; i <= W; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); } });
  const plane = mesh(new THREE.PlaneGeometry(12, 7), new THREE.MeshPhysicalMaterial({ map: grid, roughness: 0.6, metalness: 0.2 })); plane.rotation.x = -Math.PI / 2; g.add(plane);
  const pins = points.map(([x, z, c]) => { const p = new THREE.Group(); p.position.set(x, 0, z);
    const base = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 48), new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: 2 }), false); p.add(base);
    const stem = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 12), MAT.chrome()); stem.position.y = 0.3; p.add(stem);
    const head = mesh(new THREE.SphereGeometry(0.09, 32, 16), new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: 5 }), false); head.position.y = 0.62; p.add(head); g.add(p); return p; });
  const [a, b] = points, mid = new THREE.Vector3((a[0] + b[0]) / 2, 1.8, (a[1] + b[1]) / 2);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], 0.62, a[1]), mid, new THREE.Vector3(b[0], 0.62, b[1]));
  const tube = new THREE.TubeGeometry(curve, 128, 0.025, 12), arc = mesh(tube, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFD23F', emissiveIntensity: 4 }), false); g.add(arc);
  const total = tube.index.count; g.userData = { pins, setArc: (k) => tube.setDrawRange(0, Math.floor(total * Math.min(1, Math.max(0, k)) / 3) * 3) };
  g.userData.setArc(0); return g;
}
/** a real photo in a museum frame on a dark wall, with a small plaque (the photo is loaded by the caller) */
export function photoFrame(image, aspect = 0.75) {
  const g = new THREE.Group(), w = 1.6, h = w / aspect;
  const tex = new THREE.Texture(image); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.needsUpdate = true;
  const frame = roundedBox(w + 0.22, h + 0.22, 0.08, 0.02, new THREE.MeshPhysicalMaterial({ color: '#1A1410', roughness: 0.4, clearcoat: 0.6 }), 0.01); g.add(frame);
  const matte = mesh(new THREE.PlaneGeometry(w + 0.12, h + 0.12), new THREE.MeshStandardMaterial({ color: '#F2EFE8', roughness: 0.9 }), false); matte.position.z = 0.041; g.add(matte);
  const pic = mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), false); pic.position.z = 0.043; g.add(pic);
  const glass = mesh(new THREE.PlaneGeometry(w + 0.12, h + 0.12), new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.03, roughness: 0, metalness: 0, clearcoat: 1 }), false); glass.position.z = 0.047; g.add(glass);
  // fit the photo inside the frame without stretching (cover crop, anchored a little above centre for faces)
  const ia = image.width / image.height, fa = w / h;
  if (ia > fa) { tex.repeat.set(fa / ia, 1); tex.offset.set((1 - fa / ia) / 2, 0); } else { tex.repeat.set(1, ia / fa); tex.offset.set(0, (1 - ia / fa) * 0.75); }
  g.userData.size = [w, h]; return g;
}

// ---------- story objects (2026-11-21, owner: "few objects and irrelevant ones": every line shows what it says) ----------
/** a 3D price tag on a string, hung from `anchor` (a Vector3); text drawn on both faces */
export function priceTag(text, color = '#E4473B') {
  const g = new THREE.Group();
  const tex = canvasTex(512, 256, (x, W, H) => { x.fillStyle = color; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = 110; do { x.font = `900 ${fs}px Inter`; fs -= 6; } while (fs > 40 && x.measureText(text).width > W - 120);   // long tags shrink to fit instead of running off the edge
    x.fillText(text, W / 2 + 26, H / 2 + 6);
    x.fillStyle = '#F5F1E8'; x.beginPath(); x.arc(46, H / 2, 18, 0, 7); x.fill(); });
  const shape = new THREE.Shape([new THREE.Vector2(-0.6, -0.25), new THREE.Vector2(0.5, -0.25), new THREE.Vector2(0.62, 0), new THREE.Vector2(0.5, 0.25), new THREE.Vector2(-0.6, 0.25)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 }); geo.translate(0, 0, -0.01);
  const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 0.6) / 1.22, (pos.getY(i) + 0.25) / 0.5);
  const tag = mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, clearcoat: 0.4 })); tag.scale.setScalar(0.6); tag.position.set(0.32, -0.6, 0); g.add(tag);   // hangs level from its hole so the price reads left to right (a vertical tag cut its text)
  const string = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 8), new THREE.MeshStandardMaterial({ color: '#E8E2D0', roughness: 0.8 }), false); string.position.y = -0.3; g.add(string);
  g.userData.swing = (t) => { g.rotation.z = Math.sin(t * 2.2) * 0.12 * Math.exp(-t * 0.6); };
  return g;
}
/** Taiwan as a raised island in a dark sea, with the China coast to the west (simplified outline, for illustration) */
const TAIWAN = [[121.54, 25.30], [121.92, 25.03], [121.85, 24.6], [121.6, 24.0], [121.5, 23.5], [121.3, 22.9], [121.0, 22.5], [120.85, 21.9], [120.7, 22.0], [120.6, 22.4],
  [120.3, 22.6], [120.15, 23.0], [120.1, 23.4], [120.2, 23.8], [120.5, 24.3], [120.9, 24.8], [121.1, 25.05], [121.4, 25.2]];
export const geo = (lon, lat) => [(lon - 121) * 1.6, -(lat - 23.7) * 1.6];   // lon/lat → scene x, z
export function taiwanMap() {
  const g = new THREE.Group();
  const sea = mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshPhysicalMaterial({ color: '#0B2236', roughness: 0.25, metalness: 0.1, clearcoat: 0.6 })); sea.rotation.x = -Math.PI / 2; g.add(sea);
  const land = (pts, color, h) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2 }),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.7 })); m.rotation.x = -Math.PI / 2; g.add(m); return m; };
  land(TAIWAN.map(([lon, lat]) => geo(lon, lat)), '#5E8F5A', 0.12);
  land([[-10, -8], [-2.6, -8], [-2.2, -4], [-2.9, -1.5], [-3.6, 1.5], [-4.6, 4.5], [-10, 8]], '#4A5A48', 0.08);   // the mainland coast, stylised
  return g;
}
/** a phone seen from the back with the back glass gone: board, battery, and the main chip glowing */
export function phoneXray() {
  const g = new THREE.Group();
  const frame = roundedBox(0.78, 1.62, 0.08, 0.13, MAT.titanium(), 0.018); g.add(frame);
  const inside = roundedBox(0.7, 1.54, 0.01, 0.1, new THREE.MeshStandardMaterial({ color: '#0C0E12' }), 0.003); inside.position.z = -0.03; g.add(inside);
  const board = roundedBox(0.58, 0.62, 0.02, 0.04, MAT.pcb(), 0.004); board.position.set(0, 0.42, -0.045); g.add(board);
  const battery = roundedBox(0.56, 0.72, 0.03, 0.05, new THREE.MeshPhysicalMaterial({ color: '#2B2F36', roughness: 0.5, clearcoat: 0.3 }), 0.006); battery.position.set(0, -0.3, -0.05); g.add(battery);
  const soc = roundedBox(0.16, 0.16, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: '#111', emissive: '#35D0FF', emissiveIntensity: 1.6 }), 0.003); soc.position.set(0, 0.45, -0.06); g.add(soc);
  for (let i = 0; i < 9; i++) { const c = mesh(new THREE.BoxGeometry(0.05 + hash(i) * 0.06, 0.04 + hash(i + 3) * 0.05, 0.015), new THREE.MeshStandardMaterial({ color: '#1A1C20', roughness: 0.4 }), false); c.position.set(-0.22 + (i % 3) * 0.22, 0.6 - Math.floor(i / 3) * 0.13, -0.058); if (Math.abs(c.position.x) > 0.05 || Math.abs(c.position.y - 0.45) > 0.1) g.add(c); }
  g.rotation.y = Math.PI; g.userData.chip = soc; return g;
}
/** an AI chip package (2.5D, CoWoS-style): a silicon interposer, the big processor die, stacks of memory beside it */
export function aiPackage() {
  const g = new THREE.Group();
  const sub = roundedBox(1.6, 1.3, 0.06, 0.05, new THREE.MeshPhysicalMaterial({ color: '#1F5A33', roughness: 0.45, clearcoat: 0.5 }), 0.01); sub.rotation.x = -Math.PI / 2; g.add(sub);
  const inter = mesh(new THREE.BoxGeometry(1.25, 0.02, 0.95), new THREE.MeshPhysicalMaterial({ color: '#8E949E', metalness: 0.9, roughness: 0.25, iridescence: 0.15, iridescenceIOR: 1.3 })); inter.position.y = 0.04; g.add(inter);   // strong iridescence turned magenta under the bright studio
  const die = roundedBox(0.55, 0.62, 0.05, 0.015, new THREE.MeshPhysicalMaterial({ color: '#2A2E36', metalness: 0.6, roughness: 0.25, clearcoat: 1 }), 0.005); die.rotation.x = -Math.PI / 2; die.position.y = 0.075; g.add(die);
  const hbm = [];
  for (const x of [-0.45, 0.45]) for (const z of [-0.3, 0, 0.3]) { const st = new THREE.Group();
    for (let k = 0; k < 8; k++) { const l = mesh(new THREE.BoxGeometry(0.18, 0.012, 0.24), new THREE.MeshPhysicalMaterial({ color: k % 2 ? '#5A6170' : '#6C7484', metalness: 0.7, roughness: 0.3 })); l.position.y = 0.06 + k * 0.013; st.add(l); }
    st.position.set(x, 0, z); g.add(st); hbm.push(st); }
  g.userData = { die, hbm }; return g;
}
/** a desk calendar whose pages fly off one by one (k 0..1 over three months) */
export function calendar(months = ['JAN', 'FEB', 'MAR', 'APR']) {
  const g = new THREE.Group(), pages = [];
  const base = roundedBox(1.0, 0.12, 0.6, 0.03, new THREE.MeshPhysicalMaterial({ color: '#2B2F36', roughness: 0.4, clearcoat: 0.5 }), 0.01); base.position.y = 0.06; g.add(base);
  months.slice().reverse().forEach((m, i) => {
    const tex = canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#FAF8F3'; x.fillRect(0, 0, W, H); x.fillStyle = '#E4473B'; x.fillRect(0, 0, W, 120); x.fillStyle = '#FFF'; x.textAlign = 'center'; let fs = 90; do { x.font = `900 ${fs}px Inter`; fs -= 6; } while (fs > 36 && x.measureText(m).width > W - 40); x.fillText(m, W / 2, 60 + fs * 0.4);
      x.fillStyle = '#9AA0AA'; x.font = '800 34px Inter'; for (let d = 0; d < 30; d++) x.fillText(String(d + 1), 60 + (d % 7) * 66, 190 + Math.floor(d / 7) * 64); });
    const p = mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 })); p.position.set(0, 0.6, 0.05 + i * 0.002); p.rotation.x = -0.12; g.add(p); pages.unshift(p);
  });
  g.userData.flip = (k) => pages.slice(0, -1).forEach((p, i) => { const u = Math.min(1, Math.max(0, k * (pages.length - 1) - i)); p.position.set(u * 1.6, 0.6 + Math.sin(u * Math.PI) * 0.8, 0.05 + u * 0.6); p.rotation.set(-0.12 - u * 1.2, 0, -u * 0.8); p.visible = u < 1; });
  g.userData.flip(0); return g;
}
/** Olympic swimming pools (about 2,500 tonnes of water each) in a grid; n of them fill as k goes 0..1 */
export function pools(n = 60, cols = 10) {
  const g = new THREE.Group(), water = [], concrete = new THREE.MeshStandardMaterial({ color: '#D9DDE2', roughness: 0.7 });
  const wMat = new THREE.MeshPhysicalMaterial({ color: '#2E9FD6', roughness: 0.08, metalness: 0, transmission: 0.3, clearcoat: 1, emissive: '#0A3A5A', emissiveIntensity: 0.4 });
  for (let i = 0; i < n; i++) { const x = (i % cols - (cols - 1) / 2) * 0.62, z = (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * 0.36;
    const rim = mesh(new THREE.BoxGeometry(0.56, 0.06, 0.3), concrete); rim.position.set(x, 0.03, z); g.add(rim);
    const w = mesh(new THREE.BoxGeometry(0.5, 0.02, 0.24), wMat, false); w.position.set(x, 0.055, z); w.visible = false; g.add(w); water.push(w); }
  g.userData.fill = (k) => water.forEach((w, i) => { w.visible = i < Math.round(k * n); }); return g;
}
/** high-voltage pylons in a row with glowing cables, for electricity */
export function pylons(n = 5) {
  const g = new THREE.Group(), steel = new THREE.MeshPhysicalMaterial({ color: '#8E949E', metalness: 0.9, roughness: 0.4 }), cableMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFD23F', emissiveIntensity: 3 });
  for (let i = 0; i < n; i++) { const p = new THREE.Group(); p.position.set(-6 + i * 3, 0, -i * 1.2);
    for (const [x, z] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { const leg = mesh(new THREE.CylinderGeometry(0.03, 0.05, 3.2, 6), steel); leg.position.set(x * 0.6, 1.6, z * 0.6); leg.rotation.set(z * 0.18, 0, -x * 0.18); p.add(leg); }
    for (const y of [2.6, 3.1]) { const arm = mesh(new THREE.BoxGeometry(1.6, 0.05, 0.05), steel); arm.position.y = y; p.add(arm); }
    g.add(p); }
  for (let i = 0; i < n - 1; i++) for (const [dx, y] of [[-0.75, 2.58], [0.75, 2.58], [-0.75, 3.08], [0.75, 3.08]]) {
    const a = new THREE.Vector3(-6 + i * 3 + dx, y, -i * 1.2), b = new THREE.Vector3(-6 + (i + 1) * 3 + dx, y, -(i + 1) * 1.2), mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.35;
    g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 32, 0.012, 6), cableMat, false)); }
  return g;
}
// ---------- memory (2026-11-21, the AI memory-shortage video) ----------
/** a DDR5 memory stick: PCB, eight memory chips, a finned heat spreader on one side, gold edge contacts, the key notch */
export function ramStick({ spreader = true } = {}) {
  const g = new THREE.Group();
  const pcb = roundedBox(2.6, 0.62, 0.03, 0.02, MAT.pcb(), 0.004); g.add(pcb);
  const chipMat = new THREE.MeshPhysicalMaterial({ color: '#16181C', roughness: 0.35, clearcoat: 0.6 });
  for (let i = 0; i < 8; i++) { const c = roundedBox(0.24, 0.3, 0.02, 0.01, chipMat, 0.003); c.position.set(-1.05 + i * 0.3, 0.05, 0.025); g.add(c); }
  const gold = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.08, 0.034), MAT.gold(), 70), m4 = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) { const x = -1.22 + i * 0.035 + (i >= 35 ? 0.05 : 0); m4.makeTranslation(x, -0.27, 0); gold.setMatrixAt(i, m4); } g.add(gold);
  if (spreader) {
    const hs = roundedBox(2.5, 0.42, 0.03, 0.03, new THREE.MeshPhysicalMaterial({ color: '#2C3038', metalness: 0.9, roughness: 0.35, clearcoat: 0.4 }), 0.006); hs.position.set(0, 0.08, -0.035); g.add(hs);
    for (let i = 0; i < 18; i++) { const f = mesh(new THREE.BoxGeometry(0.06, 0.12, 0.05), MAT.gunmetal()); f.position.set(-1.15 + i * 0.135, 0.3, -0.04); g.add(f); }
    const strip = mesh(new THREE.BoxGeometry(2.3, 0.02, 0.01), MAT.glow('#35D0FF', 3), false); strip.position.set(0, 0.37, -0.03); g.add(strip);
  }
  return g;
}
/** HBM cut-away: a base logic die and twelve stacked DRAM dies joined by vertical through-silicon channels; animate(k) stacks them */
export function hbmStack(n = 12) {
  const g = new THREE.Group(), dies = [];
  const base = roundedBox(1.2, 1.0, 0.06, 0.02, new THREE.MeshPhysicalMaterial({ color: '#2A3A50', metalness: 0.6, roughness: 0.3 }), 0.005); base.rotation.x = -Math.PI / 2; g.add(base);
  const dieMat = new THREE.MeshPhysicalMaterial({ color: '#8E949E', metalness: 0.9, roughness: 0.2, iridescence: 0.7, iridescenceIOR: 1.3 });
  for (let i = 0; i < n; i++) { const d = mesh(new THREE.BoxGeometry(1.1, 0.045, 0.9), dieMat); g.add(d); dies.push(d); }
  const tsv = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#F2B01E', emissiveIntensity: 2.5 }), 24), m4 = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) { m4.compose(new THREE.Vector3(-0.45 + (i % 6) * 0.18, 0.4, -0.3 + Math.floor(i / 6) * 0.2), new THREE.Quaternion(), new THREE.Vector3(1, 0.75, 1)); tsv.setMatrixAt(i, m4); } g.add(tsv);
  g.userData.animate = (k) => { dies.forEach((d, i) => { const u = Math.min(1, Math.max(0, k * n - i)); d.position.y = 0.06 + i * 0.062 + (1 - u) * 1.2; d.visible = u > 0; }); tsv.scale.y = Math.max(0.001, Math.min(1, k * 1.2)); };
  g.userData.animate(1); return g;
}
/** one wafer cut into dies of a given size (mm, on a 300 mm wafer): to compare how many chips fit */
export function dieWafer(dieW, dieH, color = '#3A7BD5') {
  const tex = canvasTex(1024, 1024, (x, W, H) => {
    x.fillStyle = '#2A2E36'; x.fillRect(0, 0, W, H); const s = W / 300, c = W / 2;   // dark streets between dies: on a pale grey the grid vanished and the wafer read as a ball
    for (let px = -150; px < 150; px += dieW) for (let py = -150; py < 150; py += dieH) {
      if ([[px, py], [px + dieW, py], [px, py + dieH], [px + dieW, py + dieH]].some(([a, b]) => Math.hypot(a, b) > 149)) continue;   // whole dies only
      x.fillStyle = color; x.fillRect(c + px * s + 3, c + py * s + 3, dieW * s - 6, dieH * s - 6);
    }
  });
  const g = new THREE.Group();
  const disc = mesh(new THREE.CylinderGeometry(1, 1, 0.012, 160), [new THREE.MeshPhysicalMaterial({ color: '#9BA2AE', metalness: 1, roughness: 0.15 }),
    new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.3, roughness: 0.35, iridescence: 0.2, iridescenceIOR: 1.3, clearcoat: 0.4 })   /* a glossier face hid the die grid under reflections (2026-11-22) */, new THREE.MeshPhysicalMaterial({ color: '#8E949E', metalness: 1, roughness: 0.25 })]);
  g.add(disc); return g;
}
/** a small single-board computer (generic, no brand look): green board, processor, memory chip, ports, pin header */
export function boardComputer() {
  const g = new THREE.Group();
  const pcb = roundedBox(1.7, 1.1, 0.03, 0.06, new THREE.MeshPhysicalMaterial({ color: '#1F6E3A', roughness: 0.45, clearcoat: 0.5 }), 0.004); pcb.rotation.x = -Math.PI / 2; g.add(pcb);
  const soc = roundedBox(0.28, 0.28, 0.03, 0.02, new THREE.MeshPhysicalMaterial({ color: '#B9BEC6', metalness: 0.9, roughness: 0.3 }), 0.004); soc.rotation.x = -Math.PI / 2; soc.position.set(-0.25, 0.035, -0.05); g.add(soc);
  const ram = roundedBox(0.3, 0.22, 0.025, 0.015, new THREE.MeshPhysicalMaterial({ color: '#16181C', roughness: 0.35, clearcoat: 0.6 }), 0.003); ram.rotation.x = -Math.PI / 2; ram.position.set(0.15, 0.03, -0.05); g.add(ram);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.08, 0.018), MAT.gold(), 40), m4 = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) { m4.makeTranslation(-0.68 + (i % 20) * 0.07, 0.055, -0.46 + Math.floor(i / 20) * 0.07); pins.setMatrixAt(i, m4); } g.add(pins);
  for (const [x, z, w, h, d] of [[0.72, 0.25, 0.25, 0.18, 0.22], [0.72, -0.05, 0.25, 0.18, 0.22], [0.72, -0.33, 0.22, 0.15, 0.18], [-0.45, 0.48, 0.18, 0.08, 0.12], [-0.15, 0.48, 0.18, 0.08, 0.12]]) {
    const p = roundedBox(w, d, h, 0.015, MAT.alu(), 0.004); p.rotation.x = -Math.PI / 2; p.position.set(x, h / 2 + 0.015, z); g.add(p); }
  g.userData.ram = ram; return g;
}
/** a row of phones standing face-on, for price comparisons; the caller hangs tags on them. `show` is the screen (phone()):
 *  a line's own figures, or a plain lock screen by default (the row used to carry one video's "$581, +27.6%" on every use) */
export function phoneRow(n = 5, show = {}) {
  const g = new THREE.Group(); for (let i = 0; i < n; i++) { const p = phone(show); p.position.set((i - (n - 1) / 2) * 0.95, 0.86, -Math.abs(i - (n - 1) / 2) * 0.25); p.rotation.y = -(i - (n - 1) / 2) * 0.12; g.add(p); }
  return g;
}
