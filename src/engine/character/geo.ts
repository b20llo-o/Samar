import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Weights = [bone: number, w: number][];
export type WFn = (x: number, y: number, z: number) => Weights;
export type Ring = { p: [number, number, number]; a: number; b: number };
const V = THREE.Vector3;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export class Builder {
  pos: number[] = []; uv: number[] = []; col: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = []; nrm: number[] = [];
  get n() { return this.pos.length / 3; }
  vert(x: number, y: number, z: number, u: number, v: number, c: THREE.Color, w: Weights) {
    this.pos.push(x, y, z); this.uv.push(u, v); this.col.push(c.r, c.g, c.b);
    const s = w.reduce((a, b) => a + b[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(w[i]?.[0] ?? 0); this.sw.push((w[i]?.[1] ?? 0) / s); }
    return this.n - 1;
  }
  /** سطح يمر عبر حلقات متتالية على محور y أو x أو z. */
  loft(axis: "x" | "y" | "z", rings: Ring[], c: THREE.Color, w: WFn, o: { seg?: number; gap?: number; from?: number; to?: number; cap?: boolean; pleats?: number; amp?: (t: number) => number; uvs?: number; colorAt?: (t: number, a: number) => THREE.Color } = {}) {
    const seg = o.seg ?? 18;
    const start = this.n;
    const a0 = o.from ?? o.gap ?? 0, a1 = o.to ?? Math.PI * 2 - (o.gap ?? 0);
    const closed = a1 - a0 > 6.28;
    const k = axis === "y" ? 1 : axis === "x" ? 0 : 2;
    const asc = rings[rings.length - 1].p[k] > rings[0].p[k];
    const flip = axis === "y" ? !asc : asc;
    const S = o.uvs ?? 5;
    let len = 0;
    rings.forEach((r, i) => {
      if (i) len += new V(...r.p).distanceTo(new V(...rings[i - 1].p));
      const t = i / (rings.length - 1);
      for (let j = 0; j <= seg; j++) {
        const th = a0 + ((a1 - a0) * j) / seg;
        const m = 1 + (o.pleats ? Math.cos(o.pleats * th) * (o.amp?.(t) ?? 0.05 * t) : 0);
        const s = Math.sin(th) * r.a * m, q = Math.cos(th) * r.b * m;
        const x = axis === "y" ? r.p[0] + s : axis === "x" ? r.p[0] : r.p[0] + s;
        const y = axis === "y" ? r.p[1] : axis === "x" ? r.p[1] + s : r.p[1] + q;
        const z = axis === "z" ? r.p[2] : r.p[2] + q;
        this.vert(x, y, z, (th / 6.283) * Math.max(1, Math.round(((rings[0].a + rings[rings.length - 1].a) / 2) * 6.283 * S)), len * S, o.colorAt?.(t, th) ?? c, w(x, y, z));
      }
    });
    const N = seg + 1;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = start + i * N + j, b = a + 1, d = a + N, e = d + 1;
      if (flip) this.idx.push(a, d, b, b, d, e); else this.idx.push(a, b, d, b, e, d);
    }
    if (o.cap !== false && closed) for (const i of [0, rings.length - 1]) {
      const r = rings[i];
      const ce = this.vert(...r.p, 0, 0, o.colorAt?.(i ? 1 : 0, 0) ?? c, w(...r.p));
      for (let j = 0; j < seg; j++) { const a = start + i * N + j; if ((i === 0) !== flip) this.idx.push(ce, a + 1, a); else this.idx.push(ce, a, a + 1); }
    }
    this.normals(start, closed ? N : 0, rings.length);
  }
  ball(p: [number, number, number], r: [number, number, number], c: THREE.Color, w: Weights, o: { seg?: number; deform?: (v: THREE.Vector3) => void; rot?: THREE.Euler; top?: number } = {}) {
    const seg = o.seg ?? 14, rows = Math.max(6, Math.round(seg * 0.6)), start = this.n, v = new V();
    const rot = o.rot ? new THREE.Matrix4().makeRotationFromEuler(o.rot) : null;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) {
      const f = (i / rows) * (o.top ?? Math.PI), t = (j / seg) * Math.PI * 2;
      v.set(Math.sin(f) * Math.sin(t), Math.cos(f), Math.sin(f) * Math.cos(t)); o.deform?.(v);
      v.set(v.x * r[0], v.y * r[1], v.z * r[2]); if (rot) v.applyMatrix4(rot);
      this.vert(p[0] + v.x, p[1] + v.y, p[2] + v.z, (j / seg) * 2, (i / rows), c, w);
    }
    const N = seg + 1;
    for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = start + i * N + j; this.idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
    this.normals(start, N, rows + 1);
  }
  /** شريط مدبب: خصلة شعر أو شريطة. */
  ribbon(pts: THREE.Vector3[], out: (p: THREE.Vector3, i: number) => THREE.Vector3, width: (t: number) => number, thick: number, colorAt: (t: number) => THREE.Color, w: WFn, side?: (i: number) => THREE.Vector3) {
    const start = this.n, n = pts.length, K = 6, tan = new V(), sd = new V();
    const prof = [[-1, 0], [-0.5, 0.85], [0.5, 0.85], [1, 0], [0.4, -0.5], [-0.4, -0.5]];
    pts.forEach((p, i) => {
      tan.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      const o = out(p, i).clone(); o.addScaledVector(tan, -o.dot(tan)).normalize();
      if (side) { sd.copy(side(i)); o.crossVectors(sd, tan).normalize(); } else sd.crossVectors(tan, o).normalize();
      const t = i / (n - 1), W = width(t), H = thick * Math.min(1, W * 60);
      const c = colorAt(t);
      for (let k = 0; k < K; k++) {
        const x = p.x + sd.x * prof[k][0] * W + o.x * prof[k][1] * H, y = p.y + sd.y * prof[k][0] * W + o.y * prof[k][1] * H, z = p.z + sd.z * prof[k][0] * W + o.z * prof[k][1] * H;
        this.vert(x, y, z, k / K, t, c, w(x, y, z));
        const nx = o.x * (prof[k][1] >= 0 ? 1 : -0.6) + sd.x * prof[k][0] * 0.55, ny = o.y * (prof[k][1] >= 0 ? 1 : -0.6) + sd.y * prof[k][0] * 0.55, nz = o.z * (prof[k][1] >= 0 ? 1 : -0.6) + sd.z * prof[k][0] * 0.55, L = Math.hypot(nx, ny, nz) || 1;
        this.nrm[(this.n - 1) * 3] = nx / L; this.nrm[(this.n - 1) * 3 + 1] = ny / L; this.nrm[(this.n - 1) * 3 + 2] = nz / L;
      }
    });
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < K; k++) {
      const a = start + i * K + k, b = start + i * K + ((k + 1) % K), d = a + K, e = b + K;
      this.idx.push(a, b, d, b, e, d);
    }
  }
  private normals(start: number, seam: number, rows: number) {
    const N = this.nrm, P = this.pos, a = new V(), b = new V(), c = new V(), q = new V();
    for (let i = start * 3; i < this.n * 3; i++) N[i] = 0;
    for (let i = 0; i < this.idx.length; i += 3) {
      const [i0, i1, i2] = [this.idx[i], this.idx[i + 1], this.idx[i + 2]];
      if (i0 < start) continue;
      a.set(P[i0 * 3], P[i0 * 3 + 1], P[i0 * 3 + 2]); b.set(P[i1 * 3], P[i1 * 3 + 1], P[i1 * 3 + 2]).sub(a); c.set(P[i2 * 3], P[i2 * 3 + 1], P[i2 * 3 + 2]).sub(a);
      q.crossVectors(b, c);
      for (const k of [i0, i1, i2]) { N[k * 3] += q.x; N[k * 3 + 1] += q.y; N[k * 3 + 2] += q.z; }
    }
    if (seam) for (let r = 0; r < rows; r++) for (let k = 0; k < 3; k++) {
      const x = (start + r * seam) * 3 + k, y = (start + r * seam + seam - 1) * 3 + k, s = N[x] + N[y]; N[x] = N[y] = s;
    }
    for (let i = start; i < this.n; i++) { const L = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= L; N[i * 3 + 1] /= L; N[i * 3 + 2] /= L; }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx); return g;
  }
}
export const merge = (g: THREE.BufferGeometry[]) => mergeGeometries(g, false)!;

/** تدريج الظل: خطوات حادة للرسم الكلاسيكي، وناعم للنمط ثلاثي الأبعاد. */
export function ramp(kind: "hard" | "cel" | "soft") {
  const v = kind === "hard" ? [120, 255] : kind === "cel" ? [138, 205, 255, 255] : Array.from({ length: 32 }, (_, i) => 90 + (165 * i) / 31);
  const t = new THREE.DataTexture(new Uint8Array(v), v.length, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = kind === "soft" ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; return t;
}
