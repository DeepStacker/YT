// "How Google Maps knows about traffic" (pilot of the map-to-street look, 2026-11-21): one continuous camera move.
// A navigation-app map (route, ETA) turns red ahead of you; the camera tilts down into the same streets, now real
// (asphalt, buildings and vehicles from the model library); every car carries a phone sharing its speed; the cars slow
// and the street turns red; the camera rises to see every phone; the roads become a connected network for the AI and
// a chart shows this road's usual Friday and the predicted jam; back on the map you arrive on the predicted time.
// Every event is keyed to its spoken word (Wd); the picture is a pure function of film time.
import * as THREE from 'three';
import { mapTexture, streetTexture, buildings, vehicles, building, drive as driveCar, hash, AVE, ST, SIZE } from './core/city.js';
import { traffic } from './core/traffic.js';
import { V, clamp, lerp, ease, W, H } from './core/stage.js';
import { T, Wd, L } from './core/timing.js';
import { card, text, chip, subscribe } from './core/ui2d.js';

const smooth = (a, b, t) => ease(clamp((t - a) / Math.max(1e-3, b - a)));
const BLUE = '#1A73E8', RED = '#D93025', ORANGE = '#F29900', GREEN = '#188038';

// the route: north on Main Ave (x = 0) from the start, east on W 42nd St to the destination
const START = V(5.5, 0, 205), TURN = V(5.5, 0, -140), DEST = V(150, 0, -140);
const JAM = [70, -70];   // z range of the jam on Main Ave, northbound
const ROUTE = [START, TURN, DEST];
const routeLen = START.distanceTo(TURN) + TURN.distanceTo(DEST);
const routeAt = (s) => { const a = START.distanceTo(TURN); return s <= a ? START.clone().lerp(TURN, s / a) : TURN.clone().lerp(DEST, (s - a) / TURN.distanceTo(DEST)); };

function ribbon(points, width, y, color) {   // a flat strip along a polyline (the route line on the map)
  const pos = [], idx = [];
  points.forEach((p, i) => { const q = points[Math.min(i + 1, points.length - 1)], o = points[Math.max(i - 1, 0)], d = q.clone().sub(o).setY(0).normalize(), n = V(-d.z, 0, d.x).multiplyScalar(width / 2);
    pos.push(p.x + n.x, y, p.z + n.z, p.x - n.x, y, p.z - n.z); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
}
function dense(pts, step = 2) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const n = Math.ceil(pts[i].distanceTo(pts[i + 1]) / step); for (let k = 0; k < n; k++) out.push(pts[i].clone().lerp(pts[i + 1], k / n)); } out.push(pts.at(-1)); return out; }

// ---------- 2D interface, drawn over the 3D picture (screen pixels, 1080 x 1920) ----------
function navBanner(ctx, a, street, dist) {
  ctx.globalAlpha = a; card(ctx, 36, 120, 1008, 190, 34, '#0B6E4F');
  ctx.save(); ctx.translate(120, 215); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(34, -8); ctx.lineTo(12, -8); ctx.lineTo(12, 50); ctx.lineTo(-12, 50); ctx.lineTo(-12, -8); ctx.lineTo(-34, -8); ctx.closePath(); ctx.fill(); ctx.restore();
  text(ctx, dist, 200, 198, '700 44px Inter', 'rgba(255,255,255,0.85)'); text(ctx, street, 200, 262, '800 64px Inter', '#FFFFFF'); ctx.globalAlpha = 1;
}
function etaSheet(ctx, a, mins, red, sub, tag) {
  if (a <= 0) return; ctx.globalAlpha = a; card(ctx, 0, 1590, 1080, 360, 44, '#FFFFFF');
  ctx.fillStyle = '#DADCE0'; ctx.beginPath(); ctx.roundRect(500, 1612, 80, 10, 5); ctx.fill();
  if (mins) text(ctx, `${mins} min`, 70, 1726, '800 92px Inter', red ? RED : GREEN); text(ctx, sub, 70, mins ? 1796 : 1740, mins ? '600 42px Inter' : '800 52px Inter', mins ? '#5F6368' : GREEN);
  if (tag) { const k = tag.k; ctx.save(); ctx.globalAlpha = a * k; ctx.translate(760, 1690); ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); card(ctx, -150, -44, 300, 88, 44, RED, false); text(ctx, tag.s, 0, 16, '800 44px Inter', '#FFFFFF', 'center'); ctx.restore(); }
  ctx.globalAlpha = 1;
}
function toggle(ctx, a, on) {
  if (a <= 0) return; ctx.globalAlpha = a; card(ctx, 90, 170, 900, 150, 36, 'rgba(255,255,255,0.97)');
  ctx.save(); ctx.translate(165, 245); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(0, -10, 24, Math.PI, 0); ctx.lineTo(0, 34); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, -10, 9, 0, 7); ctx.fill(); ctx.restore();
  text(ctx, 'Location', 225, 262, '700 54px Inter', '#202124');
  const k = ease(on); ctx.fillStyle = k > 0.5 ? '#34C759' : '#D1D5DB'; ctx.beginPath(); ctx.roundRect(790, 207, 140, 76, 38); ctx.fill();
  ctx.fillStyle = '#FFF'; ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(828 + 64 * k, 245, 32, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
}
function chart(ctx, a, kHist, kLive, kPred, kMark) {   // this road's speed on Fridays 5-6 pm: past weeks, today so far, the prediction
  if (a <= 0) return; ctx.globalAlpha = a; const X = 70, Y = 150, Wc = 940, Hc = 560; card(ctx, X, Y, Wc, Hc, 36, 'rgba(255,255,255,0.97)');
  text(ctx, 'MAIN AVE · FRIDAYS, 5–6 PM', X + 44, Y + 74, '800 38px Inter', '#202124'); text(ctx, 'speed (mph)', X + 44, Y + 120, '600 30px Inter', '#5F6368');
  const px0 = X + 60, px1 = X + Wc - 50, py0 = Y + 160, py1 = Y + Hc - 70, sx = (u) => lerp(px0, px1, u), sy = (v) => lerp(py1, py0, v / 35);
  ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 2; for (const v of [0, 10, 20, 30]) { ctx.beginPath(); ctx.moveTo(px0, sy(v)); ctx.lineTo(px1, sy(v)); ctx.stroke(); text(ctx, String(v), px0 - 14, sy(v) + 10, '600 26px Inter', '#9AA0A6', 'right'); }
  for (const [u, s] of [[0, '5:00'], [0.5, '5:30'], [1, '6:00']]) text(ctx, s, sx(u), py1 + 46, '600 28px Inter', '#5F6368', 'center');
  const speed = (u, wk) => 27 - 19 * Math.exp(-Math.pow((u - 0.62 - (hash(wk) - 0.5) * 0.08) / 0.16, 2)) + (hash(wk * 9 + Math.floor(u * 30)) - 0.5) * 2.2;
  const curve = (f, u1, color, w, dash) => { ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= 60 * u1; i++) { const u = i / 60; (i ? ctx.lineTo : ctx.moveTo).call(ctx, sx(u), sy(f(u))); } ctx.stroke(); ctx.setLineDash([]); };
  for (let wk = 1; wk <= 8; wk++) if (kHist * 8 > wk - 1) curve((u) => speed(u, wk), Math.min(1, kHist * 8 - (wk - 1)), 'rgba(95,99,104,0.28)', 4);
  const now = 0.42; if (kLive > 0) curve((u) => speed(u, 0), now * kLive, BLUE, 9);
  if (kPred > 0) { ctx.save(); ctx.beginPath(); ctx.rect(sx(now), py0 - 20, (px1 - sx(now)) * kPred, py1 - py0 + 40); ctx.clip(); curve((u) => (u < now ? speed(u, 0) : 27 - 19 * Math.exp(-Math.pow((u - 0.62) / 0.16, 2))), 1, ORANGE, 9, [22, 14]); ctx.restore(); ctx.globalAlpha = a * kPred; text(ctx, 'AI prediction', sx(0.84), sy(31), '800 30px Inter', ORANGE, 'center'); ctx.globalAlpha = a; }
  if (kMark > 0) { ctx.globalAlpha = a * kMark; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(sx(0.62), sy(8), 16, 0, 7); ctx.fill(); chip(ctx, sx(0.62), sy(8) - 62, 'JAM AT 5:37', RED, a * kMark); }
  ctx.globalAlpha = 1;
}

export async function buildShots(script, E) {
  // a photographed sky (Poly Haven, CC0) lights the city and fills the background: real clouds, real colour bounce
  const skyEnv = await E.environment('hdri-sky-day'), scene = new THREE.Scene(); scene.environment = skyEnv; scene.environmentIntensity = 0.45; scene.background = skyEnv;
  const sky = new THREE.Color('#BCD3E8'), dusk = new THREE.Color('#1B2540'); scene.fog = new THREE.Fog(sky.clone(), 260, 900);
  // ground: the real street, the map picture over it (fades), the route line and the red jam glow
  const streetM = new THREE.MeshStandardMaterial({ map: streetTexture(), roughness: 0.82 }), street = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), streetM);
  street.rotation.x = -Math.PI / 2; street.receiveShadow = true; scene.add(street);
  const mapM = new THREE.MeshBasicMaterial({ map: mapTexture(), transparent: true, toneMapped: false, depthWrite: false }), map = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), mapM);
  map.rotation.x = -Math.PI / 2; map.position.y = 0.06; scene.add(map);
  const pts = dense(ROUTE), routeEdge = ribbon(pts, 19, 0.1, '#0B57D0'), route = ribbon(pts, 14, 0.12, '#FFFFFF'); routeEdge.renderOrder = route.renderOrder = 2; scene.add(routeEdge, route);
  const glowM = new THREE.MeshBasicMaterial({ color: '#FF2A1A', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(10, JAM[0] - JAM[1]), glowM); glow.rotation.x = -Math.PI / 2; glow.position.set(5.5, 0.15, (JAM[0] + JAM[1]) / 2); scene.add(glow);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: RED, toneMapped: false })); pin.position.copy(DEST).setY(6); scene.add(pin);
  const puck = new THREE.Group(); puck.add(new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.6, 40), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })),
    new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.8, 40), new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }))); scene.add(puck);
  // buildings: real models along Main Ave (what the camera sees), simpler blocks behind them
  const fill = buildings(); scene.add(fill); const fillOn = fill.children.filter((m) => Math.abs(m.position.x) >= 75);
  const front = new THREE.Group(), FRONT = ['bld-office', 'bld-oldnyc', 'bld-modern', 'bld-tower', 'bld-oldnyc', 'bld-office', 'bld-modern', 'bld-downtown'];
  const zs = [-280, ...ST, 280]; let n = 0;
  for (let j = 0; j < zs.length - 1; j++) for (const side of [-1, 1]) { const z0 = zs[j] + 7, z1 = zs[j + 1] - 7;
    for (let k = 0; k < 2; k++) { const b = await building(FRONT[(n++ * 3 + j) % FRONT.length], Math.min(28, (z1 - z0) / 2 - 2)); b.position.set(side * 30, 0, lerp(z0, z1, (k + 0.5) / 2)); b.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; front.add(b); } }
  scene.add(front);
  // light: a late-afternoon sun with long soft shadows, sky fill; at the end the city goes to dusk
  const sun = new THREE.DirectionalLight('#FFE9CC', 3.4); sun.position.set(-160, 190, 60); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 300, bottom: -300, near: 10, far: 900 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05; scene.add(sun);
  const hemi = new THREE.HemisphereLight('#CFE3F5', '#5F574C', 0.9); scene.add(hemi);
  // traffic: real vehicles in two lanes each way on Main Ave, each with a phone (a pulsing blue dot) sharing its speed
  const kinds = await vehicles(), pick = ['taxi', 'Sedan', 'SUV', 'Hatchback', 'Wagon', 'minivan', 'Compact', 'taxi', 'Pickup', 'Offroad', 'police_sedan', 'Sedan', 'citybus', 'Coupe', 'Sport'].filter((k) => kinds[k]);
  const cars = [], dotM = new THREE.MeshBasicMaterial({ color: '#4285F4', toneMapped: false }), ringM = new THREE.MeshBasicMaterial({ color: '#8AB4F8', transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 56; i++) {   // lane centres 2.75 m and 8.25 m from the centre line (two 5.5 m lanes each way; Americans drive on the right)
    const north = i % 2 === 0, lane = north ? (i % 4 === 0 ? 2.75 : 8.25) : (i % 4 === 1 ? -2.75 : -8.25), kind = pick[Math.floor(hash(i * 3.1) * pick.length)];
    const v = kinds[kind](); if (!north) v.rotation.y = Math.PI; scene.add(v);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), dotM), ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 32), ringM.clone()); ring.rotation.x = -Math.PI / 2;
    const h = new THREE.Box3().setFromObject(v).max.y; dot.position.y = h + 1.4; ring.position.y = h + 1.4; v.add(dot, ring);
    const len = new THREE.Box3().setFromObject(v).getSize(V(0, 0, 0)).z, perLane = Math.floor(i / 4);   // 14 cars per lane, spread round the 600 m loop
    cars.push({ v, dot, ring, north, lane, len, u0: -300 + perLane * (600 / 14) + hash(i * 5.3) * 12, vmax: 11 + hash(i * 7) * 3, kind });
  }
  // the AI's view: road segments as nodes, joined where they meet (DeepMind's graph of the road network)
  const nodes = [], net = new THREE.Group(); scene.add(net);
  for (const a of AVE) for (let j = 0; j < ST.length - 1; j++) nodes.push(V(a, 3, (ST[j] + ST[j + 1]) / 2));
  for (const z of ST) for (let i = 0; i < AVE.length - 1; i++) nodes.push(V((AVE[i] + AVE[i + 1]) / 2, 3, z));
  const nodeM = new THREE.MeshBasicMaterial({ color: '#8AB4F8', transparent: true, toneMapped: false });
  const nodeMs = nodes.map((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 14), nodeM.clone()); m.position.copy(p); net.add(m); return m; });
  const edges = []; nodes.forEach((p, i) => nodes.forEach((q, j) => { if (j > i && p.distanceTo(q) < 112) edges.push([i, j]); }));
  const edgeG = new THREE.BufferGeometry().setFromPoints(edges.flatMap(([i, j]) => [nodes[i], nodes[j]])), edgeM = new THREE.LineBasicMaterial({ color: '#8AB4F8', transparent: true, toneMapped: false });
  net.add(new THREE.LineSegments(edgeG, edgeM)); const jamNode = nodes.findIndex((p) => p.x === 0 && Math.abs(p.z) < 40);

  // ---------- the timeline, all on spoken words ----------
  const t = { nine: Wd('nine', 0), dive0: L(2) - 0.1, street: L(3) - 0.1, phoneLoc: Wd('location', 3), speed: Wd('speed', 3), anon: Wd('anonymously', 3),
    slow: Wd('slow', 4), red: Wd('red', 4), rise: L(5) - 0.1, loc: Wd('location', 5), ai: Wd('AI', 6), usually: Wd('usually', 6), predicts: Wd('predicts', 6),
    before: Wd('before', 6), back: L(7) - 0.1, fifty: Wd('fifty', 7), accurate: Wd('accurate', 7), end: L(8) - 0.1, sub: Wd('Subscribe', 8), dur: T.dur };
  const jamAt = (tt) => smooth(t.slow - 0.6, t.red, tt);   // how far the jam has built (0..1)
  // traffic: each lane is a car-following simulation (core/traffic.js). u runs along the direction of travel (north: u = -z).
  // Northbound, the road narrows to a crawl between JAM[0] and JAM[1] once the jam builds, so a real queue forms behind it.
  const zOf = (c, u) => (c.north ? -u : u);
  const sim = traffic(cars, { dur: T.dur, limit: (c, u, tt) => { if (!c.north) return 1; const inside = smooth(-JAM[0] - 25, -JAM[0] + 5, u) * (1 - smooth(-JAM[1] - 10, -JAM[1] + 15, u)); return lerp(1, 0.1, inside * jamAt(tt)); } });
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.5, 2500), look = new THREE.Vector3();
  function camera(tt) {   // one continuous move: map top-down -> street level -> overhead -> map -> dusk
    const top = (y, z, x = 0) => ({ p: V(x, y, z + 0.01), l: V(x, 0, z), up: V(0, 0, -1), fov: 40 });
    const keys = [
      [0, top(420, 150)], [t.dive0, top(330, 60)],
      [t.street - 0.05, { p: V(14, 7, 128), l: V(4, 2.5, 40), up: V(0, 1, 0), fov: 52 }],
      [t.slow - 0.3, { p: V(12, 6, 104), l: V(4, 2, 20), up: V(0, 1, 0), fov: 52 }],
      [t.rise - 0.1, { p: V(28, 38, 112), l: V(4, 0, 0), up: V(0, 1, 0), fov: 50 }],
      [t.ai - 0.3, { p: V(60, 230, 230), l: V(0, 0, 10), up: V(0, 1, 0), fov: 44 }],
      [t.back - 0.3, top(560, 50, 40)], [t.back + 0.5, top(540, 60, 50)], [t.end - 0.1, top(520, 30, 60)],
      [t.end + 1.6, { p: V(-14, 60, 210), l: V(0, 25, 40), up: V(0, 1, 0), fov: 50 }], [t.dur, { p: V(-10, 34, 150), l: V(0, 30, -40), up: V(0, 1, 0), fov: 50 }],
    ];
    let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= tt) i++;
    const [ta, A] = keys[i], [tb, B] = keys[i + 1], k = smooth(ta, tb, tt);
    cam.position.copy(A.p).lerp(B.p, k); look.copy(A.l).lerp(B.l, k); cam.up.copy(A.up).lerp(B.up, k).normalize(); cam.fov = lerp(A.fov, B.fov, k);
    const follow = smooth(t.back - 0.2, t.back + 0.7, tt) * (1 - smooth(t.end - 0.5, t.end, tt));   // back on the map, the camera rides with your car to the destination
    if (follow > 0) { const p = puck.position, f = V(p.x, 0, p.z + 30); cam.position.lerp(V(f.x, 260, f.z + 0.01), follow); look.lerp(f, follow); cam.up.lerp(V(0, 0, -1), follow).normalize(); }
    cam.updateProjectionMatrix(); cam.lookAt(look);
  }
  const proj = (p) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, q.z < 1 && q.z > -1]; };

  function update(lt) {
    const tt = lt, mapK = clamp(1 - smooth(t.dive0 + 0.2, t.street - 0.2, tt) + smooth(t.back - 0.4, t.back + 0.3, tt) - smooth(t.end, t.end + 1.0, tt)), streetK = 1 - mapK;
    mapM.opacity = mapK; routeEdge.material.opacity = route.material.opacity = mapK * 0.98; pin.visible = puck.visible = mapK > 0.02; pin.scale.setScalar(mapK + 0.001);
    fill.userData.rise(streetK); fill.children.forEach((m) => { if (Math.abs(m.position.x) < 75) m.visible = false; });
    front.children.forEach((b, i) => { const u = clamp(streetK * 1.5 - hash(i) * 0.5); b.scale.y = Math.max(0.001, u); b.visible = u > 0.001; });
    // the route colours: blue, then the jam section turns orange and red on "nine"; clear again once you drive it
    const jamC = smooth(t.nine - 0.2, t.nine + 0.9, tt) * (1 - smooth(t.back + 0.6, t.back + 1.6, tt)), col = route.geometry.attributes.color, base = new THREE.Color(BLUE), hot = new THREE.Color(RED), warm = new THREE.Color(ORANGE);
    pts.forEach((p, i) => { const inJam = p.x < 20 && p.z < JAM[0] && p.z > JAM[1], edge = p.x < 20 && p.z < JAM[0] + 30 && p.z > JAM[1] - 30; const c = base.clone().lerp(inJam ? hot : edge ? warm : base, jamC); col.setXYZ(2 * i, c.r, c.g, c.b); col.setXYZ(2 * i + 1, c.r, c.g, c.b); });
    col.needsUpdate = true;
    // your car on the map: waits at the start, then drives the route and arrives as "accurate" is said
    const drive = smooth(t.back + 0.6, t.accurate + 0.2, tt); puck.position.copy(routeAt(routeLen * drive * 0.999)).setY(0.4); puck.scale.setScalar(1 + 0.08 * Math.sin(tt * 5));
    // traffic and phones
    cars.forEach((c, i) => { c.st = sim.at(i, tt); const z = zOf(c, c.st.u); c.v.position.set(c.lane, 0, z); driveCar(c.v, c.st);
      c.v.visible = (streetK > 0.05 || (tt > t.rise && tt < t.back)) && Math.abs(z) < 288;   // the lane loops at the city edge: never show the jump
      const pulse = (tt * 1.3 + hash(c.u0)) % 1, show = smooth(t.street + 0.3, t.phoneLoc, tt), big = tt > t.rise ? lerp(1, 3.2, smooth(t.rise, t.rise + 1, tt)) : 1; c.dot.visible = c.ring.visible = show > 0.01;
      c.dot.scale.setScalar(show * big + 0.001); c.ring.scale.setScalar((1 + pulse * 1.6) * big); c.ring.material.opacity = (1 - pulse) * 0.8 * show; });
    glowM.opacity = 0.55 * jamAt(tt) * (1 - smooth(t.ai, t.ai + 0.8, tt)) * streetK;
    // the AI network: nodes and links light up outward from the jam, "messages" passing between neighbours
    const netK = smooth(t.ai - 0.2, t.ai + 0.6, tt) * (1 - smooth(t.back - 0.3, t.back + 0.3, tt)); net.visible = netK > 0.01; edgeM.opacity = 0.75 * netK;
    nodeMs.forEach((m, i) => { const d = nodes[i].distanceTo(nodes[jamNode]), wave = smooth(t.ai + d / 220, t.ai + d / 220 + 0.4, tt); m.material.opacity = netK * (0.35 + 0.65 * wave);
      m.material.color.set(i === jamNode ? RED : wave > 0.5 && d < 120 ? ORANGE : '#8AB4F8'); m.scale.setScalar(1 + 0.25 * Math.sin(tt * 6 - d / 30) * wave); });
    // dusk for the ending
    const night = smooth(t.end, t.end + 1.6, tt); scene.backgroundIntensity = lerp(1, 0.12, night); scene.environmentIntensity = lerp(0.45, 0.15, night); scene.fog.color.copy(sky).lerp(dusk, night); sun.intensity = lerp(3.4, 0.35, night); hemi.intensity = lerp(0.9, 0.35, night);
    fill.userData.night(night); camera(tt);
    for (const c of cars) if (c.dot.visible && c.v.position.distanceTo(cam.position) < 20) c.dot.visible = c.ring.visible = false;   // a dot right at the lens is a blur, not information
    return { focus: cam.position.distanceTo(look), aperture: tt > t.street && tt < t.rise ? 0.00012 : 0.00002, maxblur: 0.003, bloom: lerp(0.12, 0.5, night), bloomThreshold: lerp(0.97, 0.75, night), exposure: lerp(1.0, 0.92, night), sharpen: 0.35, tone: 'neutral', ao: streetK * (1 - smooth(40, 80, cam.position.y)), aoRadius: 2.5 };   // contact shadows at street level; from high up the depth range breaks AO into black shards
  }

  function overlay(ctx, lt) {
    const tt = lt, ui = clamp(1 - smooth(t.dive0, t.dive0 + 0.6, tt) + smooth(t.back, t.back + 0.5, tt) - smooth(t.end, t.end + 0.5, tt));
    const eta = Math.round(lerp(18, 27, smooth(t.nine, t.nine + 1.1, tt))), arrive = eta === 18 ? '5:42 PM' : '5:51 PM';
    if (ui > 0) {
      navBanner(ctx, ui, tt < t.back ? 'Main Ave' : 'W 42nd St', tt < t.back ? '0.3 mi' : '500 ft');
      const arrived = tt > t.accurate + 0.1;
      etaSheet(ctx, ui, arrived ? 0 : tt < t.back ? eta : Math.max(1, Math.round(lerp(27, 1, smooth(t.back + 0.6, t.accurate, tt)))), tt < t.back && eta > 18,
        arrived ? '✓  Arrived 5:51 PM, right on time' : `6.2 mi · Arrive ${arrive}`, tt < t.back && tt > t.nine ? { s: '+9 min', k: smooth(t.nine + 0.6, t.nine + 1.0, tt) } : null);
    }
    // the speed each phone shares, then the slowdown
    const chips = smooth(t.speed - 0.1, t.speed + 0.3, tt) * (1 - smooth(t.rise - 0.2, t.rise + 0.3, tt));
    const placed = []; if (chips > 0) for (const c of cars.filter((c) => c.north)) { const [x, y, ok] = proj(c.dot.getWorldPosition(new THREE.Vector3()).add(V(0, 1.6, 0)));
      if (!ok || x < 80 || x > 1000 || y < 380 || y > 1260 || placed.length >= 6 || placed.some(([a, b]) => Math.abs(a - x) < 190 && Math.abs(b - y) < 80)) continue; placed.push([x, y]); const mph = Math.round(c.st.v * 2.237);   // the speed this car is really doing in the simulation
      chip(ctx, x, y, `${mph} mph`, mph < 15 ? RED : BLUE, chips); }
    if (tt > t.anon - 0.1 && tt < t.slow) chip(ctx, 540, 230, 'NO NAMES · JUST SPEED + LOCATION', '#202124', smooth(t.anon - 0.1, t.anon + 0.3, tt) * (1 - smooth(t.slow - 0.3, t.slow, tt)));
    toggle(ctx, smooth(t.loc - 0.4, t.loc, tt) * (1 - smooth(t.ai - 0.5, t.ai - 0.1, tt)), smooth(t.loc, t.loc + 0.35, tt));
    if (tt > t.ai - 0.2 && tt < t.back + 0.2) chip(ctx, 540, 1120, 'AI: EVERY ROAD LINKED TO ITS NEIGHBOURS', '#1A1C20', smooth(t.ai - 0.2, t.ai + 0.3, tt) * (1 - smooth(t.usually - 0.4, t.usually, tt)));
    chart(ctx, smooth(t.usually - 0.4, t.usually, tt) * (1 - smooth(t.back - 0.3, t.back, tt)), smooth(t.usually, t.usually + 1.4, tt), smooth(t.usually + 0.6, t.usually + 1.4, tt), smooth(t.predicts, t.predicts + 0.9, tt), smooth(t.before, t.before + 0.3, tt));
    if (tt > t.fifty - 0.2 && tt < t.end) chip(ctx, 540, 400, 'UP TO 50% MORE ACCURATE · SOME CITIES (DEEPMIND)', '#1A1C20', smooth(t.fifty - 0.2, t.fifty + 0.2, tt) * (1 - smooth(t.end - 0.3, t.end, tt)));
    subscribe(ctx, smooth(t.sub - 0.2, t.sub + 0.3, tt), 'AI UNMASKED');
  }

  // sound: a ding and ticks as the ETA climbs, a whoosh into the street, a riser as the jam builds, a thud on "red"
  const cues = [{ t: t.nine, type: 'ding', gain: 0.5 }, ...Array.from({ length: 9 }, (_, i) => ({ t: t.nine + 0.1 + i * 0.11, type: 'tick', gain: 0.35 })),
    { t: t.dive0, type: 'whoosh', gain: 0.9 }, { t: t.speed, type: 'pop', gain: 0.5 }, { t: t.slow - 0.4, type: 'riser', dur: t.red - t.slow + 0.4, gain: 0.7 }, { t: t.red, type: 'thud', gain: 0.8 },
    { t: t.loc, type: 'tock', gain: 0.5 }, { t: t.ai, type: 'sparkle', gain: 0.6 }, { t: t.predicts, type: 'riser', dur: 0.9, gain: 0.5 }, { t: t.before, type: 'pop', gain: 0.5 },
    { t: t.back, type: 'whoosh', gain: 0.7 }, { t: t.accurate, type: 'ding', gain: 0.6 }, { t: t.sub, type: 'pop', gain: 0.6 }];
  return [{ at: 0, id: 'S001', note: 'map to street, one continuous move', scene, cam, update, overlay, cues }];
}
