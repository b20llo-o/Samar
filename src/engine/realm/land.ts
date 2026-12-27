import * as THREE from "three";
import { NONE } from "./kit";
/** أرض المملكة: بحيرة في الوسط، ونهر يصعد إلى الشلالات، وحولها المدرجات والهضبة والجبال. منسوب الماء صفر. */
export const X0 = -150, X1 = 150, Z0 = -215, Z1 = 75, GRASS = 10, ROCK = 11, SAND = 12, WALL = 13;
const { hypot, abs, sin, floor, min, max } = Math;
export const sm = (a: number, b: number, x: number) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hs = (x: number, y: number) => { const q = sin(x * 127.1 + y * 311.7) * 43758.5453; return q - floor(q); };
export const noise = (x: number, y: number) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
export const fbm = (x: number, y: number, n = 4) => { let s = 0, a = 0.5, k = 1; for (let i = 0; i < n; i++) { s += a * noise(x * k + i * 17, y * k - i * 9); a *= 0.5; k *= 2.03; } return s; };
const ell = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => hypot((x - cx) / rx, (z - cz) / rz);
export const riverX = (z: number) => sin(z * 0.06) * 5 + (z + 100) * 0.02;
/** مدرجات الأحياء: المركز ونصفا القطر والمنسوب ونعومة الحافة. */
const DAM: [number, number, number, number, number][] = [[-34, -51, 27, 17, 3.6], [-46, -59, 16, 11, 8], [-49, -63.5, 10.5, 6.5, 12.6]], JAP: typeof DAM = [[43, -46, 27, 18, 3.4], [47, -54, 19, 11.5, 7.6], [52, -60, 11, 7, 12]];
export const TIERS = { DAM, JAP };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function ground(x: number, z: number): number {
  let h = 2.4 + fbm(x * 0.05, z * 0.05) * 2.6 - 0.8; const n = fbm(x * 0.03 + 5, z * 0.03, 5), rg = 1 - abs(2 * fbm(x * 0.022 + 9, z * 0.022 + 3, 5) - 1);
  const side = sm(66, 120, abs(x)) * sm(12, -50, z); h += side * (16 + 28 * n); const back = sm(-128, -178, z); { const gap = 1 - 0.62 * Math.exp(-(((x - 12) / 44) ** 2)); h = mix(h, (30 + rg * rg * 58 + 10 * n) * gap, back); }; h += sm(24, 60, z) * (3 + 4 * n) + sm(46, 75, z) * 5;
  const p = ell(x, z, 0, -122, 40 + 3 * sin(z * 0.4), 21 + 1.6 * sin(x * 0.45)); h = mix(h, 34 + (fbm(x * 0.2, z * 0.2) - 0.5) * 0.3, 1 - sm(1, 1.13, p)); h = mix(h, 30, 1 - sm(1, 1.35, ell(x, z, 67, -93, 17, 12)));
  h = mix(h, 1.7, 1 - sm(1, 1.4, ell(x, z, -47, -20, 17, 13)));
  for (const T of [DAM, JAP]) for (const [cx, cz, rx, rz, y] of T) h = mix(h, y, 1 - sm(1, y < 5 ? 1.14 : 1.05, ell(x, z, cx, cz, rx, rz)));
  h = mix(h, 3.1 + noise(x, z) * 0.12, 1 - sm(0.9, 1.35, ell(x, z, 7, 31, 13, 9)));
  const sea = sm(-60, -78, x) * sm(-70, -52, z), w = min(ell(x, z, -2, -9, 41, 24.5), ell(x, z, 0, -92, 17, 9), z < -26 && z > -96 ? abs(x - riverX(z)) / 6.2 : 9) + (n - 0.5) * 0.16;
  h = mix(h, -5, sea); h = mix(h, -3.2, 1 - sm(0.92, 1.08, w)); h = mix(h, 6.6 + n, 1 - sm(0.8, 1.25, ell(x, z, -82, -14, 11, 9))); return h;
}
/** الدروب المرصوفة. */
export const ROADS: [number, number][][] = [[[-58, -26], [-46, -31], [-30, -36], [-12, -36.5], [12, -36.5], [26, -34], [44, -31], [62, -36]], [[-46, -31], [-40, -40], [-36.5, -47], [-33, -55]], [[-55, -48], [-45, -46.5], [-37.5, -44], [-34, -38]], [[24, -46], [40, -47], [58, -48]], [[26, -34], [30, -42], [40, -47]], [[-16, 21], [0, 22.4], [8, 22], [20, 23], [36, 12], [46, -8], [48, -30]], [[-58, -14], [-46, -13], [-34, -18], [-36, -31]], [[-22, -112], [0, -106], [22, -112]], [[0, -106], [0, -116]]];
export const road = (x: number, z: number) => { let d = 99; for (const l of ROADS) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, e] = l[i], u = c - a, v = e - b, t = min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = min(d, hypot(x - a - u * t, z - b - v * t)); } return d; };
/** بعد النقطة عن أقرب أرض مرصوفة؛ يقرؤه المظلل فتأتي حواف الدروب ناعمة. */
export const paved = (x: number, z: number) => { let d = road(x, z); d = min(d, hypot((x - 7) / 1.25, z - 29.4) - 2.6, hypot(x - 1.6, z - 26.4) - 0.6, hypot(x - 12.6, z - 27.5) - 0.6); if (ELLD(x, z) < 1) d = min(d, noise(x * 0.35, z * 0.35) < 0.72 ? 0.6 : 2.4); return d; };
const ELLD = (x: number, z: number) => ((x + 34) / 26) ** 2 + ((z + 51) / 16) ** 2;
export const slope = (x: number, z: number) => hypot(ground(x + 0.8, z) - ground(x - 0.8, z), ground(x, z + 0.8) - ground(x, z - 0.8)) / 1.6;
export const snowy = (x: number, y: number, z: number) => sm(38, 48, y + 8 * noise(x * 0.1, z * 0.1)) * (z < -138 || abs(x) > 80 ? 1 : 0) + (1 - sm(1.25, 1.7, ell(x, z, 67, -93, 17, 12)));
const SNOWY = new THREE.Color("#dfe8f6"), d2 = new THREE.Color();
export function land() {
  const nx = 300, nz = 290, pos = new Float32Array((nx + 1) * (nz + 1) * 3), H = new Float32Array((nx + 1) * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = X0 + ((X1 - X0) * i) / nx, z = Z0 + ((Z1 - Z0) * j) / nz, y = ground(x, z); H[k] = y; pos.set([x, y, z], k * 3); }
  const P: number[] = [], C: number[] = [], T: number[] = [], N: number[] = [], c = new THREE.Color(), nrm = (i: number, j: number) => { const a = H[j * (nx + 1) + max(0, i - 1)], b = H[j * (nx + 1) + min(nx, i + 1)], d = H[max(0, j - 1) * (nx + 1) + i], e = H[min(nz, j + 1) * (nx + 1) + i], v = new THREE.Vector3((a - b) / 2, 1, (d - e) / 2).normalize(); return v; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const A = j * (nx + 1) + i, y = (H[A] + H[A + 1] + H[A + nx + 1] + H[A + nx + 2]) / 4; if (y < -3 && H[A] < -3) continue; const x = pos[A * 3] + 0.5, z = pos[A * 3 + 2] + 0.5, st = max(H[A], H[A + 1], H[A + nx + 1], H[A + nx + 2]) - min(H[A], H[A + 1], H[A + nx + 1], H[A + nx + 2]), v = noise(x * 0.35, z * 0.35), s = snowy(x, y, z);
    let pat = GRASS; if (st > 1.15 && !(st < 1.9 && y < 4.6 && paved(x, z) < 2.4)) { pat = ROCK; c.set(x < -8 && z > -72 && z < -34 && x > -66 ? "#b89a78" : x > 14 && z > -72 && z < -26 && x < 74 ? "#83807f" : "#75667a").multiplyScalar(0.85 + v * 0.3); if (z > -73 && z < -30 && abs(x) < 74) pat = WALL; } else if (y < 0.75) { pat = SAND; c.set("#c9a678").multiplyScalar(0.8 + v * 0.3); } else c.set(v > 0.62 ? "#6c8f45" : v > 0.34 ? "#527a3e" : "#42673a").lerp(new THREE.Color("#8f9a4c"), sm(0.55, 0.8, fbm(x * 0.06, z * 0.06)) * 0.5);
    if (st < 1.6 && s > 0.5) pat = NONE; 
    const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]; for (const [a, b] of q) { const k = b * (nx + 1) + a, n = nrm(a, b); P.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); N.push(n.x, n.y, n.z); const sw = min(1, snowy(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])) * sm(0.5, 0.78, n.y); d2.copy(c).lerp(SNOWY, sw); C.push(d2.r, d2.g, d2.b); T.push(pat); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("pat", new THREE.Float32BufferAttribute(T, 1)); return g;
}
