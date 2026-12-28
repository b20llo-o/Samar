import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
/** أدوات بناء المملكة: مجسمات ملوّنة تُدمج معًا، ولكل سطح نقش يرسمه المظلل (قرميد، حجر، ألواح…). الوحدة متر. */
export type V3 = [number, number, number];
export const seeded = (s: number) => { const f = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 6; i++) f(); return f; };
export const NONE = 0, TILE = 1, BRICK = 2, PLANK = 3, ABLAQ = 4, STONE = 5, COBBLE = 6, LOGS = 7, BARK = 8, SNOW = 9;
const { sin, cos, PI } = Math, col = new THREE.Color();
export const tint = (c: string, k: number) => `#${col.set(c).multiplyScalar(k).getHexString()}`;
const CUBE = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.IcosahedronGeometry(1, 1);
export const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };

export type Lamp = { p: THREE.Vector3; c: string; r: number; k: number };
export class Kit {
  /** مصادر الضوء الدافئ: تُسجَّل مع كل نافذة وفانوس، ثم تُرسم في خريطة ضوء واحدة. */
  lamps: Lamp[] = [];
  /** نسخة خفيفة للبعيد: ورق أقل وأكبر، بالهيئة نفسها. */
  lite = false;
  lamp(p: V3, r = 6, k = 0.8, c = "#ff9a48") { this.lamps.push({ p: this.where(p), r, k, c }); return this; }
  private solid: THREE.BufferGeometry[] = []; private lit: THREE.BufferGeometry[] = []; private m = new THREE.Matrix4();
  at(x = 0, y = 0, z = 0, r = 0, s = 1) { this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(s, s, s)); return this; }
  /** موضع نقطة محلية في العالم. */
  where(p: V3) { return new THREE.Vector3(...p).applyMatrix4(this.m); }
  add(g: THREE.BufferGeometry, c: string, pat = NONE, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], glow = false) {
    const q = g.index ? g.toNonIndexed() : g.clone(), n = q.attributes.position.count; for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k);
    const a = new Float32Array(n * 3), b = new Float32Array(n).fill(pat); col.set(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.setAttribute("pat", new THREE.BufferAttribute(b, 1));
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))).applyMatrix4(this.m); (glow ? this.lit : this.solid).push(q); return this;
  }
  box(p: V3, s: V3, c: string, pat = NONE, r?: V3) { return this.add(CUBE, c, pat, p, r, s); }
  /** صندوق قاعدته عند y. */
  up(x: number, y: number, z: number, w: number, h: number, d: number, c: string, pat = NONE) { return this.add(CUBE, c, pat, [x, y + h / 2, z], undefined, [w, h, d]); }
  glow(p: V3, s: V3, c = "#ffc76a", r?: V3) { return this.add(CUBE, c, 0, p, r, s, true); }
  ball(p: V3, s: V3, c: string, pat = NONE, glow = false) { return this.add(BALL, c, pat, p, undefined, s, glow); }
  cyl(p: V3, a: number, b: number, h: number, c: string, pat = NONE, r?: V3, n = 12, glow = false) { const g = new THREE.CylinderGeometry(a, b, h, n); return this.add(pat ? flat(g) : g, c, pat, p, r, undefined, glow); }
  tube(pts: V3[], a: number, c: string, pat = NONE, n = 14, sides = 7) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, a, sides), c, pat); }
  /** أنبوب يضيق نحو طرفه؛ للجذوع والأغصان. */
  limb(pts: V3[], a: number, b: number, c: string, pat = BARK, n = 14, sides = 9) { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, n, 1, sides), q = g.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, o); const k = a + (b - a) * (i / n); for (let j = 0; j <= sides; j++) { const w = i * (sides + 1) + j; v.fromBufferAttribute(q, w).sub(o).multiplyScalar(k).add(o); q.setXYZ(w, v.x, v.y, v.z); } } g.computeVertexNormals(); return this.add(g, c, pat); }
  /** سقف جملون بحواف بارزة وعارضة علوية، يمتد على x. */
  gable(x: number, y: number, z: number, w: number, d: number, h: number, c: string, wall: string, pat = TILE, wp = NONE) {
    const o = 0.45, L = Math.hypot(d / 2, h), a = Math.atan2(h, d / 2), k = (L + o) / L; for (const s of [-1, 1]) { const L2 = L * k; this.box([x, y + h - (Math.sin(a) * L2) / 2 + 0.08, z + s * (Math.cos(a) * L2) / 2], [w + o * 2, 0.16, L2], c, pat, [s * a, 0, 0]); this.box([x, y + h - Math.sin(a) * L2 + 0.06, z + s * Math.cos(a) * L2], [w + o * 2, 0.16, 0.14], tint(c, 0.6)); }
    this.box([x, y + h + 0.14, z], [w + o * 2 + 0.1, 0.2, 0.26], tint(c, 0.7)); const t = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); this.add(new THREE.ExtrudeGeometry(t, { depth: w, bevelEnabled: false }), wall, wp, [x - w / 2, y, z], [0, PI / 2, 0]);
    for (const s of [-1, 1]) for (const q of [-1, 1]) this.box([x + s * (w / 2 + o), y + (h - (Math.sin(a) * L * k) / 2) + 0.02, z + (q * Math.cos(a) * L * k) / 2], [0.1, 0.26, L * k], tint(c, 0.5), NONE, [q * a, 0, 0]); return this;
  }
  /** سقف رباعي مقوّس بأطراف مرفوعة. */
  pagoda(x: number, y: number, z: number, r: number, h: number, c: string, sx = 1, sz = 1) { const p: THREE.Vector2[] = [new THREE.Vector2(0.02, h)]; for (let i = 0; i <= 7; i++) { const t = i / 7; p.push(new THREE.Vector2(0.12 + (r - 0.12) * t, h * (1 - t) ** 1.9 + 0.12 * t ** 6 * h)); } p.push(new THREE.Vector2(r * 0.98, -0.18), new THREE.Vector2(0.02, -0.1)); this.add(flat(new THREE.LatheGeometry(p.reverse(), 4, PI / 4)), c, TILE, [x, y, z], [0, 0, 0], [sx, 1, sz]); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; this.limb([[x + sin(a) * 0.1 * sx, y + h, z + cos(a) * 0.1 * sz], [x + sin(a) * r * 0.5 * sx, y + h * 0.3, z + cos(a) * r * 0.5 * sz], [x + sin(a) * r * 1.02 * sx, y + 0.12 * h + 0.06, z + cos(a) * r * 1.02 * sz]], 0.1, 0.09, tint(c, 0.62), NONE, 8, 5); } return this; }
  dome(p: V3, r: number, c: string, k = 1.15, tip = "#e0b050") { const q: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * PI * 0.5; q.push(new THREE.Vector2(r * cos(a) * (1 + 0.09 * sin(t * PI)), r * k * sin(a) + (t > 0.85 ? (t - 0.85) * r * 0.9 : 0))); } this.add(new THREE.LatheGeometry(q, 20), c, NONE, p); this.cyl([p[0], p[1] + r * k + r * 0.28, p[2]], 0.03, 0.07, r * 0.5, tip); return this.ball([p[0], p[1] + r * k + r * 0.55, p[2]], [0.1, 0.14, 0.1], tip); }
  /** قوس مدبب أو مستدير بعمق صغير. */
  arch(p: V3, w: number, h: number, c: string, r = 0, d = 0.08, glow = false, point = 0.25) { const s = new THREE.Shape(), k = h - w / 2 - point; s.moveTo(-w / 2, 0); s.lineTo(-w / 2, k); s.quadraticCurveTo(-w / 2, h - point * 0.6, 0, h); s.quadraticCurveTo(w / 2, h - point * 0.6, w / 2, k); s.lineTo(w / 2, 0); s.closePath(); return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }), c, NONE, p, [0, r, 0], undefined, glow); }
  /** نافذة بإطار وعوارض وحافة، وقد يكون تحتها حوض زهر. r اتجاه الجدار. */
  win(p: V3, w: number, h: number, r = 0, frame = "#4a2c22", light = "#ffc76a", box = false) { this.lamp([p[0] + sin(r) * 0.9, p[1] - 0.2, p[2] + cos(r) * 0.9], 3.6, 0.4); const n = [sin(r), cos(r)], t = [cos(r), -sin(r)], q = (u: number, v: number, o: number): V3 => [p[0] + t[0] * u + n[0] * o, p[1] + v, p[2] + t[1] * u + n[1] * o], R: V3 = [0, r, 0]; this.box(q(0, 0, 0.03), [w + 0.24, h + 0.24, 0.08], frame, NONE, R); this.glow(q(0, 0, 0.07), [w, h, 0.05], light, R); this.box(q(0, 0, 0.11), [0.09, h, 0.05], frame, NONE, R); this.box(q(0, h * 0.12, 0.11), [w, 0.09, 0.05], frame, NONE, R); this.box(q(0, -h / 2 - 0.14, 0.14), [w + 0.4, 0.12, 0.28], tint(frame, 1.5), NONE, R); if (box) { this.box(q(0, -h / 2 - 0.02, 0.3), [w + 0.1, 0.22, 0.26], "#8a4a30", NONE, R); for (let i = 0; i < 5; i++) { const u = (i / 4 - 0.5) * w; this.ball(q(u, -h / 2 + 0.16, 0.3), [0.15, 0.14, 0.14], i % 2 ? "#4f7f40" : "#6b9a4a"); this.ball(q(u + 0.07, -h / 2 + 0.29, 0.36), [0.075, 0.075, 0.075], ["#f06a6a", "#ffd06a", "#f49ac0"][i % 3]); } } return this; }
  /** فانوس معلق أو قائم. */
  lantern(p: V3, s = 1, c = "#ffb84a") { this.lamp(p, 5 * s, 0.7, c); this.ball(p, [0.17 * s, 0.22 * s, 0.17 * s], c, 0, true); this.cyl([p[0], p[1] + 0.23 * s, p[2]], 0.09 * s, 0.13 * s, 0.07 * s, "#5a3424"); return this.cyl([p[0], p[1] - 0.23 * s, p[2]], 0.12 * s, 0.08 * s, 0.06 * s, "#5a3424"); }
  post(x: number, y: number, z: number, h = 2.8, c = "#ffc05a") { this.lamp([x, y + h, z], 8, 0.95); this.cyl([x, y + 0.1, z], 0.13, 0.17, 0.2, "#33293a"); this.cyl([x, y + h / 2, z], 0.055, 0.07, h, "#3f3446"); this.box([x, y + h - 0.02, z], [0.34, 0.07, 0.34], "#2f2638"); this.glow([x, y + h + 0.17, z], [0.24, 0.32, 0.24], c); this.cyl([x, y + h + 0.43, z], 0.04, 0.24, 0.18, "#2f2638", NONE, undefined, 6); return this; }
  fence(a: V3, b: V3, c = "#7a5236") { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.1)), r = -Math.atan2(b[2] - a[2], b[0] - a[0]); for (let i = 0; i <= n; i++) { const t = i / n; this.up(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.1, a[2] + (b[2] - a[2]) * t, 0.13, 0.95, 0.13, tint(c, 0.85)); } for (const h of [0.35, 0.65]) this.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2], [L, 0.09, 0.06], c, NONE, [0, r, 0]); return this; }
  done() { const f = (l: THREE.BufferGeometry[]) => { const g = l.length ? mergeGeometries(l)! : null; l.forEach((x) => x.dispose()); return g; }, r = { solid: f(this.solid), lit: f(this.lit) }; this.solid = []; this.lit = []; return r; }
}

/** كتلة ورق: نواة داكنة حولها أوراق معينية تتجه إلى الخارج، وضوؤها من شكل الكتلة. */
export function puff(k: Kit, c: V3, s: V3, n: number, size: number, tone: string[], r: () => number, droop = 0.2) {
  if (k.lite) { n = Math.max(14, Math.round(n * 0.13)); size *= 2.25; } k.ball(c, k.lite ? [s[0] * 0.66, s[1] * 0.66, s[2] * 0.66] : [s[0] * 0.5, s[1] * 0.5, s[2] * 0.5], tone[0]); const up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), inv = new THREE.Quaternion(), w = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r() * 0.6, h = Math.sqrt(1 - y * y), R = 0.5 + Math.sqrt(r()) * 0.58; o.set(h * cos(a), y, h * sin(a)); d.copy(o); d.y -= droop + r() * droop; d.x += (r() - 0.5) * 0.9; d.normalize(); q.setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28)); e.setFromQuaternion(q); const z = size * (0.7 + r() * 0.6), t = o.y * 0.55 + 0.45 + (R - 0.92) * 1.4 + (r() - 0.5) * 0.35, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.3, 0.45, 0.08, 0, 1, 0, 0, 0, 0, 0, 1, 0, -0.3, 0.45, 0.08], 3)); inv.copy(q).invert(); w.copy(o).applyQuaternion(inv); g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [w.x, w.y, w.z]).flat(), 3)); k.add(g, tone[t < 0.36 ? 0 : t < 0.66 ? 1 : t < 0.9 ? 2 : Math.min(3, tone.length - 1)], NONE, [c[0] + o.x * s[0] * R, c[1] + o.y * s[1] * R, c[2] + o.z * s[2] * R], [e.x, e.y, e.z], [z, z, z]); }
}
