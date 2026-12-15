// The Peel the Stack mark in real 3D (three.js): three rounded slabs (blue, green, yellow) with clear-coat paint, studio
// reflections and soft shadows, and a top sheet whose corner curls back like a page, showing its pale underside: the
// same mark as channel/art/icon.png and the 2D watermark (shared/src/core/brand.js), built so it can move.
// render(state) draws one frame from `state` alone (no animation state is kept between frames).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SIDE = 1.92, R = 0.14, BEVEL = 0.04;   // slab footprint 2.0 x 2.0 once the bevel is added
export const LAYERS = [{ color: '#3A7BD5', th: 0.26, rest: 0 }, { color: '#3FA45B', th: 0.26, rest: 0.44 }, { color: '#FFD23F', th: 0.38, rest: 0.88 }];
const SHEET = 1.8, CURL_R = 0.17, CORNER = (SHEET / 2) * Math.SQRT2;   // the top sheet, and how far its peeling corner sits from the centre

function slabGeometry(th) {
  const h = SIDE / 2, s = new THREE.Shape();
  s.moveTo(-h + R, -h); s.lineTo(h - R, -h); s.quadraticCurveTo(h, -h, h, -h + R); s.lineTo(h, h - R); s.quadraticCurveTo(h, h, h - R, h);
  s.lineTo(-h + R, h); s.quadraticCurveTo(-h, h, -h, h - R); s.lineTo(-h, -h + R); s.quadraticCurveTo(-h, -h, -h + R, -h);
  const g = new THREE.ExtrudeGeometry(s, { depth: th - 2 * BEVEL, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 5, curveSegments: 12 });
  g.rotateX(-Math.PI / 2); g.translate(0, BEVEL, 0);   // extrudes upward, bottom face at y = 0
  return g;
}

export class Logo {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }));
    r.setPixelRatio(1); r.setSize(canvas.width, canvas.height, false); r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;   // Neutral keeps the brand colours (ACES washed the yellow out)
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = (this.scene = new THREE.Scene());
    const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4; pm.dispose();
    const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(-3, 8, 4); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 25 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5; scene.add(key);
    const rim = new THREE.DirectionalLight(0xa8c4ff, 1.4); rim.position.set(5, 3, -6); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xe4ecff, 0x0c1428, 0.45));
    this.group = new THREE.Group(); scene.add(this.group);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; this.group.add(floor);
    this.slabs = LAYERS.map((L) => {
      const m = new THREE.Mesh(slabGeometry(L.th), new THREE.MeshPhysicalMaterial({ color: L.color, roughness: 0.4, clearcoat: 0.65, clearcoatRoughness: 0.25 }));
      m.castShadow = m.receiveShadow = true; this.group.add(m); return m;
    });
    // the top sheet: one grid, drawn twice (yellow face up, cream underside), bent on the CPU each frame
    const g = (this.sheet = new THREE.PlaneGeometry(SHEET, SHEET, 80, 80)); g.rotateX(-Math.PI / 2); this.base = Float32Array.from(g.attributes.position.array);
    const front = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#FFD23F', roughness: 0.4, clearcoat: 0.65, clearcoatRoughness: 0.25, side: THREE.FrontSide }));
    const back = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#FFE9A8', roughness: 0.55, side: THREE.BackSide }));
    for (const m of [front, back]) { m.castShadow = true; m.receiveShadow = true; m.position.y = LAYERS[2].th + 0.004; this.slabs[2].add(m); }
    this.camera = new THREE.PerspectiveCamera(20, canvas.width / canvas.height, 0.1, 100);
  }

  // depth 0..~0.9: how far the fold line has moved in from the corner (the corner that faces right on screen)
  curl(depth) {
    const pos = this.sheet.attributes.position, a = pos.array, b = this.base, dx = Math.SQRT1_2, dz = -Math.SQRT1_2, s0 = CORNER - depth;
    for (let i = 0; i < a.length; i += 3) {
      const x = b[i], z = b[i + 2], u = x * dx + z * dz - s0;
      if (u <= 0 || depth <= 0) { a[i] = x; a[i + 1] = 0; a[i + 2] = z; continue; }
      const th = u / CURL_R; let along, h;
      if (th <= Math.PI) { along = CURL_R * Math.sin(th); h = CURL_R * (1 - Math.cos(th)); } else { along = -(u - Math.PI * CURL_R); h = 2 * CURL_R; }
      a[i] = x + dx * (along - u); a[i + 1] = h; a[i + 2] = z + dz * (along - u);
    }
    pos.needsUpdate = true; this.sheet.computeVertexNormals(); this.sheet.computeBoundingSphere();
  }

  // state: { lift: [y offsets per layer], squash: [scale per layer], peel, yaw (rad), pitch (rad), dist, target (y) }
  render({ lift = [0, 0, 0], squash = [1, 1, 1], peel = 0, yaw = 0, pitch = 0.56, dist = 11, target = 0.63 }) {
    this.slabs.forEach((m, i) => { m.position.y = LAYERS[i].rest + lift[i]; m.scale.set(1, squash[i], 1); });
    this.curl(peel);
    const az = Math.PI / 4 + yaw;
    this.camera.position.set(Math.sin(az) * Math.cos(pitch) * dist, target + Math.sin(pitch) * dist, Math.cos(az) * Math.cos(pitch) * dist);
    this.camera.lookAt(0, target, 0); this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement;
  }
}
