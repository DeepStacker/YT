// AI plates on named surfaces of a 3D set (2026-11-24): a scene3d spec's "plates": { "<surface>": "<ai_assets id>" } puts a
// moving plate or a still from the local LTX-Video model (scripts/aiclip.py) on that surface, redrawn from shot time:
//   window      the view through the office set's window (sets.js: a plane behind the glass, hidden until a plate uses it)
//   screen      a phone's or laptop's screen (models.js), the monitor of a video's own model if it names its mesh "screen"
//   background  the whole backdrop behind the set (replaces the studio colour or the sky)
// Any object a video names (mesh.name) can take a plate the same way. The picture is cover-fitted to the surface's shape,
// loops with a crossfade, and never takes the fog (a window view would wash out). scripted3d.js applies plates to every
// scene type, and main.js labels the shot "AI ILLUSTRATION".
import * as THREE from 'three';
import { aiDraw, aiAsset, aiMean } from './aiclip.js';
import { W, H } from './stage.js';

function plateTexture(id, aspect) {
  const a = aiAsset(id), long = Math.min(1280, Math.max(a.w, a.h)), w = Math.round(aspect >= 1 ? long : long * aspect), h = Math.round(aspect >= 1 ? long / aspect : long);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.userData.draw = (lt) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); aiDraw(ctx, id, lt, 0, 0, w, h, { mode: 'loop' }); tex.needsUpdate = true; };
  return tex;
}
/** put each plate on its surface; returns tick(lt), which redraws the plates for shot time lt */
export function applyPlates(scene, plates) {
  const texs = [];
  for (const [name, id] of Object.entries(plates || {})) {
    if (name === 'background') {   // the fog takes the picture's average colour, so the floor fades into it instead of ending on a line
      const t = plateTexture(id, W / H); scene.background = t; scene.backgroundIntensity = 1; texs.push(t); if (scene.fog && aiMean(id)) scene.fog.color.set(aiMean(id)); continue; }
    const obj = scene.getObjectByName(name);
    if (!obj) throw new Error(`plates: this scene has no surface named "${name}" (window: the office set; screen: phone or laptop; background: any scene)`);
    obj.visible = true;
    obj.traverse((m) => {
      if (!m.isMesh) return; m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox.getSize(new THREE.Vector3()), t = plateTexture(id, (s.x || 1) / (s.y || 1)); texs.push(t);
      if (m.material.emissiveMap) { m.material = m.material.clone(); m.material.emissiveMap = t; m.material.emissive.set('#FFFFFF'); m.material.map = null; m.material.color.set('#000000'); }   // a glowing screen keeps its glass
      else m.material = new THREE.MeshBasicMaterial({ map: t, fog: false });
    });
  }
  return (lt) => { for (const t of texs) t.userData.draw(lt); };
}
