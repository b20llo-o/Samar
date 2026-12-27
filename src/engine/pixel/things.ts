import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
/**
 * قطع الأثاث والنبات والكتب، مبنية بتفاصيل تبقى مقروءة حين يصغر المشهد إلى بكسلات:
 * كل جزء أعرض من بكسلين، وبين الجزء وجاره فرق ضوء واضح. كل قطعة مجسّم واحد بألوان على الرؤوس، فتُرسم دفعة واحدة.
 */
export type V3 = [number, number, number];
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const { sin, cos, PI, max, min, floor } = Math, tmp = new THREE.Color();
const shade = (c: string, k: number) => `#${tmp.set(c).multiplyScalar(k).getHexString()}`;
const mix = (a: string, b: string, k: number) => `#${tmp.set(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** وعاء يجمع أشكالًا ملوّنة في مجسّم واحد. */
export class Bag {
  private list: THREE.BufferGeometry[] = []; private at = new THREE.Matrix4();
  /** كل ما يُضاف بعدها يوضع داخل هذا الإطار. */
  frame(p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s = 1) { this.at.compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)); return this; }
  add(g: THREE.BufferGeometry, c: string | ((x: number, y: number, z: number) => string), p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k); q.morphAttributes = {};
    const a = q.attributes.position, n = new Float32Array(a.count * 3); if (typeof c === "string") { tmp.set(c); for (let i = 0; i < a.count; i++) tmp.toArray(n, i * 3); } else for (let i = 0; i < a.count; i++) tmp.set(c(a.getX(i), a.getY(i), a.getZ(i))).toArray(n, i * 3);
    q.setAttribute("color", new THREE.BufferAttribute(n, 3)); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))); q.applyMatrix4(this.at); this.list.push(q); return this;
  }
  /** يضيف مجسّمًا ملوّن الرؤوس كما هو. */
  raw(g: THREE.BufferGeometry, p: V3, s: V3) { this.list.push(g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion(), new THREE.Vector3(...s))).applyMatrix4(this.at)); return this; }
  box(p: V3, s: V3, c: string, r?: V3) { return this.add(CUBE, c, p, r, s); }
  soft(p: V3, s: V3, k: number, c: string, r?: V3) { return this.add(new RoundedBoxGeometry(...s, 3, min(k, ...s.map((x) => x / 2.01))), c, p, r); }
  cyl(p: V3, a: number, b: number, h: number, c: string, r?: V3, n = 14) { return this.add(new THREE.CylinderGeometry(a, b, h, n), c, p, r); }
  ball(p: V3, s: V3, c: string, r?: V3) { return this.add(BALL, c, p, r, s); }
  done() { const g = mergeGeometries(this.list)!; this.list.forEach((x) => x.dispose()); this.list = []; g.computeBoundingSphere(); return g; }
}
const CUBE = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(1, 14, 10);
const SPINE = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false, -PI / 2, PI);

/** أغلفة هادئة متناغمة، ومع كل لون لونُ زخرفته. */
const COVERS: [string, string][] = [["#a8302e", "#f0c878"], ["#2c4c9a", "#e8d09a"], ["#d9963c", "#7a3020"], ["#3f7a3c", "#f0d490"], ["#7c4694", "#f0cfa0"], ["#f2dfae", "#a8402e"], ["#22808a", "#f2dba4"], ["#cf5a34", "#fbe3ac"], ["#51305e", "#e0ac5c"], ["#b9653f", "#f3dca8"]];
type Look = { c: number; style: number };
/** كتاب قائم: كعب مقوّس نحو +z، ولوحا غلاف، وصفحات غائرة قليلًا تظهر من الأعلى. الأصل عند أسفل الوسط. */
export function book(b: Bag, w: number, h: number, d: number, k: Look, p: V3, r: V3 = [0, 0, 0]) {
  const [c, g] = COVERS[k.c % COVERS.length], M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)), t = min(0.008, w * 0.16);
  const put = (geo: THREE.BufferGeometry, col: string, q: V3, s: V3) => { const x = geo.clone().scale(...s).translate(...q).applyMatrix4(M); b.add(x, col); x.dispose(); };
  for (const s of [-1, 1]) put(CUBE, s < 0 ? shade(c, 1.12) : shade(c, 0.72), [s * (w / 2 - t / 2), h / 2, 0], [t, h, d]);
  put(CUBE, "#f3e3bd", [0, h / 2 - 0.004, -0.004], [w - t * 2, h - 0.014, d - 0.012]);
  put(SPINE, c, [0, h / 2, d / 2 - 0.002], [w, h, w * 0.5]);
  const band = (y: number, q: number, col = g) => put(SPINE, col, [0, y * h, d / 2 - 0.001], [w * 1.03, q, w * 0.56]);
  if (k.style === 0) { band(0.84, 0.02); band(0.16, 0.02); } else if (k.style === 1) { band(0.72, h * 0.2); band(0.12, 0.018); } else if (k.style === 2) { for (const y of [0.2, 0.4, 0.6, 0.8]) band(y, 0.01, shade(c, 0.62)); band(0.7, h * 0.12); } else if (k.style === 3) { band(0.5, h * 0.3, mix(c, g, 0.55)); } else { band(0.92, h * 0.09, shade(c, 0.6)); band(0.08, h * 0.09, shade(c, 0.6)); band(0.6, 0.014); }
}
/** صف كتب: مجموعات متشابهة الأجزاء بين كتب مفردة، وقد يميل آخرها على جاره. */
export function bookRow(b: Bag, x0: number, x1: number, y: number, z: number, H: number, d: number, r: () => number, u = 1) {
  let x = x0, last = -1; const pick = () => { let c = floor(r() * COVERS.length); if (c === last) c = (c + 3) % COVERS.length; last = c; return c; };
  while (x < x1 - 0.03 * u) {
    const n = r() > 0.74 ? 2 + floor(r() * 2) : 1, k = { c: pick(), style: floor(r() * 5) }, h = H * (0.66 + r() * 0.32), w0 = (n > 1 ? 0.042 : 0.04 + r() * 0.036) * u, D = d * (0.84 + r() * 0.16);
    for (let i = 0; i < n; i++) { if (x + w0 > x1) return; book(b, w0 * 0.87, h, D, k, [x + w0 / 2, y, z + (d - D) / 2 + (r() - 0.5) * 0.008]); x += w0; }
    if (r() > 0.86 && x + h * 0.36 < x1) { const h2 = H * (0.62 + r() * 0.16), a = 0.24, w = 0.045 * u; book(b, w, h2, d * 0.9, { c: pick(), style: floor(r() * 5) }, [x + h2 * sin(a) + (w / 2) * cos(a) + 0.002, y + (w / 2) * sin(a), z], [0, 0, a]); x += h2 * sin(a) + w * 1.1; }
  }
}
/** كتب مكدّسة أفقيًا، كعوبها نحو الناظر. ترجع ارتفاع الكدسة. */
export function bookPile(b: Bag, p: V3, n: number, r: () => number, u = 1, turn = 0.35) {
  let y = p[1]; for (let i = 0; i < n; i++) { const w = (0.032 + r() * 0.018) * u, h = (0.27 - i * 0.014 - r() * 0.02) * u, d = (0.19 - i * 0.006) * u, a = (r() - 0.5) * turn, q = new THREE.Vector3(h / 2, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a); book(b, w, h, d, { c: floor(r() * COVERS.length), style: floor(r() * 5) }, [p[0] + q.x, y + w / 2, p[2] + q.z], new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), PI / 2))).toArray().slice(0, 3) as V3); y += w; } return y;
}
/** خزانة كتب بإطار وكورنيش وقاعدة. */
export function bookcase({ w = 0.98, h = 2.12, d = 0.3, n = 5, seed = 7, c = "#7a4a30", fill = 1, trinkets = true, books = true, u = 1 }: { w?: number; h?: number; d?: number; n?: number; seed?: number; c?: string; fill?: number; trinkets?: boolean; books?: boolean; u?: number } = {}) {
  const b = new Bag(), r = seeded(seed * 131 + 5), dk = shade(c, 0.5), lt = shade(c, 1.28), in0 = 0.1, cell = (h - in0 - 0.09) / n; for (let i = 0; i < 6; i++) r();
  b.box([0, h / 2, -d / 2 + 0.012], [w, h, 0.02], shade(c, 0.36)); for (const s of [-1, 1]) { b.box([s * (w / 2 - 0.022), h / 2, 0], [0.044, h, d], c); b.box([s * (w / 2 - 0.022), h / 2, d / 2 + 0.004], [0.05, h, 0.012], lt); }
  b.soft([0, h + 0.012, 0.01], [w + 0.1, 0.05, d + 0.08], 0.014, lt); b.box([0, h - 0.035, 0.008], [w + 0.03, 0.05, d + 0.02], c); b.box([0, 0.045, 0.01], [w + 0.04, 0.09, d + 0.03], dk);
  for (let i = 0; i < n; i++) {
    const y = in0 + i * cell, L = -w / 2 + 0.052, R = w / 2 - 0.052, H = cell - 0.05; b.box([0, y - 0.013, 0], [w - 0.08, 0.026, d - 0.02], c); b.box([0, y - 0.013, d / 2 - 0.006], [w - 0.08, 0.03, 0.012], lt); if (!books) continue;
    const spot = trinkets && w > 0.7 ? i % 4 : -1, room = spot === 1 || spot === 2 ? 0.26 : spot === 3 ? 0.3 : 0, left = spot === 2; const a = left ? L + room : L, z = (R - room * Number(!left)) * fill + a * (1 - fill) * Number(fill < 1); bookRow(b, a, max(a + 0.1, z), y, 0.0, H, d * 0.72, r, u); const cx = left ? L + room / 2 - 0.01 : R - room / 2 + 0.015;
    if (spot === 1) { b.cyl([cx, y + 0.012, 0.02], 0.055, 0.065, 0.024, "#c98d45"); b.cyl([cx, y + 0.045, 0.02], 0.012, 0.012, 0.05, "#c98d45"); b.add(BALL, (x, q, k) => (sin(x * 5 + q * 4) + sin(k * 6 - q * 3) > 0.35 ? "#8fae6a" : "#3f7f93"), [cx, y + 0.15, 0.02], [0.3, 0.5, 0.35], [0.085, 0.085, 0.085]); b.add(new THREE.TorusGeometry(0.095, 0.008, 5, 18, PI * 1.2), "#e0b070", [cx, y + 0.15, 0.02], [0, 0.4, -1.9]); }
    if (spot === 2) { const t = bookPile(b, [cx - 0.0, y, 0.0], 3, r, 0.82, 0.2); b.cyl([cx, t + 0.035, 0.02], 0.026, 0.03, 0.07, "#f6e6c4"); b.ball([cx, t + 0.085, 0.02], [0.009, 0.02, 0.009], "#ffd36a"); }
    if (spot === 3) { b.cyl([cx, y + 0.05, 0.02], 0.055, 0.04, 0.1, "#c26a42"); b.cyl([cx, y + 0.095, 0.02], 0.062, 0.06, 0.022, "#d98257"); leaves(b, [cx, y + 0.17, 0.02], [0.1, 0.075, 0.085], 34, 0.075, ["#3d5c3a", "#6f9150", "#a3b968"], r, 0.5); }
  }
  return b.done();
}

/** ورقة مطويّة على عرقها الأوسط، طولها 1 على y. */
const LEAF = (() => { const g = new THREE.BufferGeometry(), v: number[] = [], f = 0.12, side = (s: number) => { const a = [0, 0, 0], q = [s * 0.27, 0.36, f], e = [s * 0.2, 0.7, f * 0.7], m = [0, 0.45, 0], t = [0, 1, -0.12]; for (const T of [[a, q, m], [m, q, e], [m, e, t]]) v.push(...(s > 0 ? [...T[0], ...T[1], ...T[2]] : [...T[0], ...T[2], ...T[1]])); }; side(1); side(-1); const back = v.slice(); for (let i = 0; i < back.length; i += 9) v.push(...back.slice(i, i + 3), ...back.slice(i + 6, i + 9), ...back.slice(i + 3, i + 6)); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; })();
/** كتلة أوراق حول مركز: كل ورقة تتجه إلى الخارج وتتدلى، وإضاءتها من شكل الكتلة كلها فتبدو كتلة لا أشواكًا. */
export function leaves(b: Bag, c: V3, s: V3, n: number, size: number, tone: [string, string, string], r: () => number, droop = 0.35) {
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r() * 0.5, k = Math.sqrt(1 - y * y), R = 0.62 + r() * 0.38; o.set(k * cos(a), y, k * sin(a)); d.copy(o); d.y -= droop * (0.6 + r() * 0.8); d.normalize(); q.setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28)); e.setFromQuaternion(q);
    const z = size * (0.78 + r() * 0.44), lit = o.y * 0.5 + 0.5 + (R - 0.8) * 0.9 + (r() - 0.5) * 0.3, col = lit < 0.42 ? tone[0] : lit < 0.8 ? tone[1] : tone[2], g = LEAF.clone(), nr = g.attributes.normal, inv = q.clone().invert(), w = o.clone().applyQuaternion(inv); for (let j = 0; j < nr.count; j++) nr.setXYZ(j, w.x * 0.8 + nr.getX(j) * 0.25, w.y * 0.8 + nr.getY(j) * 0.25, w.z * 0.8 + nr.getZ(j) * 0.25); g.normalizeNormals();
    b.add(g, col, [c[0] + o.x * s[0] * R, c[1] + o.y * s[1] * R, c[2] + o.z * s[2] * R], [e.x, e.y, e.z], [z, z, z]); g.dispose();
  }
}
const pot = (b: Bag, y: number, R: number, H: number, c: string) => { b.cyl([0, y + 0.012, 0], R * 1.02, R * 0.94, 0.024, shade(c, 0.7), undefined, 20); b.add(new THREE.LatheGeometry([[R * 0.62, 0], [R * 0.78, H * 0.3], [R * 0.92, H * 0.72], [R * 0.94, H * 0.8]].map(([x, z]) => new THREE.Vector2(x, z)), 20), c, [0, y + 0.02, 0]); b.cyl([0, y + 0.02 + H * 0.89, 0], R * 1.06, R * 1.02, H * 0.2, shade(c, 1.2), undefined, 20); b.cyl([0, y + 0.022 + H * 0.985, 0], R * 0.92, R * 0.92, 0.012, "#3a2622", undefined, 20); return y + 0.02 + H; };
const stem = (b: Bag, pts: V3[], a: number, c: string) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 10, a, 6), c);
/** شجيرة تين في أصيص: ثلاث سيقان تلتف، وتفرعات، وتاج من كتل ورق. الارتفاع يقارب 1.5 متر. ترجع الأصيص منفصلًا عن الأغصان لتتمايل. */
export function shrub(seed = 3, c = "#5c8048", clay = "#bd6a42") {
  const r = seeded(seed * 97 + 11), base = new Bag(), b = new Bag(); for (let i = 0; i < 5; i++) r(); const top = pot(base, 0, 0.2, 0.32, clay), bark = "#8a6244", tone: [string, string, string] = [shade(c, 0.5), c, mix(c, "#dbe08a", 0.42)];
  for (let i = 0; i < 3; i++) { const a = i * 2.1, q = 0.035; stem(b, [[cos(a) * q, top - 0.03, sin(a) * q], [cos(a + 1.6) * q, top + 0.16, sin(a + 1.6) * q], [cos(a + 3.2) * q, top + 0.34, sin(a + 3.2) * q], [cos(a) * 0.1, top + 0.56, sin(a) * 0.09]], 0.017, i ? bark : shade(bark, 1.2)); }
  const puffs: [V3, V3, number][] = [[[0, top + 0.72, 0], [0.24, 0.2, 0.22], 58], [[-0.2, top + 0.52, 0.06], [0.17, 0.13, 0.16], 34], [[0.21, top + 0.58, 0.03], [0.17, 0.14, 0.16], 36], [[0.03, top + 0.96, -0.01], [0.17, 0.15, 0.16], 40], [[-0.13, top + 0.82, 0.1], [0.14, 0.12, 0.13], 28], [[0.14, top + 0.44, 0.12], [0.12, 0.09, 0.11], 20], [[0.13, top + 0.84, 0.09], [0.13, 0.11, 0.12], 24]];
  puffs.forEach(([p, s, n]) => { stem(b, [[p[0] * 0.25, top + 0.3, p[2] * 0.25], [p[0] * 0.6, (top + 0.3 + p[1]) / 2, p[2] * 0.6], p], 0.009, bark); leaves(b, p, s, n, 0.13, tone, r); }); return { base: base.done(), crown: b.done(), top };
}
/** نبتة صغيرة: 0 غرنوقي مزهر، 1 لبلاب متدلٍ، 2 عشب عريض الورق. الارتفاع يقارب 0.42 متر. */
export function potted(seed = 1, c = "#5f8a4c", clay = "#c26a42") {
  const r = seeded(seed * 61 + 17), base = new Bag(), b = new Bag(); for (let i = 0; i < 5; i++) r(); const top = pot(base, 0, 0.095, 0.15, clay), kind = seed % 3, tone: [string, string, string] = [shade(c, 0.52), c, mix(c, "#dbe08a", 0.4)];
  if (kind === 0) { leaves(b, [0, top + 0.08, 0], [0.13, 0.085, 0.12], 46, 0.085, tone, r, 0.1); const fl = ["#e2604f", "#f08a78", "#ffc0a4"]; ([[-0.07, 0.24, 0.02], [0.06, 0.285, 0.0], [0.02, 0.21, 0.08]] as V3[]).forEach((p) => { stem(b, [[p[0] * 0.3, top, p[2] * 0.3], [p[0] * 0.8, top + p[1] * 0.5, p[2] * 0.8], [p[0], top + p[1] - 0.02, p[2]]], 0.006, tone[1]); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i / 9; b.ball([p[0] + cos(a) * 0.032 * k, top + p[1] + 0.018 - k * 0.022, p[2] + sin(a) * 0.032 * k], [0.018, 0.015, 0.018], fl[i % 3]); } }); }
  else if (kind === 1) { leaves(b, [0, top + 0.05, 0], [0.12, 0.065, 0.12], 40, 0.075, tone, r, 0.2); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, l = 0.1 + r() * 0.12; for (let k = 1; k < 5; k++) { const q = k / 4; leaves(b, [cos(a) * (0.1 + q * 0.035), top + 0.02 - q * l, sin(a) * (0.1 + q * 0.035)], [0.018, 0.02, 0.018], 3, 0.06, tone, r, 0.8); } } }
  else for (let i = 0; i < 16; i++) { const a = i * 2.4, t = 0.18 + (i % 5) * 0.17, z = 0.24 + r() * 0.08; b.add(LEAF, tone[i % 5 < 2 ? 2 : i % 5 < 4 ? 1 : 0], [cos(a) * 0.02, top - 0.01, sin(a) * 0.02], new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(sin(t) * cos(a), cos(t), sin(t) * sin(a)))).toArray().slice(0, 3) as V3, [z * 0.75, z, z * 0.75]); }
  return { base: base.done(), crown: b.done(), top };
}

/** كرسي وثير مجنّح: ظهر مقوّس منجّد بأزرار، ومساند ملفوفة، ووسادة وغطاء صوفي. واجهته نحو +z، وعرض مقعده يتبع w. */
export function wingchair(c = "#5d7f58", { w = 0.8, throwOn = true, pillow = "#e0a24a" }: { w?: number; throwOn?: boolean; pillow?: string } = {}) {
  const b = new Bag(), dk = shade(c, 0.62), lt = mix(c, "#e8dfa8", 0.24), pipe = mix(c, "#f3e3b4", 0.58), leg = "#6b3e2a", W = w / 2, S = W - 0.13;
  for (const x of [-1, 1]) for (const z of [-0.26, 0.27]) { b.cyl([x * (W - 0.09), 0.065, z], 0.028, 0.016, 0.13, leg); b.cyl([x * (W - 0.09), 0.125, z], 0.036, 0.034, 0.025, "#c98d45"); }
  b.soft([0, 0.24, 0], [w - 0.06, 0.2, 0.68], 0.05, dk); b.soft([0, 0.155, 0.335], [w - 0.1, 0.022, 0.03], 0.01, pipe);
  const cushions = max(1, Math.round(S / 0.4)); for (let i = 0; i < cushions; i++) { const cw = (S * 2) / cushions, x = -S + cw * (i + 0.5); b.soft([x, 0.405, 0.06], [cw - 0.012, 0.15, 0.58], 0.06, lt); b.soft([x, 0.405, 0.352], [cw - 0.05, 0.018, 0.012], 0.006, pipe); }
  // الظهر: قوس علوي مبثوق، وبطانة أفتح وأزرار غائرة
  const arch = (hw: number, h: number, k: number) => { const s = new THREE.Shape(); s.moveTo(-hw, 0); s.lineTo(-hw, h - k); s.bezierCurveTo(-hw, h - k * 0.2, -hw * 0.6, h, 0, h); s.bezierCurveTo(hw * 0.6, h, hw, h - k * 0.2, hw, h - k); s.lineTo(hw, 0); s.closePath(); return s; }, ex = (s: THREE.Shape, d: number, v: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: v, bevelThickness: v, bevelSegments: 3, curveSegments: 10 });
  const tilt: V3 = [-0.13, 0, 0]; b.add(ex(arch(W - 0.075, 0.82, 0.2), 0.09, 0.03), dk, [0, 0.33, -0.36], tilt); b.add(ex(arch(W - 0.12, 0.72, 0.18), 0.05, 0.032), c, [0, 0.38, -0.262], tilt); b.add(ex(arch(S - 0.035, 0.58, 0.15), 0.03, 0.03), lt, [0, 0.45, -0.218], tilt);
  const cols = max(3, Math.round(w / 0.24)); for (let y = 0; y < 3; y++) for (let x = 0; x < cols - (y % 2); x++) { const px = (x - (cols - 1 - (y % 2)) / 2) * ((S * 1.5) / cols), py = 0.62 + y * 0.145; b.ball([px, py, -0.155 - (py - 0.45) * 0.13], [0.017, 0.017, 0.012], dk); }
  // الجناحان والمساند الملفوفة
  for (const s of [-1, 1]) {
    const g = new THREE.Shape(); g.moveTo(-0.3, 0.42); g.lineTo(-0.36, 1.04); g.bezierCurveTo(-0.3, 1.14, -0.16, 1.1, -0.12, 0.96); g.bezierCurveTo(-0.09, 0.84, -0.13, 0.72, -0.02, 0.6); g.lineTo(-0.02, 0.42); g.closePath(); b.add(ex(g, 0.045, 0.02), s < 0 ? c : shade(c, 0.86), [s * (W - 0.055) - 0.022, 0, 0], [0, -PI / 2, 0], [1, 1, 1]);
    b.soft([s * (W - 0.075), 0.41, 0.0], [0.12, 0.3, 0.68], 0.045, c); b.cyl([s * (W - 0.07), 0.585, 0.01], 0.075, 0.075, 0.64, mix(c, "#e8dfa8", 0.12), [PI / 2, 0, 0], 16); b.cyl([s * (W - 0.07), 0.585, 0.335], 0.066, 0.066, 0.02, lt, [PI / 2, 0, 0], 16); b.add(new THREE.TorusGeometry(0.066, 0.009, 5, 18), pipe, [s * (W - 0.07), 0.585, 0.342]); b.ball([s * (W - 0.07), 0.585, 0.347], [0.018, 0.018, 0.01], "#c98d45"); b.box([s * (W - 0.07), 0.36, 0.343], [0.012, 0.3, 0.012], pipe);
  }
  if (pillow) { b.soft([0.07, 0.585, -0.085], [0.3, 0.28, 0.1], 0.05, pillow, [-0.28, 0.16, 0.2]); b.soft([0.07, 0.585, -0.034], [0.15, 0.13, 0.02], 0.009, shade(pillow, 0.66), [-0.28, 0.16, 0.985]); }
  if (throwOn) { const cols2 = ["#f2dfb4", "#c4583e", "#f2dfb4", "#4a6a86", "#f2dfb4", "#c4583e", "#f2dfb4"]; cols2.forEach((k, i) => { const z = 0.0 + i * 0.042, x = -(W - 0.07); b.add(new THREE.CylinderGeometry(0.085, 0.085, 0.043, 12, 1, true, -PI / 2, PI), k, [x, 0.588, z], [PI / 2, 0, 0], [1, 1, 1]); b.box([x - 0.086, 0.47, z], [0.012, 0.24, 0.043], shade(k, 0.9)); b.box([x + 0.086, 0.55, z], [0.012, 0.08, 0.043], k); b.box([x - 0.086, 0.335, z], [0.008, 0.03, 0.02], "#f2dfb4"); }); }
  return b.done();
}
/** دفتر مفتوح بصفحات منحنية، عليها فقرات ورسم صغير. مركزه عند خط الطي. */
export function openBook(b: Bag, p: V3, turn = 0, u = 1) {
  const H = 0.25 * u, W = 0.18 * u, at = (x: number) => (0.012 + 0.024 * Math.pow(sin(min(1, x * 1.25 + 0.06) * PI), 0.7) * (1 - x * 0.45)) * u, sheet = (s: number, x0: number, x1: number, z0: number, z1: number, lift: number) => { const v: number[] = [], N = 6; for (let i = 0; i < N; i++) { const a = x0 + ((x1 - x0) * i) / N, c = x0 + ((x1 - x0) * (i + 1)) / N, A = [s * a * W, at(a) + lift, z0 * H], B = [s * c * W, at(c) + lift, z0 * H], C = [s * c * W, at(c) + lift, z1 * H], D = [s * a * W, at(a) + lift, z1 * H]; v.push(...(s > 0 ? [...A, ...D, ...C, ...A, ...C, ...B] : [...A, ...C, ...D, ...A, ...B, ...C])); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
  const r: V3 = [0, turn, 0]; b.add(CUBE, "#8c3a36", p, r, [W * 2.08, 0.009, H * 1.06]); for (const s of [-1, 1]) { b.add(sheet(s, 0, 1, -0.5, 0.5, 0), "#fbf0d2", p, r); b.add(CUBE, "#e2cd9c", new THREE.Vector3(s * W * 0.985, 0.009 * u, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn).add(new THREE.Vector3(...p)).toArray() as V3, r, [0.006, 0.014 * u, H]); }
  const ink = "#b99a78"; b.add(sheet(-1, 0.18, 0.86, -0.38, -0.3, 0.0016), "#a4503e", p, r); for (const [a, c, e] of [[-0.18, -0.1, 0.86], [-0.02, 0.06, 0.86], [0.14, 0.22, 0.6]]) b.add(sheet(-1, 0.14, e, a, c, 0.0016), ink, p, r); b.add(sheet(1, 0.2, 0.8, -0.38, -0.06, 0.0016), "#d9b98a", p, r); b.add(sheet(1, 0.34, 0.62, -0.32, -0.14, 0.003), "#5f8a7a", p, r); for (const [a, c, e] of [[0.06, 0.14, 0.86], [0.22, 0.3, 0.55]]) b.add(sheet(1, 0.16, e, a, c, 0.0016), ink, p, r);
}
export const paintOf = () => new THREE.MeshLambertMaterial({ vertexColors: true });
/** كتاب بأبعاد الوحدة للرفوف الكبيرة: الرمادي يأخذ لون الغلاف، والذهبي والورق يبقيان كما هما. */
let one: THREE.BufferGeometry | null = null;
export function bookUnit() {
  if (one) return one; const b = new Bag(), w = 0.05, h = 0.28, d = 0.18, t = 0.007; for (const s of [-1, 1]) b.box([s * (w / 2 - t / 2), 0, 0], [t, h, d], s < 0 ? "#ffffff" : "#c8c8c8"); b.box([0, -0.004, -0.004], [w - t * 2, h - 0.014, d - 0.012], "#f3e3bd"); const sp = (y: number, q: number, k: number, c: string) => b.add(SPINE, c, [0, y, d / 2 - 0.002], [0, 0, 0], [w * k, q, w * 0.5 * k]);
  sp(0, h, 1, "#ffffff"); sp(h * 0.34, 0.016, 1.04, "#ecc886"); sp(-h * 0.34, 0.016, 1.04, "#ecc886"); sp(h * 0.16, 0.05, 1.03, "#b0b0b0"); one = b.done(); one.scale(1 / w, 1 / h, 1 / d); return one;
}
/** رف فيه كتب المستخدم الفعلية: لكل كتاب لونه، والباقي فارغ لما سيقرؤه. */
export function shelfOf(books: { x: number; y: number; w: number; h: number; c: string }[], w: number, h: number, n: number, c: string) {
  const b = new Bag(), lt = shade(c, 1.28), cell = (h - 0.19) / n; b.box([0, h / 2, -0.138], [w, h, 0.02], shade(c, 0.36)); for (const s of [-1, 1]) b.box([s * (w / 2 - 0.022), h / 2, 0], [0.044, h, 0.3], c); b.soft([0, h + 0.012, 0.01], [w + 0.1, 0.05, 0.38], 0.014, lt); b.box([0, h - 0.035, 0.008], [w + 0.03, 0.05, 0.32], c); b.box([0, 0.045, 0.01], [w + 0.04, 0.09, 0.33], shade(c, 0.5));
  for (let i = 0; i < n; i++) { const y = 0.1 + i * cell; b.box([0, y - 0.013, 0], [w - 0.08, 0.026, 0.28], c); b.box([0, y - 0.013, 0.146], [w - 0.08, 0.03, 0.012], lt); }
  const u = bookUnit(); for (const k of books) { const col = u.attributes.color, own = new THREE.Color(k.c), g = u.clone(), a = g.attributes.color as THREE.BufferAttribute; for (let i = 0; i < col.count; i++) if (col.getX(i) - col.getZ(i) < 0.05) a.setXYZ(i, col.getX(i) * own.r, col.getY(i) * own.g, col.getZ(i) * own.b); b.raw(g, [k.x, 0.1 + k.y * cell + k.h / 2, 0.01], [k.w * 0.92, k.h, 0.2]); } return b.done();
}
