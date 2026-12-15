// Point-sprite emitters (2026-12-06): steam, exhaust, breath, snow dust. Moved here from the pressure-cooker Short's own
// shots.js (videos/short-inside-cooker-hi) when the snow-car Short needed the same thing for exhaust puffs. Every particle's
// position is a pure function of the time it is given (no state between frames), so frames render in any order.
//   const e = emitter(n, focal, { size, color, edge, alpha, u: { uSpeed, ... } }); scene.add(e);
//   e.set(t, k, { uO: V(...), uD: V(...), ... })   k: emission 0..1 (the share of particles alive), plus any uniforms
// Uniforms: uO origin, uD direction, uSpeed (m/s), uSpread (m/s sideways), uLife (s), uRise (m/s² up), uSize (sprite size
// at 1 m, scaled by focal), uMirror (half the particles go -x), uYMax (a ceiling they spread under), uZNeg (keep z < 0),
// uBurst (a one-off burst at that time instead of a stream), uRadial (burst in every direction), uR0 (start radius),
// uCol / uEdge (centre and rim colour: a grey-blue rim keeps a white puff readable on a pale background), uA (opacity).
import * as THREE from 'three';

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const VS = `attribute float aSeed; uniform vec3 uO, uD; uniform float uSpeed, uSpread, uLife, uT, uK, uRise, uSize, uMirror, uYMax, uZNeg, uBurst, uRadial, uR0; varying float vA;
float h(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
void main(){
  float age, ph;
  if (uBurst >= 0.0) { age = uT - uBurst - h(aSeed * 8.1) * 0.25; ph = age / uLife; } else { ph = fract(aSeed * 7.13 + uT / uLife); age = ph * uLife; }
  vec3 r = normalize(vec3(h(aSeed * 3.1) - 0.5, h(aSeed * 5.7) - 0.5, h(aSeed * 9.3) - 0.5) + 1e-4);
  vec3 d = uD; if (uMirror > 0.5 && h(aSeed * 1.9) < 0.5) d.x = -d.x;
  if (uRadial > 0.5) d = normalize(r + vec3(0.0, 0.8, 0.0));
  float sp = uSpeed * (0.6 + 0.8 * h(aSeed * 2.3));
  vec3 p = uO + r * uR0 + d * sp * age + r * uSpread * age + vec3(0.0, uRise * age * age, 0.0);
  p += vec3(sin(uT * 2.3 + aSeed * 40.0), 0.0, cos(uT * 1.9 + aSeed * 23.0)) * uSpread * 0.15 * age;
  if (p.y > uYMax) { float e = p.y - uYMax; p.y = uYMax - 0.003 * h(aSeed * 2.7); vec2 q = normalize(r.xz + 1e-4); p.x += q.x * e * 1.4; p.z += q.y * e * 1.4; }
  if (uZNeg > 0.5) p.z = -abs(p.z) - 0.006;
  float on = step(h(aSeed * 4.4), uK);
  vA = on * smoothstep(0.0, 0.12, ph) * (1.0 - smoothstep(0.5, 1.0, ph)) * step(0.0, ph) * step(ph, 1.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSize * (0.35 + ph) * (0.6 + 0.8 * h(aSeed * 6.6)) / -mv.z, 1.0, 260.0);
}`;
const FS = `uniform vec3 uCol, uEdge; uniform float uA; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); float a = smoothstep(0.5, 0.08, d) * vA * uA; if (a < 0.004) discard; gl_FragColor = vec4(mix(uEdge, uCol, smoothstep(0.5, 0.05, d)), a); }`;

/** n particles; focal: the frame height over 2 tan(vfov/2) of the shots it appears in (sizes are set for that lens) */
export function emitter(n, focal, o = {}) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n); for (let i = 0; i < n; i++) seed[i] = hash(i * 1.37 + (o.salt || 0)) * 100;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const U = { uO: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3(0, 1, 0) }, uSpeed: { value: 0.1 }, uSpread: { value: 0.05 }, uLife: { value: 1.5 }, uT: { value: 0 }, uK: { value: 0 }, uRise: { value: 0 },
    uSize: { value: (o.size ?? 0.03) * focal }, uMirror: { value: 0 }, uYMax: { value: 99 }, uZNeg: { value: 0 }, uBurst: { value: -1 }, uRadial: { value: 0 }, uR0: { value: 0 },
    uCol: { value: new THREE.Color(o.color || '#FFFFFF') }, uEdge: { value: new THREE.Color(o.edge || '#A8B5C7') }, uA: { value: o.alpha ?? 0.55 } };
  for (const [k, v] of Object.entries(o.u || {})) U[k].value = v;
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false }));
  p.frustumCulled = false; p.renderOrder = 8; p.U = U; p.userData.noCut = true;
  /** set(t, k, extra uniforms): k = emission 0..1 */
  p.set = (t, k, x = {}) => { U.uT.value = t; U.uK.value = k; p.visible = k > 0.001;
    for (const [key, v] of Object.entries(x)) { if (U[key].value?.isVector3) U[key].value.copy(v); else if (U[key].value?.isColor) U[key].value.set(v); else U[key].value = v; } };
  return p;
}
