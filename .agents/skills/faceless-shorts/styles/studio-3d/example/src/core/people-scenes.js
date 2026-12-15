// Scripted 3D scenes with animated people (2026-11-24; core/people.js). Built in metres. Registered in scenes3d.js, which
// passes its shared helpers in (overlays, camera, environment maps, car maker), so this file adds scenes without growing
// that one. Each scene takes "on" cue words like every scene3d (at(word) = seconds into the shot).
//   office  an open-plan office: workers typing at laptops, a manager walking in on cue, heads turning to him
//           { workers (default 8, max 16), manager: { on, act: talk|point|phone|fold, kind, holds: folder|phone|money|box },
//             view: 0|1 (front, or low along the desks), kicker, big }
//   screen  over the shoulder of someone typing: a readable spreadsheet on their laptop ("data inside the world")
//           { title, cols: [...], rows: [[...], ...], hi: { row, on, color }, kind, kicker, big }
//   street  a city pavement: passers-by both ways (some carrying boxes or on the phone), a shop counter with a shopkeeper and a
//           customer paying on cue { walkers (default 8), shop: { label, on }, time: day|dusk, kicker, big }
//   crowd   people facing the camera, reacting on cue words { n (default 24, max 36), set: hall|plaza,
//           acts: [{ do: raise|cheer|clap|wave|leave|fold|yes|no|dance, on, share (0..1 of the crowd, default 1) }], kicker, big }
import * as THREE from 'three';
import { people, cast, seeded as hash, libsFor, charsFor, MIX } from './people.js';
import { fitNow, isReady, surface } from './library.js';
import { laptop, sheet, mug } from './models.js';
import { buildSet, SET_NEEDS } from './sets.js';
import { clamp, lerp, ease, V } from './stage.js';

const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };
const box = (parent, w, h, d, mat, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); parent.add(m); return m; };
const LAP = 0.33 / 2.6;   // models.js laptop() is 2.6 units wide; a real one is about 33 cm
const DESK = 0.74;

/** an office room in metres: laminate floor, plaster side walls, a glass curtain wall at the back with the city outside */
function officeRoom(scene, env, { w = 16, d = 16, z0 = 6 } = {}) {
  scene.environment = env('hdri-loft'); scene.environmentIntensity = 0.6; scene.background = env('hdri-city-day'); scene.backgroundIntensity = 1.25;
  const floor = mesh(new THREE.PlaneGeometry(w, d), surface('tex-laminate', [w / 2, d / 2])); floor.rotation.x = -Math.PI / 2; floor.position.z = z0 - d / 2; scene.add(floor);
  const wall = surface('tex-plaster', [3, 1], { color: '#EFECE6' }), back = z0 - d;
  for (const s of [-1, 1]) box(scene, 0.15, 3.2, d, wall, s * w / 2, 0, z0 - d / 2);
  const frameM = new THREE.MeshPhysicalMaterial({ color: '#2B2E33', roughness: 0.4, metalness: 0.6 });
  for (let x = -w / 2; x <= w / 2 + 0.01; x += 2) box(scene, 0.08, 3.2, 0.12, frameM, x, 0, back);
  box(scene, w, 0.1, 0.14, frameM, 0, 0, back); box(scene, w, 0.12, 0.14, frameM, 0, 3.08, back);
  const glass = mesh(new THREE.PlaneGeometry(w, 3.2), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0, transparent: true, opacity: 0.07 }), false); glass.position.set(0, 1.6, back); scene.add(glass);
  const ceil = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#F4F4F2', emissive: '#E8E8E4', emissiveIntensity: 0.55, roughness: 0.9 }), false); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.2, z0 - d / 2); scene.add(ceil);
  const panelM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 1.4 });
  for (let x = -4.5; x <= 4.5; x += 3) for (let z = back + 2; z < z0; z += 3) { const pnl = mesh(new THREE.PlaneGeometry(1.2, 0.6), panelM, false); pnl.rotation.x = Math.PI / 2; pnl.position.set(x, 3.19, z); scene.add(pnl); }
  scene.add(new THREE.HemisphereLight('#F7F4EE', '#8A7B6A', 0.9));
  const key = new THREE.DirectionalLight('#FFF6EA', 2.0); key.position.set(-4, 7, 6); key.target.position.set(0, 0, -2); key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 4; scene.add(key, key.target);
  const daylight = new THREE.DirectionalLight('#DCE8F5', 0.3); daylight.position.set(2, 9, back - 3); scene.add(daylight);   // soft window light from behind: lower and stronger, it glared off the floor as a white streak
  scene.fog = new THREE.Fog('#E6E8EA', 18, 40);
}
/** a desk with a laptop facing the person who sits at (x, z) facing +z (face 0) or -z (face PI); returns the keyboard point */
function desk(scene, x, z, face, { show = {}, mat }) {
  const s = face === 0 ? 1 : -1, cz = z + s * 0.5, top = mesh(new THREE.BoxGeometry(1.2, 0.03, 0.7), mat); top.position.set(x, DESK - 0.015, cz); scene.add(top);
  const legM = new THREE.MeshPhysicalMaterial({ color: '#2B2E33', metalness: 0.6, roughness: 0.4 });
  for (const dx of [-0.56, 0.56]) box(scene, 0.04, DESK - 0.03, 0.62, legM, x + dx, 0, cz);
  const lap = laptop(show); lap.scale.setScalar(LAP); lap.position.set(x, DESK, cz + s * 0.05); lap.rotation.y = face === 0 ? Math.PI : 0; scene.add(lap);
  if (isReady('chair-office')) { const ch = fitNow('chair-office', 1.0); ch.position.set(x, 0, z - s * 0.2); ch.rotation.y = face === 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(ch); }   // the chair sits under the seated pelvis (the sitting clips put it about 0.23 m behind the feet line)
  return { kb: [x, DESK + 0.01, cz - s * 0.02], lap };
}
/** the default cue word: the shot starts with the act unless the spec names a word */
const when = (at, on, dflt = 0) => (on == null ? dflt : at(on));

export function peopleScenes(H) {
  const { overlays, camera, env, carMaker } = H;
  return {
    office(p, at) {
      const scene = new THREE.Scene(); officeRoom(scene, env); const crowd = people(scene, { style: p.style }), laps = [];
      const n = Math.min(16, p.workers ?? 8), cols = 4, xs = [-3.3, -1.1, 1.1, 3.3], wood = surface('tex-wood', [1, 1]);
      const mg = p.manager, arrive = []; let boss = null;
      if (mg) {   // enters from the left at the front and stops in front of the first row, turned three-quarters to the camera as he addresses the room
        const t0 = Math.max(0, when(at, mg.on, 1.2) - 1.2), path = mg.path || [[-4.8, 2.6], [-1.6, 2.6]];   // he is in the door as his word is spoken
        boss = crowd.add(mg.kind || 'suit-m', { at: path[0], seed: 99 }); boss.walk(path, { start: t0, speed: 1.35, then: null, turn: mg.turn ?? 1.9 }); if (mg.holds) boss.hold(mg.holds, mg.holds === 'box' ? 'both' : 'right');
        const len = path.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - path[i][0], q[1] - path[i][1]), 0); arrive.push(t0 + len / 1.35);
        boss.act(mg.act || 'talk', arrive[0], mg.act === 'point' ? { at: [1.5, 1.0, 0] } : {});
      }
      const who = cast('office', n, p.seed || 1, p.style, boss ? [boss.model.replace('char-rb-', '')] : []), head = mg ? [...(mg.path || [[-4.8, 2.6], [-1.6, 2.6]]).at(-1)] : null;
      for (let i = 0; i < n; i++) {
        const x = xs[i % cols], z = 1.0 - Math.floor(i / cols) * 2.3, d = desk(scene, x, z, 0, { mat: wood, real: crowd.style === 'real' }); laps.push(d.lap);
        const w = crowd.add(who[i], { at: [x, z - 0.02], seed: i + 1 }); w.act('type', -1e3, { at: d.kb });
        if (boss && (p.look ?? true)) w.look([head[0], 1.6, head[1]], { start: arrive[0] - 0.6 + hash(i) * 0.5 });
      }
      for (const [x, z] of [[-6.8, -7], [6.8, -6], [6.8, 1.5]]) if (isReady('plant-potted')) { const pl = fitNow('plant-potted', 1.3); pl.position.set(x, 0, z); scene.add(pl); }
      const cam = camera(p.view === 1 ? 34 : 30), front = V(0.6, 1.2, 1.0);
      return { scene, cam, overlay: overlays(p, at, cam), cues: CUES.office(p, at),
        // eye level and close (2026-11-24 realism pass: people read on a phone), a slow push; focus on the manager once he is
        // in, else on the first row, with a shallow depth of field
        update(lt, t, d) { crowd.update(lt); for (const l of laps) l.userData.animate(lt); const k = ease(clamp(lt / Math.max(2, d)));
          if (p.view === 1) { cam.position.set(lerp(-4.6, -4.1, k), 1.2, lerp(3.4, 2.7, k)); cam.lookAt(1.5, 1.0, -1.8); }
          else { cam.position.set(lerp(1.9, 1.3, k), 1.5, lerp(5.9, 5.2, k)); cam.lookAt(lerp(-0.4, -1.0, k), 1.2, 1.5); }
          const subject = boss && lt > arrive[0] - 1.5 ? boss.root.position.clone().setY(1.5) : front;
          return { focus: cam.position.distanceTo(subject), aperture: 0.0011, maxblur: 0.007, bloom: 0.12, bloomThreshold: 0.96, exposure: 0.95, ao: 0.6, aoRadius: 0.5 }; } };
    },

    screen(p, at) {
      const scene = new THREE.Scene(); officeRoom(scene, env); const crowd = people(scene, { style: p.style });
      const hi = p.hi ? { ...p.hi, at: when(at, p.hi.on, 1.5) } : null;
      const d = desk(scene, 0, 0.62, Math.PI, { show: { draw: sheet({ title: p.title, cols: p.cols, rows: p.rows, hi }), glow: 0.42 }, mat: surface('tex-wood', [1, 1]) });
      const who = crowd.add(p.kind || 'casual-f', { at: [0, 0.6], face: Math.PI, seed: 7 }); who.act('type', -1e3, { at: d.kb });
      const mg = mug(); mg.scale.setScalar(0.09 / 0.6); mg.position.set(-0.42, DESK, 0.05); scene.add(mg);
      if (isReady('plant-potted')) { const pl = fitNow('plant-potted', 0.5); pl.position.set(0.5, DESK, -0.1); scene.add(pl); }
      const scr = V(0, DESK + 0.12, 0.02), cam = camera(30);
      return { scene, cam, overlay: overlays(p, at, cam), cues: CUES.screen(p, at),
        update(lt, t, dd) { crowd.update(lt); d.lap.userData.animate(lt); const k = ease(clamp(lt / Math.max(2.5, dd)));
          cam.position.set(lerp(-0.95, -0.5, k), lerp(1.55, 1.3, k), lerp(1.35, 0.72, k)); cam.lookAt(scr);   // over the left shoulder (facing the screen, her right arm is on +x), clear of the head (a realistic head of hair is fuller than the toon one) and the typing arms
          return { focus: cam.position.distanceTo(scr), aperture: 0.0005, maxblur: 0.004, bloom: 0.12, bloomThreshold: 0.96, exposure: 0.95, ao: 0.5, aoRadius: 0.2 }; } };
    },

    street(p, at) {
      const scene = new THREE.Scene(), set = buildSet('street', scene, { u: 1, raised: 0, env, cars: carMaker(), time: p.time }), crowd = people(scene, { style: p.style });
      const n = Math.min(16, p.walkers ?? 8), lanes = [0.3, 1.1, 1.9], walkers = cast('street', n, p.seed || 2, p.style);
      for (let i = 0; i < n; i++) {
        const dir = i % 2 ? -1 : 1, z = lanes[i % 3] + (hash(i * 3) - 0.5) * 0.3, x0 = -dir * (4 + hash(i * 7) * 14), v = 1.15 + hash(i * 5) * 0.4;
        const carry = hash(i * 11) < 0.2, w = crowd.add(walkers[i], { at: [x0, z], seed: i + 20 });
        w.walk([[x0, z], [x0 + dir * 40, z]], { start: -2, speed: v, act: carry ? 'carry' : 'walk', then: null });
        if (carry) w.hold('box', 'both'); else if (hash(i * 13) < 0.25) w.hold('phone', 'right');
      }
      // the camera looks away from the road, over the pavement: the shop stands before a row of shopfronts (the set alone
      // ends 1 m behind the stall, and the empty sky beyond read as a white void, 2026-11-24)
      const ground = mesh(new THREE.PlaneGeometry(60, 14), surface('tex-concrete', [20, 5], { color: '#C9C7C2' })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.001, 11.5); scene.add(ground);
      const wallM = surface('tex-plaster', [6, 2], { color: '#D8CFC2' }), glassM = new THREE.MeshPhysicalMaterial({ color: '#2A3138', roughness: 0.08, metalness: 0.2 }), trimM = new THREE.MeshStandardMaterial({ color: '#3B3F45', roughness: 0.5 });
      box(scene, 60, 9, 0.4, wallM, 0, 0, 6.6);
      const fill = new THREE.DirectionalLight('#FFF4E6', 1.6); fill.position.set(-3, 4, -6); fill.target.position.set(1, 1, 4); scene.add(fill, fill.target);   // the sun is behind the shopfronts: a bounce from the street lights the faces we see
      for (let x = -20; x <= 20; x += 5) { const w = mesh(new THREE.PlaneGeometry(3.6, 2.3), glassM, false); w.rotation.y = Math.PI; w.position.set(x + 0.4, 1.45, 6.38); scene.add(w); box(scene, 3.8, 0.12, 0.1, trimM, x + 0.4, 2.62, 6.36);
        for (const y of [4.2, 6.6]) { const u = mesh(new THREE.PlaneGeometry(1.3, 1.5), glassM, false); u.rotation.y = Math.PI; u.position.set(x - 0.6, y, 6.38); scene.add(u); const v = u.clone(); v.position.x = x + 1.4; scene.add(v); } }
      const shop = p.shop || {}, stall = new THREE.Group(); stall.position.set(1.6, 0, 3.9); scene.add(stall);
      const wood = surface('tex-wood', [1, 1]), awn = new THREE.MeshStandardMaterial({ color: '#C8453B', roughness: 0.8 }), white = new THREE.MeshStandardMaterial({ color: '#F2EFE8', roughness: 0.8 });
      box(stall, 2.4, 1.0, 0.6, wood, 0, 0, 0);   // the counter
      for (const x of [-1.15, 1.15]) box(stall, 0.08, 2.5, 0.08, wood, x, 0, -0.2);
      for (let i = 0; i < 6; i++) { const a = mesh(new THREE.BoxGeometry(0.4, 0.04, 1.4), i % 2 ? white : awn); a.position.set(-1.0 + i * 0.4, 2.55, -0.35); a.rotation.x = -0.25; stall.add(a); }
      box(stall, 2.4, 1.8, 0.1, wood, 0, 0.7, 0.75);   // the back wall with shelves of goods
      const goods = ['#E4473B', '#F2C230', '#3A7BD5', '#34D27A', '#F28C28', '#8C6BC9'];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const g = mesh(new THREE.BoxGeometry(0.16, 0.2 + hash(r * 9 + c) * 0.08, 0.14), new THREE.MeshStandardMaterial({ color: goods[(r * 9 + c) % 6], roughness: 0.6 })); g.position.set(-1.0 + c * 0.25, 1.0 + r * 0.45 + 0.1, 0.62); stall.add(g); }
      if (shop.label) { const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#FFF7E6'; x.fillRect(0, 0, 1024, 192); x.fillStyle = '#1C1C1C'; x.font = '900 120px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(shop.label).toUpperCase(), 512, 100, 960);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const sign = mesh(new THREE.PlaneGeometry(2.2, 0.41), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), false); sign.position.set(0, 2.25, -0.62); sign.rotation.y = Math.PI; stall.add(sign); }
      const keeper = crowd.add(shop.keeper || 'casual-m', { at: [1.6, 4.35], face: Math.PI, seed: 51 }); keeper.act('talk', -1e3);
      const buyer = crowd.add(shop.customer || 'casual-f', { at: [1.5, 3.05], face: 0, seed: 52 }); buyer.act('idle', -1e3).act('reach', when(at, shop.on, 1.0)).hold('money', 'right');
      const cam = camera(34);
      return { scene, cam, overlay: overlays(p, at, cam), cues: CUES.street(p, at),
        update(lt, t, d) { set.tick(t); crowd.update(lt); const k = ease(clamp(lt / Math.max(2, d)));
          cam.position.set(lerp(-1.9, -1.2, k), 1.6, lerp(-0.9, -0.5, k)); cam.lookAt(lerp(1.0, 1.4, k), 1.35, 3.6);   // eye level, the passers-by between us and the shop
          return { focus: cam.position.distanceTo(V(1.5, 1.4, 3.2)), aperture: 0.0009, maxblur: 0.007, bloom: 0.15, bloomThreshold: 0.95, exposure: 0.95, ao: 0.6, aoRadius: 1.0, ...set.look }; } };
    },

    crowd(p, at) {
      const scene = new THREE.Scene(), outdoor = p.set === 'plaza', crowd = people(scene, { style: p.style });
      if (outdoor) { const sky = env('hdri-sky-clear'); scene.environment = scene.background = sky; scene.environmentIntensity = 0.85; scene.backgroundIntensity = 1.6;
        const g = mesh(new THREE.PlaneGeometry(80, 80), surface('tex-concrete', [30, 30], { color: '#D9D6D0' })); g.rotation.x = -Math.PI / 2; scene.add(g);
        const blds = ['bld-modern', 'bld-office'].filter(isReady); for (let i = 0; i < 4 && blds.length; i++) { const b = fitNow(blds[i % blds.length], 22); b.position.set(-30 + i * 20, 0, -26); scene.add(b); }
        const sun = new THREE.DirectionalLight('#FFF1DC', 2.4); sun.position.set(-8, 14, 9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; scene.add(sun);
        scene.fog = new THREE.Fog('#CBD8E4', 30, 90);
      } else officeRoom(scene, env, { w: 20, d: 18, z0: 7 });
      const n = Math.min(36, p.n ?? 24), cast_ = cast('crowd', n, p.seed || 3, p.style), perRow = Math.ceil(Math.sqrt(n * 1.8)), base = ['idle', 'still', 'idle', 'fold'], acts = (p.acts || []).map((a) => ({ ...a, t: when(at, a.on, 0.8) }));
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / perRow), c = i % perRow, x = (c - (perRow - 1) / 2) * 0.95 + (r % 2) * 0.45 + (hash(i * 3) - 0.5) * 0.3, z = 2.2 - r * 1.05 + (hash(i * 5) - 0.5) * 0.3;
        const who = crowd.add(cast_[i], { at: [x, z], face: (hash(i * 7) - 0.5) * 0.5, seed: i + 40 }); who.act(base[Math.floor(hash(i * 17) * base.length)], -1e3);
        for (const a of acts) {
          if (hash(i * 31 + a.t * 7) >= (a.share ?? 1)) continue;
          const t = a.t + hash(i * 23) * 0.5;   // people react a beat apart, not in lockstep
          if (a.do === 'leave') { const side = x < 0 ? -1 : 1; who.walk([[x, z], [x + side * 0.4, z - 1.5], [side * 9, z - 4]], { start: t, speed: 1.3 + hash(i) * 0.3, then: null }); }
          else who.act(a.do, t);
        }
      }
      const cam = camera(34);
      return { scene, cam, overlay: overlays(p, at, cam), cues: CUES.crowd(p, at),
        update(lt, t, d) { crowd.update(lt); const k = ease(clamp(lt / Math.max(2, d)));
          cam.position.set(lerp(-0.7, 0.5, k), 1.62, lerp(6.4, 5.6, k)); cam.lookAt(lerp(-0.2, 0.1, k), 1.45, 0.4);   // eye level with the front rows, the rest falling out of focus
          return { focus: cam.position.distanceTo(V(0, 1.5, 2.0)), aperture: 0.001, maxblur: 0.007, bloom: 0.15, bloomThreshold: 0.95, exposure: 0.95, ao: 0.6, aoRadius: 0.6 }; } };
    },
  };
}

/** sounds: keyboards in the office and behind the spreadsheet, applause when a crowd claps or cheers, a pop on a highlight */
const CUES = {
  office: () => [{ t: 0.1, type: 'keys', dur: 3, gain: 0.6 }],
  screen: (p, at) => [{ t: 0.1, type: 'keys', dur: 2.5, gain: 0.7 }, ...(p.hi ? [{ t: when(at, p.hi.on, 1.5), type: 'pop', gain: 0.7 }] : [])],
  street: (p, at) => (p.shop?.on ? [{ t: at(p.shop.on), type: 'clink', gain: 0.5 }] : []),
  crowd: (p, at) => (p.acts || []).filter((a) => ['clap', 'cheer'].includes(a.do)).map((a) => ({ t: when(at, a.on, 0.8), type: 'applause', dur: 2.5, gain: 0.8 })),
};
export const PEOPLE_CUES = CUES;

/** the library assets a people scene loads (scenes3d.js needs()): the characters of its mixes in its style ("style":
 *  "real", the default, or "toon"), the animation libraries of its acts */
export function peopleNeeds(p) {
  const st = p.style || 'real', chars = (...kinds) => charsFor(kinds.flat(), st), acts = (...a) => libsFor(a, st);
  const office = ['tex-laminate', 'tex-plaster', 'tex-wood', 'chair-office', 'plant-potted', 'hdri-loft', 'hdri-city-day'];
  switch (p.type) {
    case 'office': return [...office, ...chars(MIX.office, p.manager?.kind || 'suit-m'), ...acts('type', 'talk', 'walk', p.manager?.act || 'talk')];
    case 'screen': return [...office, ...chars(p.kind || 'casual-f'), ...acts('type')];
    case 'street': return [...SET_NEEDS.street, 'tex-wood', 'tex-plaster', ...chars(MIX.street, p.shop?.keeper || 'casual-m', p.shop?.customer || 'casual-f'), ...acts('walk', 'talk', 'carry', 'reach')];
    case 'crowd': return [...(p.set === 'plaza' ? ['hdri-sky-clear', 'tex-concrete', 'bld-modern', 'bld-office'] : office), ...chars(MIX.crowd), ...acts('idle', 'still', 'fold', ...(p.acts || []).map((a) => (a.do === 'leave' ? 'walk' : a.do)))];
    default: return [];
  }
}
export const PEOPLE_TYPES = ['office', 'screen', 'street', 'crowd'];
