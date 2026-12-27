// يجهّز نماذج VRM للويب: يضغط الصور، ويدمج القطع ذات المادة الواحدة، ويحذف التعابير غير المستعملة.
// الاستعمال: node scripts/models.mjs ملف.vrm اسم_الناتج
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
const [, , src, out] = process.argv, buf = readFileSync(src), jl = buf.readUInt32LE(12), J = JSON.parse(buf.toString("utf8", 20, 20 + jl)), bin = buf.subarray(28 + jl);
const X = J.extensions, v0 = X.VRM, v1 = X.VRMC_vrm, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, TA = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const read = (i) => { const a = J.accessors[i], T = TA[a.componentType], n = NC[a.type], r = new T(a.count * n); if (a.bufferView !== undefined) { const v = J.bufferViews[a.bufferView], st = v.byteStride ?? n * T.BYTES_PER_ELEMENT, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), d = Buffer.from(bin.subarray(o, o + st * (a.count - 1) + n * T.BYTES_PER_ELEMENT)), w = new DataView(d.buffer, d.byteOffset, d.length), g = { 5121: "getUint8", 5123: "getUint16", 5125: "getUint32", 5126: "getFloat32" }[a.componentType]; for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) r[k * n + c] = w[g](k * st + c * T.BYTES_PER_ELEMENT, true); }
  if (a.sparse) { const s = a.sparse, iv = J.bufferViews[s.indices.bufferView], vv = J.bufferViews[s.values.bufferView], I = TA[s.indices.componentType], cp = (v, o, L) => { const b = Buffer.from(bin.subarray((v.byteOffset ?? 0) + (o ?? 0), (v.byteOffset ?? 0) + (o ?? 0) + L)); return b.buffer.slice(b.byteOffset, b.byteOffset + L); }, ii = new I(cp(iv, s.indices.byteOffset, s.count * I.BYTES_PER_ELEMENT)), vals = new T(cp(vv, s.values.byteOffset, s.count * n * T.BYTES_PER_ELEMENT)); ii.forEach((q, k) => { for (let c = 0; c < n; c++) r[q * n + c] = vals[k * n + c]; }); } return r; };
// التعابير المستعملة فقط
const used = new Map(), use = (m, i) => { if (!used.has(m)) used.set(m, new Set()); used.get(m).add(i); };
const groups = v0 ? v0.blendShapeMaster.blendShapeGroups : Object.values(v1.expressions.preset); const nodeMesh = (n) => J.nodes[n].mesh;
if (v0) groups.forEach((g) => g.binds.forEach((b) => use(b.mesh, b.index))); else { v1.expressions.custom = undefined; groups.forEach((g) => (g.morphTargetBinds ?? []).forEach((b) => use(nodeMesh(b.node), b.index))); }
const maps = new Map([...used].map(([m, s]) => [m, new Map([...s].sort((a, b) => a - b).map((o, i) => [o, i]))]));
if (v0) groups.forEach((g) => g.binds.forEach((b) => { b.index = maps.get(b.mesh).get(b.index); })); else groups.forEach((g) => (g.morphTargetBinds ?? []).forEach((b) => { b.index = maps.get(nodeMesh(b.node)).get(b.index); }));
const views = [], accs = [], chunks = []; let off = 0; const push = (u8, target) => { views.push({ buffer: 0, byteOffset: off, byteLength: u8.length, ...(target ? { target } : {}) }); chunks.push(u8); off += u8.length; const p = (4 - (off % 4)) % 4; if (p) { chunks.push(Buffer.alloc(p)); off += p; } return views.length - 1; };
const bytes = (t) => Buffer.from(t.buffer, t.byteOffset, t.byteLength);
const add = (t, ct, type, target, extra = {}) => { accs.push({ bufferView: push(bytes(t), target), componentType: ct, type, count: t.length / NC[type], ...extra }); return accs.length - 1; };
const seen = new Map(), copy = (i, target, minmax) => { const k = i + "|" + target; if (seen.has(k)) return seen.get(k); const a = J.accessors[i], t = read(i), e = a.normalized ? { normalized: true } : {}; if (minmax) { e.min = [1e9, 1e9, 1e9]; e.max = [-1e9, -1e9, -1e9]; for (let q = 0; q < t.length; q++) { e.min[q % 3] = Math.min(e.min[q % 3], t[q]); e.max[q % 3] = Math.max(e.max[q % 3], t[q]); } } const r = add(t, a.componentType, a.type, target, e); seen.set(k, r); return r; };
const round = (t) => { for (let i = 0; i < t.length; i++) t[i] = Math.round(t[i] * 16384) / 16384; return t; };
J.meshes.forEach((m, mi) => {
  const map = maps.get(mi), by = new Map(); for (const p of m.primitives) { const k = p.material + "|" + JSON.stringify(p.attributes); if (!by.has(k)) by.set(k, { ...p, idx: [] }); const l = by.get(k).idx; for (const q of read(p.indices)) l.push(q); }
  const morph = new Map();
  m.primitives = [...by.values()].map(({ idx, targets, extras, ...p }) => { const at = {}; // نعيد ترقيم الرؤوس حتى لا تحمل كل قطعة رؤوس غيرها
    const big = Math.max(...idx.map ? [idx.reduce((a, b) => Math.max(a, b), 0)] : [0]); p.indices = add(big > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), big > 65535 ? 5125 : 5123, "SCALAR", 34963);
    for (const [n, i] of Object.entries(p.attributes)) if (n !== "TANGENT" && !/_1$/.test(n)) at[n] = copy(i, 34962, n === "POSITION"); p.attributes = at;
    if (targets && map) p.targets = [...map.keys()].map((o) => { const s = targets[o].POSITION; if (!morph.has(s)) { const t = round(read(s)), e = { min: [0, 0, 0], max: [0, 0, 0] }; for (let q = 0; q < t.length; q++) { e.min[q % 3] = Math.min(e.min[q % 3], t[q]); e.max[q % 3] = Math.max(e.max[q % 3], t[q]); } morph.set(s, add(t, 5126, "VEC3", 34962, e)); } return { POSITION: morph.get(s) }; }); return p; });
  delete m.weights; m.extras = map ? { targetNames: [...map.values()].map((i) => "m" + i) } : undefined;
});
J.skins.forEach((s) => { s.inverseBindMatrices = copy(s.inverseBindMatrices); });
const col = new Set(J.materials.map((m) => m.pbrMetallicRoughness?.baseColorTexture?.index).filter((x) => x !== undefined).map((t) => J.textures[t].source));
for (let i = 0; i < J.images.length; i++) { const im = J.images[i], v = J.bufferViews[im.bufferView], raw = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), { width: w } = await sharp(raw).metadata(), max = col.has(i) ? 1024 : 512; const s = sharp(raw); if (w > max) s.resize({ width: max }); J.images[i] = { name: im.name, mimeType: "image/webp", bufferView: push(await s.webp({ quality: col.has(i) ? 88 : 80, alphaQuality: 92 }).toBuffer()) }; }
J.accessors = accs; J.bufferViews = views; J.buffers = [{ byteLength: off }];
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
const h = Buffer.alloc(20), bh = Buffer.alloc(8); h.write("glTF"); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + off, 8); h.writeUInt32LE(js.length, 12); h.write("JSON", 16); bh.writeUInt32LE(off, 0); bh.write("BIN\0", 4, "latin1");
const glb = Buffer.concat([h, js, bh, ...chunks]), z = gzipSync(glb, { level: 9 }); writeFileSync(out, z); console.log(out, (glb.length / 1e6).toFixed(1), "→", (z.length / 1e6).toFixed(2), "MB");
