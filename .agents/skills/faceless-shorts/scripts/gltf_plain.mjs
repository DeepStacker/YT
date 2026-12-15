// A glTF binary with meshopt-compressed buffers (EXT_meshopt_compression, as Mesh2Motion ships its clips) rewritten as
// a plain one: every buffer view decoded with the vendored meshoptimizer decoder (shared/vendor, MIT) and every accessor
// stored as 32-bit floats (quantised quaternions and times become ordinary floats), so the Python tools that read
// glTF (models3d.py read_gltf, rocketbox.py merge_clips) can merge it. Node 22+, no npm packages.
//   node scripts/gltf_plain.mjs in.glb out.glb
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VENDOR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../shared/vendor/addons/libs/meshopt_decoder.module.js');
const { MeshoptDecoder } = await import(VENDOR);
const [src, dst] = process.argv.slice(2);
if (!src || !dst) { console.error('usage: node gltf_plain.mjs in.glb out.glb'); process.exit(2); }

const raw = fs.readFileSync(src);
if (raw.toString('latin1', 0, 4) !== 'glTF') { console.error(`${src}: not a binary glTF`); process.exit(2); }
const jsonLen = raw.readUInt32LE(12), J = JSON.parse(raw.toString('utf8', 20, 20 + jsonLen));
const binStart = 20 + jsonLen + 8, BIN = raw.subarray(binStart, binStart + raw.readUInt32LE(20 + jsonLen));
if ((J.buffers || []).some((b, i) => b.uri && !b.extensions?.EXT_meshopt_compression?.fallback && i > 0)) { console.error(`${src}: external buffers are not supported`); process.exit(2); }

await MeshoptDecoder.ready;
// each buffer view's bytes: decoded from the compressed stream, or read as stored
const view = (i) => {
  const v = J.bufferViews[i], x = v.extensions?.EXT_meshopt_compression;
  if (x) { const out = new Uint8Array(x.count * x.byteStride), s = BIN.subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength);
    MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, s, x.mode, x.filter); return { bytes: out, stride: x.byteStride }; }
  if ((v.buffer || 0) !== 0) throw new Error(`${src}: buffer view ${i} lives in buffer ${v.buffer} without a compressed source`);
  return { bytes: new Uint8Array(BIN.buffer, BIN.byteOffset + (v.byteOffset || 0), v.byteLength), stride: v.byteStride };
};
const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const READ = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 0], 5126: ['getFloat32', 4, 0] };
const views = new Map(), parts = [], newViews = [];
let off = 0;
J.accessors = J.accessors.map((a) => {
  if (a.bufferView == null || a.sparse) throw new Error(`${src}: accessors without a buffer view, or sparse ones, are not supported`);
  if (!views.has(a.bufferView)) views.set(a.bufferView, view(a.bufferView));
  const { bytes, stride } = views.get(a.bufferView), [fn, size, max] = READ[a.componentType], k = N[a.type], dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const step = stride || size * k, f = new Float32Array(a.count * k);
  for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) {
    const v = dv[fn]((a.byteOffset || 0) + i * step + j * size, true);
    f[i * k + j] = a.normalized ? Math.max(v / max, -1) : v;   // glTF's normalised integers: signed ones clamp at -1
  }
  const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(new Uint8Array(pad)); off += pad; }
  newViews.push({ buffer: 0, byteOffset: off, byteLength: f.byteLength }); parts.push(new Uint8Array(f.buffer)); off += f.byteLength;
  const out = { ...a, bufferView: newViews.length - 1, componentType: 5126 }; delete out.byteOffset; delete out.normalized;
  if (a.min) { out.min = a.normalized ? a.min.map((v) => Math.max(v / max, -1)) : a.min; out.max = a.normalized ? a.max.map((v) => Math.max(v / max, -1)) : a.max; }
  return out;
});
J.bufferViews = newViews; J.buffers = [{ byteLength: off }];
for (const key of ['extensionsUsed', 'extensionsRequired']) { if (J[key]) { J[key] = J[key].filter((e) => e !== 'EXT_meshopt_compression'); if (!J[key].length) delete J[key]; } }
const js = Buffer.from(JSON.stringify(J)), jsPad = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]), bin = Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
const head = Buffer.alloc(12); head.write('glTF', 0, 'latin1'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jsPad.length + 8 + bin.length, 8);
const chunk = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.write(type, 4, 'latin1'); return b; };
fs.writeFileSync(dst, Buffer.concat([head, chunk(jsPad.length, 'JSON'), jsPad, chunk(bin.length, 'BIN\0'), bin]));
