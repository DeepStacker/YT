// Renderer + film look: tone curve, soft shadows, environment light (a studio, or a real photographed HDRI), ambient
// occlusion, bloom, depth of field, vignette + grain.
//   const E = makeEngine(canvas)   ·   scene.environment = await E.environment('hdri-city-day')
//   E.render(scene, camera, { ao, tone, bloom, focus, aperture, maxblur, grade })
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export const W = 1080, H = 1920;
/** render quality from the URL: ?res=0.6 renders 3D at 60% size (upscaled), ?aa=0 turns MSAA off, ?shadow=1024 */
const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
export const RES = +(Q.get('res') || 1), AA = +(Q.get('aa') ?? 4), SHADOW = +(Q.get('shadow') || 2048);
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.35 }, uGrain: { value: 0.025 }, uTime: { value: 0 }, uWarm: { value: 0.04 }, uAspect: { value: 0.5625 }, uSharp: { value: 0 }, uTexel: { value: [1 / 1080, 1 / 1920] } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uGrain, uTime, uWarm, uAspect, uSharp; uniform vec2 uTexel; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.13) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      if (uSharp > 0.0) {   // unsharp mask: lifts edges that the lens blur and the encoder soften
        vec3 b = (texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb
                + texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb) * 0.25;
        c.rgb = max(c.rgb + (c.rgb - b) * uSharp, 0.0); } vec2 d = vUv - 0.5; d.x *= uAspect;
      c.rgb *= 1.0 - uVig * smoothstep(0.25, 0.75, length(d) * 1.4);
      c.rgb += (h(vUv * 1000.0) - 0.5) * uGrain; c.r += uWarm * 0.5; c.b -= uWarm * 0.5; gl_FragColor = c; }`,
};

const MBLUR = {
  uniforms: { tDiffuse: { value: null }, uDir: { value: [0, 0] }, uZoom: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uDir; uniform float uZoom; varying vec2 vUv;
    void main(){ vec4 acc = vec4(0.0); vec2 step = uDir + (vUv - 0.5) * uZoom;
      for (int i = 0; i < 16; i++) { float k = float(i) / 15.0 - 0.5; acc += texture2D(tDiffuse, clamp(vUv + step * k, 0.0, 1.0)); }
      gl_FragColor = acc / 16.0; }`,
};
// three.js computes an object's bounding sphere once, the first time it is culled, from that moment's vertices or pose,
// and culls by it from then on. A shot that rewrites a geometry (a bending spring) or poses skinned people would then
// show or drop an object at the frame edge depending on which frame was drawn first: the elevator's 1854 shot failed
// the order probe this way (2026-11-26). Rewritten geometry gets a fresh sphere; skinned people are never culled.
function freshBounds(scene) {
  scene.traverse((x) => {
    if (x.isSkinnedMesh) { x.frustumCulled = false; return; }
    if (x.isInstancedMesh && x.boundingSphere && x.userData.boundsAt !== x.instanceMatrix.version) { x.userData.boundsAt = x.instanceMatrix.version; x.boundingSphere = null; }
    const g = x.geometry, p = g?.attributes?.position;
    if (p && g.boundingSphere && (g.userData.boundsOf !== p || g.userData.boundsAt !== p.version)) { g.userData.boundsOf = p; g.userData.boundsAt = p.version; g.computeBoundingSphere(); }
  });
}
export function makeEngine(canvas, { w = W, h = H, samples = 4, shadowSize = 2048 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false); renderer.setPixelRatio(1);
  // A lost WebGL context draws nothing and throws nothing: the 3D picture just goes blank. On 2026-11-24 four render
  // browsers under heavy GPU load lost theirs one by one, and half a Short rendered as an empty window. So a lost context
  // is an error (capture.mjs fails the frame, or reopens the browser and redraws in a video render).
  let lost = false; canvas.addEventListener('webglcontextlost', (e) => { lost = true; e.preventDefault(); });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer), envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
  renderer.userData = { shadowSize };
  const composer = new EffectComposer(renderer, rt); composer.setSize(w, h);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); composer.addPass(rp);
  // ambient occlusion darkens creases and contact points (where a car meets the road), the main cue that separates a
  // rendered object from a pasted-in one; off when look.ao is 0
  const ao = new GTAOPass(rp.scene, rp.camera, w, h); ao.updateGtaoMaterial({ distanceFallOff: 1, thickness: 1, scale: 1 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 }); composer.addPass(ao);
  const bokeh = new BokehPass(rp.scene, rp.camera, { focus: 3, aperture: 0.002, maxblur: 0.008 }); composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.6, 0.85); composer.addPass(bloom);
  // motion blur (2026-11-29, docs/research/viral-shorts-teardown.md §3: "motion blur on fast objects"): the picture
  // smeared along the camera's own image motion over the shutter (look.blur = { dx, dy, zoom }: a sideways shift in
  // frame fractions plus a zoom about the centre; core/world.js rail().blur(t) measures both). A whip pan streaks
  // sideways, a fast push streaks outwards; off when the camera is still, so ordinary frames are untouched.
  const mblur = new ShaderPass(MBLUR); mblur.enabled = false; composer.addPass(mblur);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GRADE); grade.uniforms.uAspect.value = w / h; grade.uniforms.uTexel.value = [1 / w, 1 / h]; composer.addPass(grade);   // round vignette in any frame shape
  const TONE = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, neutral: THREE.NeutralToneMapping }, ENVS = {};
  return {
    renderer, envMap, composer,
    /** a photographed HDRI from the model library (scripts/models3d.py haven <slug> hdri-...: <name>/env.hdr) as image-based
     *  light; real skies and rooms give real reflections and soft colour bounce that the generated studio cannot */
    environment(name) {
      return (ENVS[name] ??= new RGBELoader().loadAsync(`models/${name}/env.hdr`).then((tex) => { const t = pmrem.fromEquirectangular(tex).texture; tex.dispose(); return t; }));
    },
    /** look = { ao (0 = off; 1 = full), aoRadius (scene units), tone ('aces' | 'agx' | 'neutral'), bloom, bloomThreshold,
     *  focus (m), aperture (0 = all sharp), maxblur, exposure, vignette, grain, warm, t, blur ({ dx, dy, zoom }: motion blur) } */
    render(scene, camera, look = {}) {
      if (lost || renderer.getContext().isContextLost()) throw new Error('WebGL context lost: the 3D picture would be blank (GPU memory or load); redraw in a fresh browser');
      rp.scene = scene; rp.camera = camera; bokeh.scene = scene; bokeh.camera = camera;
      ao.scene = scene; ao.camera = camera; ao.enabled = (look.ao ?? 0) > 0;
      if (ao.enabled) { ao.blendIntensity = look.ao; ao.gtaoMaterial.uniforms.radius.value = look.aoRadius ?? 0.5; }   // a uniform only: updateGtaoMaterial's falloff recompiles the shader
      renderer.toneMapping = TONE[look.tone ?? 'aces'];
      bokeh.enabled = (look.aperture ?? 0.0015) > 0;
      bokeh.uniforms.focus.value = look.focus ?? 3; bokeh.uniforms.aperture.value = look.aperture ?? 0.0015; bokeh.uniforms.maxblur.value = look.maxblur ?? 0.006;
      bloom.strength = look.bloom ?? 0.3; bloom.threshold = look.bloomThreshold ?? 0.85; bloom.radius = 0.6;
      renderer.toneMappingExposure = look.exposure ?? 1.0;
      grade.uniforms.uVig.value = look.vignette ?? 0.35; grade.uniforms.uGrain.value = look.grain ?? 0.02; grade.uniforms.uWarm.value = look.warm ?? 0.03; grade.uniforms.uTime.value = look.t ?? 0; grade.uniforms.uSharp.value = look.sharpen ?? 0;
      const mb = look.blur || {}, bx = mb.dx || 0, by = mb.dy || 0, bz = mb.zoom || 0;
      mblur.enabled = Math.abs(bx) + Math.abs(by) + Math.abs(bz) > 0.0015; mblur.uniforms.uDir.value = [bx, by]; mblur.uniforms.uZoom.value = bz;
      freshBounds(scene); composer.render();
      if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost while drawing: the 3D picture is blank (GPU memory or load); redraw in a fresh browser');
    },
  };
}
/** the default light rig: warm key with soft shadow, cool fill, rim, sky/ground bounce. Returns { key, rim, group } */
export function lightRig(scene, { key = '#FFE2C2', keyI = 3.2, keyPos = [2.5, 4, 3], rimCol = '#BFD8FF', rimI = 2.2, sky = '#FFF4E6', ground = '#8C6E55', hemiI = 0.9, shadowBox = 3, target = [0, 1, 0] } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const k = new THREE.DirectionalLight(key, keyI); k.position.set(...keyPos); k.target.position.set(...target); k.castShadow = true;
  k.shadow.mapSize.set(SHADOW, SHADOW); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.radius = 6;
  Object.assign(k.shadow.camera, { left: -shadowBox, right: shadowBox, top: shadowBox, bottom: -shadowBox, near: 0.1, far: 20 }); k.shadow.camera.updateProjectionMatrix();
  g.add(k, k.target);
  const r = new THREE.DirectionalLight(rimCol, rimI); r.position.set(-3, 3, -3); g.add(r);
  g.add(new THREE.HemisphereLight(sky, ground, hemiI));
  return { key: k, rim: r, group: g };
}
export function camera(fov = 30) { return new THREE.PerspectiveCamera(fov, W / H, 0.05, 120); }
