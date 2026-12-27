import * as THREE from "three";
import { Builder, clamp, merge, mix, ramp, smooth, type Ring, type WFn, type Weights } from "./geo";
import { drawFace, drawPattern, FACE_M, FACE_PX, type Expression } from "./face";
import { poseAngles, SEATED, type Pose } from "./poses";
import { BOTTOMS, HEADS, OUTERS, SHOES, TOPS, type CharacterSpec, type Garment, type Shape } from "./spec";

const BONES = ["hips", "spine", "chest", "neck", "head", "lUp", "lLo", "lHand", "rUp", "rLo", "rHand", "lLeg", "lKnee", "lFoot", "rLeg", "rKnee", "rFoot"] as const;
type B = (typeof BONES)[number];
export const VRM_BONES: Record<B, string> = { hips: "hips", spine: "spine", chest: "chest", neck: "neck", head: "head", lUp: "leftUpperArm", lLo: "leftLowerArm", lHand: "leftHand", rUp: "rightUpperArm", rLo: "rightLowerArm", rHand: "rightHand", lLeg: "leftUpperLeg", lKnee: "leftLowerLeg", lFoot: "leftFoot", rLeg: "rightUpperLeg", rKnee: "rightLowerLeg", rFoot: "rightFoot" };
const BI = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<B, number>;
const PARENT: Record<B, B | null> = { hips: null, spine: "hips", chest: "spine", neck: "chest", head: "neck", lUp: "chest", lLo: "lUp", lHand: "lLo", rUp: "chest", rLo: "rUp", rHand: "rLo", lLeg: "hips", lKnee: "lLeg", lFoot: "lKnee", rLeg: "hips", rKnee: "rLeg", rFoot: "rKnee" };
const V = THREE.Vector3;
const col = (h: string) => new THREE.Color(h);
const find = <T extends { id: string }>(l: T[], id: string) => l.find((x) => x.id === id) ?? l[0];

export type Quality = "high" | "low";

/** شخصية أنمي ثلاثية الأبعاد تُبنى بالكامل من المواصفات: جسد، وجه مرسوم، شعر، وملابس، على هيكل VRM. */
export class AnimeCharacter {
  group = new THREE.Group();
  bones: THREE.Bone[] = [];
  skeleton!: THREE.Skeleton;
  headTop = 1.65; seatY = 0.44;
  pose: Pose = "stand"; expression: Expression = "neutral";
  lookTarget: THREE.Vector3 | null = null;
  private faceCtx?: CanvasRenderingContext2D; private faceTex?: THREE.CanvasTexture; private faceKey = "";
  private cur: THREE.Quaternion[] = BONES.map(() => new THREE.Quaternion()); private poseT = 0; private blinkAt = 2; private hipsBase = new V(); private props = new Map<string, THREE.Object3D>();
  private trash: { dispose(): void }[] = [];
  meshes: THREE.SkinnedMesh[] = [];

  constructor(public spec: CharacterSpec, private q: Quality = "high") { this.build(); }

  private build() {
    const s = this.spec, chibi = s.style === "chibi", male = s.sex === "male";
    const bs = (0.93 + s.body.height * 0.14) * (chibi ? 0.56 : 1), hs = chibi ? 1.75 : 1.15 + (1 - s.age) * 0.1;
    const fat = (chibi ? 1.35 : 1) * mix(0.88, 1.2, s.body.build), limb = mix(0.94, 1.06, s.body.limbs);
    const shW = (male ? 0.128 : 0.105) * mix(0.9, 1.14, s.body.shoulders) * bs * (chibi ? 1.05 : 1);
    const P = (y: number) => y * bs;
    const armL = 0.235 * bs * limb, foreL = 0.215 * bs * limb;
    const y = { hips: P(0.88), spine: P(0.97), chest: P(1.09), neck: P(1.3), head: P(1.355), leg: P(0.84), knee: P(0.47), foot: P(0.075), arm: P(1.247) };
    const J: Record<B, [number, number, number]> = {
      hips: [0, y.hips, 0], spine: [0, y.spine, 0], chest: [0, y.chest, 0], neck: [0, y.neck, -0.008], head: [0, y.head, 0],
      lUp: [shW, y.arm, -0.005], lLo: [shW + armL, y.arm, -0.005], lHand: [shW + armL + foreL, y.arm, -0.005], rUp: [-shW, y.arm, -0.005], rLo: [-shW - armL, y.arm, -0.005], rHand: [-shW - armL - foreL, y.arm, -0.005],
      lLeg: [0.075 * bs * fat, y.leg, 0], lKnee: [0.075 * bs * fat, y.knee, 0.004], lFoot: [0.075 * bs * fat, y.foot, -0.012], rLeg: [-0.075 * bs * fat, y.leg, 0], rKnee: [-0.075 * bs * fat, y.knee, 0.004], rFoot: [-0.075 * bs * fat, y.foot, -0.012],
    };
    this.bones = BONES.map((b) => { const o = new THREE.Bone(); o.name = b; return o; });
    BONES.forEach((b, i) => {
      const p = PARENT[b], o = this.bones[i];
      o.position.set(...J[b]); if (p) { o.position.sub(new V(...J[p])); this.bones[BI[p]].add(o); } else this.group.add(o);
    });
    this.hipsBase.set(...J.hips);
    this.group.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    this.seatY = y.leg - 0.085 * bs * fat;

    // الأوزان
    const torsoW: WFn = (_x, py) => { const a = smooth(y.hips, y.spine + 0.04 * bs, py), b = smooth(y.spine + 0.02, y.chest + 0.05 * bs, py); return [[BI.hips, 1 - a], [BI.spine, a * (1 - b)], [BI.chest, a * b]]; };
    const legsW: WFn = (px, py) => {
      const L = smooth(-0.07 * bs, 0.07 * bs, px), dn = smooth(y.leg + 0.03 * bs, y.leg - 0.15 * bs, py), kn = smooth(y.knee + 0.05 * bs, y.knee - 0.06 * bs, py) * dn;
      const parts: Weights = [[BI.lLeg, L * (dn - kn)], [BI.rLeg, (1 - L) * (dn - kn)], [BI.lKnee, L * kn], [BI.rKnee, (1 - L) * kn]];
      return dn < 0.999 ? [[BI.hips, 1 - dn], ...parts].sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, 4) as Weights : parts;
    };
    const bodyW: WFn = (px, py, z) => (py > y.leg + 0.02 * bs ? torsoW(px, py, z) : legsW(px, py, z));
    const armW = (sd: 1 | -1): WFn => (px) => {
      const x = px * sd, a = smooth(shW - 0.035 * bs, shW + 0.035 * bs, x), e = smooth(shW + armL - 0.03 * bs, shW + armL + 0.03 * bs, x), h = smooth(shW + armL + foreL - 0.012, shW + armL + foreL + 0.012, x);
      const [u, l, hd] = sd === 1 ? [BI.lUp, BI.lLo, BI.lHand] : [BI.rUp, BI.rLo, BI.rHand];
      return [[BI.chest, 1 - a], [u, a * (1 - e)], [l, e * (1 - h)], [hd, h]];
    };
    const only = (b: B): Weights => [[BI[b], 1]];
    const headW: WFn = () => only("head");

    const main = new Builder(), skin = col(s.skin.color), groups = new Map<string, Builder>();
    const cloth = (g: Garment) => { if (g.pattern === "plain") return main; const k = `${g.pattern}|${g.color}|${g.color2}`; if (!groups.has(k)) groups.set(k, new Builder()); return groups.get(k)!; };
    const cc = (g: Garment) => (g.pattern === "plain" ? col(g.color) : col("#ffffff"));

    // قطاع الجذع
    const prof: [number, number, number][] = male
      ? [[0.78, 0.118, 0.096], [0.86, 0.122, 0.096], [0.97, 0.108, 0.082], [1.1, 0.128, 0.094], [1.2, 0.142, 0.092], [1.255, 0.118, 0.07], [1.3, 0.05, 0.048]]
      : [[0.78, 0.132, 0.1], [0.86, 0.134, 0.102], [0.97, 0.096, 0.076], [1.1, 0.112, 0.092], [1.18, 0.118, 0.093], [1.25, 0.098, 0.064], [1.3, 0.045, 0.043]];
    const torso = (py: number) => {
      const u = py / bs; let i = 0; while (i < prof.length - 2 && u > prof[i + 1][0]) i++;
      const t = clamp((u - prof[i][0]) / (prof[i + 1][0] - prof[i][0])), sm = t * t * (3 - 2 * t), up = smooth(1.0, 1.2, u);
      const f = u > 1.27 ? 1 : fat;
      return { a: mix(prof[i][1], prof[i + 1][1], sm) * bs * f * mix(1, shW / ((male ? 0.142 : 0.118) * bs), up), b: mix(prof[i][2], prof[i + 1][2], sm) * bs * f };
    };
    const armR = (t: number) => mix(0.033, 0.0195, t) * bs * mix(0.9, 1.12, s.body.build) * (male ? 1.1 : 1) * (chibi ? 1.45 : 1) + (t < 0.55 && t > 0.3 ? 0 : 0);
    const armX = (t: number) => shW + (armL + foreL) * t;

    // ——— الجسد الظاهر ———
    main.loft("y", [[1.24, 0.05], [1.3, 0.036], [1.36, 0.034], [1.42, 0.036]].map(([a, r]) => ({ p: [0, P(a), -0.008] as [number, number, number], a: r * bs * (male ? 1.2 : 1), b: r * bs * (male ? 1.2 : 1) })), skin, (_x, py) => { const h = smooth(y.neck, y.head + 0.02, py); return [[BI.neck, 1 - h], [BI.head, h]]; });
    const gloves = s.accessories.includes("gloves"), handC = gloves ? col(s.accent) : skin;
    for (const sd of [1, -1] as const) {
      const w = armW(sd), cx = (t: number): [number, number, number] => [sd * armX(t), y.arm, -0.005];
      main.loft("x", [-0.12, 0, 0.15, 0.35, 0.5, 0.56, 0.7, 0.88, 1].map((t) => ({ p: cx(t), a: armR(clamp(t)), b: armR(clamp(t)) })), skin, w, { seg: 12 });
      const hx = sd * armX(1), hb = only(sd === 1 ? "lHand" : "rHand"), k = bs * (chibi ? 1.3 : 1), hw: WFn = () => hb;
      main.loft("x", [[0, 0.013, 0.019], [0.02, 0.014, 0.029], [0.05, 0.0125, 0.033], [0.068, 0.01, 0.031]].map(([d, a, b]) => ({ p: [hx + sd * d * k, y.arm, 0], a: a * k, b: b * k })), handC, hw, { seg: 12 });
      for (let f = 0; f < 4; f++) { const L = [0.05, 0.057, 0.053, 0.042][f] * k, z = (0.0235 - f * 0.0155) * k; main.loft("x", [0, 0.5, 0.92, 1].map((t, i) => ({ p: [hx + sd * (0.064 * k + L * t), y.arm - t * t * 0.012 * k, z * (1 + t * 0.1)], a: [0.0082, 0.0078, 0.006, 0.002][i] * k, b: [0.0082, 0.0078, 0.006, 0.002][i] * k })), handC, hw, { seg: 7 }); }
      main.loft("x", [0, 0.5, 0.9, 1].map((t, i) => ({ p: [hx + sd * (0.018 + 0.042 * t) * k, y.arm - 0.006 * k * t, (0.024 + 0.028 * t) * k], a: [0.0105, 0.0095, 0.007, 0.002][i] * k, b: [0.0105, 0.0095, 0.007, 0.002][i] * k })), handC, hw, { seg: 7 });
    }
    const sock = col(s.style === "manga" ? "#ffffff" : s.bottom.id === "pleated" ? "#23242e" : "#f1eee8");
    const shoe = find(SHOES, s.shoes.id), bare = shoe.id === "sandals" || shoe.id === "geta";
    for (const sd of [1, -1] as const) {
      const lx = sd * J.lLeg[0], w = legsW, k = bs * mix(0.92, 1.1, s.body.build) * (chibi ? 1.4 : 1);
      main.loft("y", [[0.86, 0.066], [0.7, 0.064], [0.55, 0.05], [0.47, 0.044], [0.4, 0.043], [0.33, 0.045], [0.2, 0.034], [0.08, 0.025], [0.05, 0.026]].map(([a, r]) => ({ p: [lx, P(a), a < 0.45 && a > 0.1 ? -0.006 : -0.002], a: r * k, b: r * k })), skin, w, { seg: 14, colorAt: (t) => (t > (s.bottom.id === "pleated" ? 0.42 : 0.72) && !bare ? sock : skin) });
      const fw = only(sd === 1 ? "lFoot" : "rFoot"), sc = col(s.shoes.color), fk = bs * (chibi ? 1.25 : 1), F: WFn = () => fw;
      if (bare) { main.ball([lx, 0.034 * bs, 0.035 * bs], [0.034 * fk, 0.026 * fk, 0.082 * fk], skin, fw); main.ball([lx, 0.012 * bs, 0.035 * bs], [0.042 * fk, 0.014 * bs, 0.096 * fk], sc, fw); for (const z of [0.0, 0.075]) main.loft("z", [{ p: [lx, 0.033 * bs, z * bs - 0.008], a: 0.037 * fk, b: 0.031 * fk }, { p: [lx, 0.033 * bs, z * bs + 0.008], a: 0.037 * fk, b: 0.031 * fk }], sc, F); if (shoe.id === "geta") for (const z of [0, 0.07]) main.ball([lx, 0.002, z * bs], [0.036 * fk, 0.02, 0.012], sc, fw); }
      else { main.ball([lx, 0.044 * bs, 0.03 * bs], [0.04 * fk, 0.046 * fk, 0.096 * fk], sc, fw, { deform: (v) => { if (v.y < -0.55) v.y = -0.55; if (v.z > 0.1) v.y *= 1 - v.z * 0.35; } }); main.ball([lx, 0.014 * bs, 0.03 * bs], [0.043 * fk, 0.014 * bs, 0.1 * fk], shoe.id === "sneakers" ? col("#ffffff") : col("#2a211f"), fw); }
      if (shoe.s.tall) main.loft("y", [0, 0.5, 1].map((t) => ({ p: [lx, P(mix(0.05, 0.05 + 0.42 * shoe.s.tall!, t)), -0.006], a: mix(0.036, 0.055, t) * k, b: mix(0.038, 0.056, t) * k })), sc, w, { seg: 14, cap: false });
    }

    // ——— الملابس ———
    const T = find(TOPS, s.top.id), Bt = find(BOTTOMS, s.bottom.id), O = find(OUTERS, s.outer.id), H = find(HEADS, s.head.id);
    const garment = (g: Garment, sh: Shape, layer: number) => {
      const b = cloth(g), c = cc(g), off = (0.006 + layer * 0.011 + (sh.loose ?? 0) * 0.016) * bs, hemY = P(1.0 - (sh.hem ?? 0.1) * 0.96), gap = (sh.open ?? 0) * 0.9;
      const ys: number[] = [];
      const top = sh.neck === "high" ? 1.325 : 1.292;
      for (let k = 0; k <= 16; k++) ys.push(mix(hemY, P(top), k / 16));
      const rings: Ring[] = ys.map((py) => {
        const base = torso(Math.max(py, P(0.8))), below = Math.max(0, P(0.88) - py) / bs, inX = P(0.88) - py > 0 ? 0 : 0;
        const waist = sh.belt && !sh.open ? -0.004 * bs : 0, fl = below * (sh.flare ?? 0.1) * 0.36 * bs + below * 0.012;
        const o2 = off + (sh.loose ?? 0) * 0.012 * bs * smooth(1.2, 0.95, py / bs) + waist + inX;
        return { p: [0, py, 0], a: base.a + o2 + fl, b: base.b + o2 + fl * 0.9 };
      });
      b.loft("y", rings, c, bodyW, { gap, cap: false, seg: this.q === "high" ? 30 : 20, pleats: (sh.flare ?? 0) > 0.3 ? 9 : 0, amp: (t) => 0.035 * (1 - smooth(0, 0.55, t)) });
      const trim = col(g.color2);
      if (sh.trim) {
        const r0 = rings[0]; main.loft("y", [{ ...r0, a: r0.a + 0.002, b: r0.b + 0.002 }, { ...rings[1], p: [0, r0.p[1] + 0.028 * bs, 0], a: mix(r0.a, rings[1].a, 0.5) + 0.004, b: mix(r0.b, rings[1].b, 0.5) + 0.004 }], trim, bodyW, { gap, cap: false, seg: 30, pleats: (sh.flare ?? 0) > 0.3 ? 9 : 0, amp: () => 0.035 });
        if (gap > 0.04) for (const sd of [1, -1]) main.ribbon(rings.slice(0, 16).map((r) => new V(Math.sin(gap) * r.a * sd, r.p[1], Math.cos(gap) * r.b + 0.003)), () => new V(0, 0, 1), () => 0.012 * bs, 0.003, () => trim, bodyW);
      }
      if (sh.belt) { const by = P(0.985), r = torso(by), k = sh.neck === "kimono" ? 0.052 : 0.02; main.loft("y", [-1, 1].map((d) => ({ p: [0, by + d * k * bs, 0], a: r.a + off + 0.012 * bs, b: r.b + off + 0.012 * bs })), trim, torsoW, { seg: 24, cap: false }); if (k > 0.03) main.ball([0, by, -(r.b + off + 0.03 * bs)], [0.07 * bs, 0.055 * bs, 0.03 * bs], trim, torsoW(0, by, 0)); }
      const sl = sh.sleeve ?? 0;
      if (sl > 0) for (const sd of [1, -1] as const) {
        const wide = (sh.sleeveWide ?? 0) * 0.055 * bs, n = 10, rs: Ring[] = [];
        for (let i = 0; i <= n; i++) {
          const t = mix(-0.14, sl * 1.0, i / n), k = i / n, ex = armR(clamp(t)) + off * 0.55 + 0.002 * bs + (t < 0.1 ? 0.006 * bs * smooth(0.12, -0.12, t) : 0), w2 = wide * k ** 1.5;
          rs.push({ p: [sd * armX(t), y.arm - w2 * 0.85, -0.005], a: ex + w2, b: ex + w2 * 0.22 });
        }
        b.loft("x", rs, c, armW(sd), { seg: 14, cap: false });
        if (sh.trim || (sh.neck === "collar" && sl > 0.8)) { const r = rs[n]; main.loft("x", [{ ...r, p: [r.p[0] - sd * 0.02 * bs, r.p[1], r.p[2]], a: r.a + 0.003, b: r.b + 0.003 }, { ...r, p: [r.p[0] + sd * 0.003, r.p[1], r.p[2]], a: r.a + 0.003, b: r.b + 0.003 }], sh.trim ? trim : col("#ffffff").lerp(col(g.color), 0.7), armW(sd), { seg: 14, cap: false }); }
      }
      const NR = (py: number) => { const r = torso(P(py)); return { a: r.a + off, b: r.b + off }; };
      const chestW: WFn = () => only("chest");
      if (sh.neck === "high") main.loft("y", [[1.27, 0.052], [1.315, 0.043], [1.35, 0.042]].map(([a, r]) => ({ p: [0, P(a), -0.006], a: r * bs * (male ? 1.18 : 1), b: r * bs * (male ? 1.18 : 1) })), col(g.color), (_x, py) => [[BI.chest, 1 - smooth(P(1.27), P(1.34), py)], [BI.neck, smooth(P(1.27), P(1.34), py)]], { cap: false });
      if (sh.neck === "collar") { const w = col(g.color).lerp(col("#ffffff"), 0.35); main.loft("y", [[1.335, 0.041], [1.33, 0.05], [1.285, 0.068]].map(([a, r]) => ({ p: [0, P(a), -0.003], a: r * bs * (male ? 1.2 : 1.02), b: r * bs * (male ? 1.15 : 1) })), w, chestW, { gap: 0.16, cap: false, seg: 22 }); }
      if (sh.neck === "crew" || sh.neck === "v" || sh.neck === "hood") main.loft("y", [[1.288, 0.06], [1.302, 0.05]].map(([a, r]) => ({ p: [0, P(a), -0.002], a: r * bs * (male ? 1.18 : 1) + off * 0.5, b: r * bs * (male ? 1.12 : 1) + off * 0.5 })), sh.trim ? trim : col(g.color).multiplyScalar(0.86), chestW, { cap: false });
      if (sh.neck === "hood") { main.ball([0, P(1.27), -0.085 * bs], [0.1 * bs, 0.05 * bs, 0.055 * bs], col(g.color).multiplyScalar(0.94), only("chest")); for (const sd of [1, -1]) main.ribbon([0, 1, 2, 3].map((i) => new V(sd * 0.028 * bs, P(1.27 - i * 0.035), NR(1.27 - i * 0.035).b + 0.006)), () => new V(0, 0, 1), () => 0.0035 * bs, 0.004, () => trim, chestW); }
      if (sh.neck === "sailor") { const t2 = trim; main.loft("y", [[1.31, 0.05], [1.285, 0.075], [1.2, 0.125], [1.15, 0.13]].map(([a, r], i) => ({ p: [0, P(a), i > 1 ? -0.004 : 0], a: r * bs + off, b: (i > 1 ? 0.092 : r * 0.9) * bs + off + 0.003 })), t2, chestW, { from: 1.5, to: 4.78, cap: false }); for (const sd of [1, -1]) main.ribbon([0, 1, 2, 3, 4].map((i) => new V(sd * mix(0.052, 0.004, i / 4) * bs, P(1.295 - i * 0.032), NR(1.295 - i * 0.032).b + 0.004)), () => new V(0, 0, 1), () => 0.017 * bs, 0.004, () => t2, chestW); }
      if (sh.neck === "kimono" || sh.neck === "v") for (const sd of [1, -1]) { const d = sh.neck === "v" ? 0.13 : 0.3; main.ribbon([0, 1, 2, 3, 4, 5, 6].map((i) => { const k = i / 6, yy = 1.3 - k * d, r = NR(yy); return new V(sd * mix(0.05, sh.neck === "v" ? 0 : -0.045, k) * bs, P(yy), r.b * Math.sqrt(Math.max(0.3, 1 - (0.05 / 0.13) ** 2 * (1 - k))) + 0.004 + (sd > 0 ? 0.002 : 0)); }), () => new V(0, 0, 1), () => (sh.neck === "v" ? 0.009 : 0.015) * bs, 0.004, () => trim, torsoW); }
      if (sh.open === undefined && sh.neck === "collar" && layer === 0) for (let i = 0; i < 5; i++) { const yy = 1.26 - i * 0.05; main.ball([0, P(yy), NR(yy).b + 0.002], [0.0045 * bs, 0.0045 * bs, 0.003 * bs], trim, torsoW(0, P(yy), 0), { seg: 6 }); }
    };
    garment(s.top, T.s, 0);
    const longTop = (T.s.hem ?? 0) > 0.55;
    if (!longTop || !Bt.s.skirt) {
      const g = s.bottom, b = cloth(g), c = cc(g), sh = Bt.s, k = bs * fat;
      if (sh.skirt) {
        const hem = P(0.99 - 0.94 * (sh.len ?? 0.5));
        const rs = Array.from({ length: 13 }, (_, i) => { const py = mix(P(0.995), hem, i / 12), r = torso(Math.max(py, P(0.82))), d = Math.max(0, P(0.93) - py) / bs, f = d * (sh.flare ?? 0.2) * 0.42 * bs + d * 0.02; return { p: [0, py, 0] as [number, number, number], a: r.a + 0.007 * bs + f, b: r.b + 0.007 * bs + f * 0.92 }; });
        b.loft("y", rs, c, bodyW, { seg: sh.pleats ? Math.min(72, sh.pleats * 4) : 30, pleats: sh.pleats, amp: (t) => 0.055 * smooth(0.12, 0.7, t), cap: false });
        main.loft("y", [0.975, 1.005].map((a) => ({ p: [0, P(a), 0], a: torso(P(a)).a + 0.009 * bs, b: torso(P(a)).b + 0.009 * bs })), col(g.color).multiplyScalar(0.75), torsoW, { cap: false });
      } else {
        b.loft("y", [0.99, 0.93, 0.87, 0.8, 0.765].map((a, i) => { const r = torso(P(a)); return { p: [0, P(a), 0], a: (r.a + 0.005 * bs) * (i === 4 ? 0.8 : i === 3 ? 0.95 : 1), b: r.b + 0.005 * bs }; }), c, bodyW, { seg: 24, cap: true });
        const end = mix(0.86, 0.055, sh.len ?? 1), wd = sh.wide ?? 0.3;
        for (const sd of [1, -1]) b.loft("y", Array.from({ length: 11 }, (_, i) => { const t = i / 10, a = mix(0.86, end, t), base = mix(0.069, 0.04, smooth(0, 0.95, (0.86 - a) / 0.8)); const gather = wd > 1.2 ? Math.sin(Math.min(1, t * 1.02) * Math.PI) * 0.045 : wd * 0.026 * smooth(0.15, 1, t); return { p: [sd * (J.lLeg[0] + (wd > 0.8 ? 0.004 * bs : 0)), P(a), -0.003], a: (base + 0.006 + gather) * k * (chibi ? 1.1 : 1), b: (base + 0.008 + gather) * k * (chibi ? 1.1 : 1) }; }), c, legsW, { seg: 16, cap: false });
        main.loft("y", [0.965, 0.99].map((a) => ({ p: [0, P(a), 0], a: torso(P(a)).a + 0.008 * bs, b: torso(P(a)).b + 0.008 * bs })), col("#2c2220"), torsoW, { cap: false });
      }
    }
    if (O.id !== "none") garment(s.outer, O.s, 1.25);

    // ——— الرأس ———
    const HC = new V(0, y.head + 0.108 * hs, 0.006), hw = (chibi ? 0.108 : 0.096) * hs, hh = (chibi ? 0.112 : 0.127) * hs * mix(0.97, 1.03, s.face.forehead), hd = 0.108 * hs;
    this.headTop = HC.y + hh * 1.2;
    const headG = new Builder();
    const jaw = mix(2.1, 3.1, s.face.jaw), chinLen = mix(0.94, 1.06, s.face.chin) * (male ? 1.03 : 1);
    headG.ball([HC.x, HC.y, HC.z], [hw, hh, hd], col("#ffffff"), only("head"), {
      seg: this.q === "high" ? 48 : 30, deform: (v) => {
        const yy = v.y, r0 = Math.hypot(v.x, v.z) || 1e-6;
        let r = yy >= 0 ? Math.sqrt(1 - yy * yy) ** 0.92 : 1 - (-yy) ** jaw;
        if (yy < 0) r *= 1 + s.face.cheeks * 0.07 * Math.exp(-((yy + 0.38) ** 2) / 0.03) - 0.02;
        const dx = v.x / r0, dz = v.z / r0;
        v.x = dx * r; v.z = dz * r * (dz > 0 ? 0.93 : 1);
        const low = smooth(0, -1, yy);
        v.z = v.z * (1 - low * 0.12) + low * 0.42; if (yy < 0) v.y = yy * chinLen;
        if (dz > 0.8) { const ny = (yy + 0.4) / 0.13, nx = v.x / 0.075; v.z += 0.075 * (0.6 + s.nose.size * 0.7) * Math.exp(-ny * ny - nx * nx); v.z -= 0.035 * Math.exp(-(((yy - 0.02) / 0.2) ** 2) - ((Math.abs(v.x) - 0.42) / 0.22) ** 2); }
      },
    });
    const hg = headG.build(), hp = hg.attributes.position, hu = hg.attributes.uv, hn = hg.attributes.normal, nv = new V(), sv = new V();
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i) - HC.x, yy = hp.getY(i) - HC.y, z = hp.getZ(i) - HC.z, F = FACE_M * hs;
      const front = z > -0.01 * hs; hu.setXY(i, front ? 0.5 + x / F : 0.02, front ? 0.5 + yy / F : 0.9);
      nv.set(hn.getX(i), hn.getY(i), hn.getZ(i)); sv.set(x / hw, (yy + hh * 0.2) / hh * 0.65, z / hd + 0.15).normalize(); nv.lerp(sv, 0.8).normalize(); hn.setXYZ(i, nv.x, nv.y, nv.z);
    }
    const earC = skin.clone().multiplyScalar(0.97), covered = ["hijab", "hijab-long", "niqab", "shayla"].includes(H.id);
    if (!covered) for (const sd of [1, -1]) { const elf = s.top.id === "elf"; main.ball([sd * hw * 0.985, HC.y - hh * 0.14, HC.z - 0.006 * hs], [0.011 * hs, 0.026 * hs, 0.018 * hs], earC, only("head"), { rot: new THREE.Euler(0, sd * 0.35, sd * -0.12) }); if (elf) main.ribbon([0, 1, 2, 3].map((i) => new V(sd * (hw + i * 0.017 * hs), HC.y - hh * 0.1 + i * 0.013 * hs, HC.z - 0.01 - i * 0.011 * hs)), () => new V(0, 0, 1), (t) => 0.018 * hs * (1 - t * 0.95), 0.006, () => earC, headW); }

    this.hair(main, s, { HC, hw, hh, hd, hs, bs, y }, headW, covered, H.id);
    this.headwear(main, s, H.id, H.s, { HC, hw, hh, hd, hs, bs, P, torso, y }, headW, torsoW);
    if (s.beard.shape >= 3) { const bc = col(s.hair.color), full = s.beard.shape >= 4, long = s.beard.shape === 5 ? 0.09 : full ? 0.018 : 0.008; const n = full ? 15 : 5, span = full ? 1.35 : 0.3; for (let i = 0; i < n; i++) { const a = mix(-span, span, i / (n - 1)), ca = Math.cos(a), sa = Math.sin(a), up = Math.abs(a) / 1.35; const p0 = new V(HC.x + sa * hw * mix(0.5, 1.0, up), HC.y - hh * mix(0.8, 0.28, up), HC.z + hd * (0.24 + 0.62 * ca)); main.ribbon([0, 1, 2, 3].map((k) => new V(p0.x * (1 - k * 0.12), p0.y - (k / 3) * (0.028 + long * ca) * hs, p0.z + 0.004 - k * 0.006 * hs)), () => new V(sa, 0, ca), (t) => 0.013 * hs * (1 - t * 0.8), 0.007 * hs, () => bc, headW); } }
    this.accessories(main, s, { HC, hw, hh, hd, hs, bs, P, torso, J, armX, armR, y }, headW, torsoW, armW);

    // ——— المواد والمجسمات ———
    const soft = s.style === "3d", grad = ramp(soft ? "soft" : s.style === "retro" || s.style === "manga" ? "hard" : "cel");
    this.trash.push(grad);
    const cv = document.createElement("canvas"); cv.width = cv.height = FACE_PX;
    this.faceCtx = cv.getContext("2d")!; this.faceTex = new THREE.CanvasTexture(cv); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 4;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.receiveShadow = false; this.group.add(mesh); mesh.bind(this.skeleton, new THREE.Matrix4()); this.meshes.push(mesh); this.trash.push(g, m); return mesh; };
    const mg = main.build(), all = [mg, hg];
    add(mg, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide })).name = "body";
    add(hg, new THREE.MeshToonMaterial({ map: this.faceTex, gradientMap: grad, emissive: "#ffffff", emissiveMap: this.faceTex, emissiveIntensity: 0.05 })).name = "face";
    groups.forEach((b, k) => {
      const [id, a, c2] = k.split("|"), cn = document.createElement("canvas"); cn.width = cn.height = 128; drawPattern(cn.getContext("2d")!, id, a, c2);
      const t = new THREE.CanvasTexture(cn); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, 1.6); this.trash.push(t);
      const g = b.build(); all.push(g); add(g, new THREE.MeshToonMaterial({ map: t, gradientMap: grad, side: THREE.DoubleSide })).name = `cloth-${id}`;
    });
    if (!soft && this.q === "high") {
      const th = (s.style === "manga" || s.style === "retro" ? 0.0026 : 0.0018) * (chibi ? 1.25 : 1);
      const om = new THREE.MeshBasicMaterial({ color: s.style === "manga" ? "#0c0b10" : "#2a1c2c", side: THREE.BackSide });
      om.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `transformed += normalize(objectNormal) * ${th.toFixed(5)};\n#include <project_vertex>`); };
      om.customProgramCacheKey = () => `outline${th}`;
      const o = add(merge(all.map((g) => { const c = g.clone(); c.deleteAttribute("color"); return c; })), om, false); o.name = "outline";
    }
    this.redraw(0);
    this.applyPose(0, 1);
  }

  private hair(m: Builder, s: CharacterSpec, k: Dim, headW: WFn, covered: boolean, head: string) {
    const h = s.hair, { HC, hw, hh, hd, hs, bs, y } = k;
    if (covered && head !== "shayla") return;
    const root = col(h.color), tip = col(h.tip), hi = root.clone().lerp(col("#ffffff"), 0.34);
    const hatted = head !== "none" && head !== "crown" && head !== "shayla";
    const W: WFn = (_x, py) => { const c = smooth(y.head, y.neck - 0.1 * bs, py); return [[BI.head, 1 - c], [BI.chest, c]]; };
    const surf = (th: number, ph: number, off: number) => new V(HC.x + Math.sin(ph) * Math.sin(th) * hw * off, HC.y + Math.cos(ph) * hh * off, HC.z + Math.sin(ph) * Math.cos(th) * hd * off - 0.004 * hs);
    const out = (p: THREE.Vector3) => new V((p.x - HC.x) / hw, Math.max(-0.15, (p.y - HC.y) / hh), (p.z - HC.z) / hd).normalize();
    const D = Math.PI / 180, dens = mix(0.75, 1.4, h.density), N = (n: number) => Math.max(3, Math.round(n * dens * (this.q === "high" ? 1 : 0.7)));
    let seed = 3; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const clump = (a0: number, a1: number, f0: number, f1: number, o: { w?: number; off?: number; drop?: number; flare?: number; curl?: number; freq?: number; lift?: number; th?: number; color?: THREE.Color; inn?: number; ring?: boolean } = {}) => {
      const pts: THREE.Vector3[] = [], n = o.drop && o.drop > 0.12 ? 16 : 10, onHead = o.drop ? 0.5 : 1, ph = r() * 6;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), u = Math.min(1, t / onHead), a = mix(a0, a1, u * u) * D, f = mix(f0, f1, u) * D;
        const p = surf(a, f, (o.off ?? 1.09) + (o.lift ?? 0) * u ** 3 * (o.drop ? 0 : 1));
        if (t > onHead) { const d = (t - onHead) / (1 - onHead); p.y -= d * o.drop!; const rad = (o.flare ?? 0) * d * d - (o.inn ?? 0) * d ** 3; p.x += Math.sin(a) * rad; p.z += Math.cos(a) * rad - d * 0.012 * hs; if (o.curl) { p.x += Math.sin(d * (o.freq ?? 9) + ph) * o.curl * d; p.z += Math.cos(d * (o.freq ?? 9) + ph) * o.curl * 0.6 * d; } }
        pts.push(p);
      }
      const w = (o.w ?? 0.022) * hs;
      m.ribbon(pts, out, (t) => w * Math.min(1, 0.55 + t * 2) * (1 - t ** 2.6) ** 0.75 + 0.0004, (o.th ?? 0.009) * hs, (t) => {
        const f = mix(f0, f1, Math.min(1, t / onHead)), base = (o.color ?? root).clone().lerp(o.color ?? tip, smooth(0.45, 1, t));
        return o.ring === false || s.style === "manga" ? base : base.lerp(hi, 0.75 * Math.exp(-(((f - 38) / 7) ** 2)) * (t < onHead ? 1 : 0));
      }, W);
    };
    // فروة الرأس
    const line = (a: number) => { const q = Math.abs(((a + 180) % 360) - 180); return q < 55 ? mix(34, 40, q / 55) : q < 95 ? mix(40, 96, (q - 55) / 40) : mix(96, 122, Math.min(1, (q - 95) / 50)); };
    const seg = 36, rows = 9, st = m.n;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const a = (j / seg) * 360, p = surf(a * D, (i / rows) * line(a) * D, 1.055), o = out(p); m.vert(p.x, p.y, p.z, 0, 0, root, headW(0, 0, 0)); m.nrm[(m.n - 1) * 3] = o.x; m.nrm[(m.n - 1) * 3 + 1] = o.y; m.nrm[(m.n - 1) * 3 + 2] = o.z; }
    for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = st + i * (seg + 1) + j; m.idx.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); }

    const len = mix(0.05, 0.62, h.length) * bs, pulled = [7, 8, 9, 10, 11, 12, 13, 14].includes(h.back);
    // الغرة
    const fr = (list: [number, number, number, number?][], o = {}) => list.forEach(([a0, a1, f1, w], i) => clump(a0, a1, 4, f1 + 6 + (i % 2) * 5, { w: w ?? 0.021, off: 1.1 + r() * 0.015, ...o }));
    const spread = (n: number, a: number) => Array.from({ length: n }, (_, i) => mix(-a, a, i / (n - 1)));
    if (!hatted || h.fringe !== 8) switch (h.fringe) {
      case 1: fr(spread(N(9), 50).map((a) => [a * 0.55, a, 79 + r() * 5, 0.02])); break;
      case 2: fr(spread(N(8), 50).map((a, i) => [-30 + i * 4, a + 9, 72 + r() * 13 + Math.abs(a) * 0.12, 0.022])); break;
      case 3: for (const sd of [1, -1]) fr(spread(4, 1).map((_, i) => [sd * 3, sd * (18 + i * 14), 70 + i * 9, 0.021])); break;
      case 4: fr(spread(N(9), 54).map((a, i) => [a * 0.4, a + (i % 2 ? 6 : -5), i % 2 ? 84 : 70, 0.02]), { lift: 0.06 }); break;
      case 5: fr(spread(N(6), 46).map((a) => [a * 0.5, a, 74 + r() * 12, 0.011])); fr(spread(5, 50).map((a) => [a * 0.6, a, 58, 0.02])); break;
      case 6: fr([[0, 2, 101, 0.017], [-8, -24, 80], [8, 26, 80], [-20, -44, 86], [20, 44, 86], [-5, -10, 88, 0.013]]); break;
      case 7: fr(spread(N(9), 54).map((a, i) => [a * 0.5, a + (i % 2 ? 3 : -3), 86 + (i % 3) * 5, 0.022])); break;
      case 8: for (const a of spread(N(9), 62)) clump(a, a * 0.6, 42, -30, { w: 0.022, off: 1.1, lift: 0.05 }); break;
      case 9: fr([[-20, 12, 88], [-20, 26, 104, 0.025], [-20, 38, 108, 0.026], [-20, 50, 106], [-20, 2, 80], [-20, -26, 76], [-20, -44, 82]]); break;
      default: for (const a of spread(N(8), 60)) clump(a, a * 1.1, 38, 8, { w: 0.022, off: 1.09 });
    }
    if (head === "shayla") return;
    // الجوانب
    const side = (sd: number, drop: number, o = {}) => { for (const [a, w] of [[62, 0.018], [74, 0.02], [86, 0.02]] as const) clump(sd * a * 0.5, sd * a, 12, 88, { w, drop: drop * (0.85 + r() * 0.3), off: 1.1, ...o }); };
    const sideLen = [0, 0.055, 0.2, 0.14, 0.18, 0.2][h.side] * hs;
    if (h.back !== 0) { if (h.side === 0) { if (!pulled) for (const sd of [1, -1]) side(sd, 0.02 * hs); } else for (const sd of [1, -1]) side(sd, h.side === 5 && sd < 0 ? 0.05 * hs : sideLen, h.side === 4 ? { curl: 0.014 * hs, freq: 10 } : h.side === 3 ? { th: 0.012 } : {}); }
    // الخلف
    const back = (n: number, drop: (i: number) => number, o: Parameters<typeof clump>[4] = {}, f1 = 108) => { for (let i = 0; i < n; i++) { const a = mix(88, 272, i / (n - 1)); clump(a * 0.98 + 2, a, 8 + r() * 8, f1, { w: 0.027, off: 1.1 + (i % 2) * 0.022, drop: drop(i), ...o }); } };
    const tail = (p: THREE.Vector3, dir: THREE.Vector3, L: number, o: { n?: number; w?: number; curl?: number } = {}) => {
      const n = o.n ?? 8; m.ball([p.x, p.y, p.z], [0.02 * hs, 0.02 * hs, 0.02 * hs], col(s.accent), headW(0, 0, 0), { seg: 10 });
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, px = Math.cos(a), pz = Math.sin(a); const pts = Array.from({ length: 14 }, (_, j) => { const t = j / 13, sp = 0.03 * hs * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (o.w ?? 1); return new V(p.x + dir.x * 0.07 * hs * Math.min(1, t * 3) + px * sp + (o.curl ?? 0) * Math.sin(t * 10 + i) * t, p.y + dir.y * 0.05 * hs * Math.sin(Math.min(1, t * 3) * 1.57) - L * t * t * 0.4 - L * t * 0.6, p.z + dir.z * 0.07 * hs * Math.min(1, t * 3) + pz * sp); }); m.ribbon(pts, () => new V(px, 0, pz), (t) => 0.021 * hs * (1 - t ** 2.4) ** 0.8 + 0.0005, 0.009 * hs, (t) => root.clone().lerp(tip, smooth(0.4, 1, t)), W); }
    };
    const braid = (p: THREE.Vector3, L: number, dz: number) => { const n = Math.max(5, Math.round(L / (0.03 * hs))); for (let i = 0; i < n; i++) { const t = i / n, z = 0.021 * hs * (1 - t * 0.4), py = p.y - t * L; m.ball([p.x + (i % 2 ? 1 : -1) * 0.005 * hs, py, p.z + dz * Math.sin(t * 2)], [z, z * 1.05, z * 0.85], root.clone().lerp(tip, t), W(0, py, 0), { seg: 9, rot: new THREE.Euler(0, 0, i % 2 ? 0.5 : -0.5) }); } m.ball([p.x, p.y - L, p.z + dz * 0.9], [0.013 * hs, 0.009 * hs, 0.013 * hs], col(s.accent), W(0, p.y - L, 0), { seg: 8 }); };
    const bun = (p: THREE.Vector3, z: number) => { m.ball([p.x, p.y, p.z], [z, z * 0.95, z], root, headW(0, 0, 0)); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; m.ribbon(Array.from({ length: 7 }, (_, j) => { const f = (j / 6) * 2.6 + 0.2, q = new V(Math.sin(f) * Math.sin(a + f * 0.7), Math.cos(f), Math.sin(f) * Math.cos(a + f * 0.7)); return q.multiplyScalar(z * 1.07).add(p); }), (q) => q.clone().sub(p).normalize(), (t) => z * 0.33 * Math.sin(t * 3.1) + 0.001, 0.005 * hs, () => root.clone().lerp(hi, 0.15), headW); } };
    const pull = (to: number) => { for (let i = 0; i < N(15); i++) { const a = mix(58, 302, i / (N(15) - 1)); clump(a, mix(a, 180, 0.45), 14, to, { w: 0.027, off: 1.09 }); } };
    const flick = h.extra === 4 ? 0.07 * hs : 0;
    switch (hatted && h.back === 9 ? 13 : h.back) {
      case 0: break;
      case 1: back(N(12), () => 0.022 * hs, { flare: 0.012 + flick, inn: flick ? 0 : 0.012 }); break;
      case 2: for (let q = 0; q < 3; q++) for (let i = 0; i < N(8); i++) { const a = mix(75, 285, (i + (q % 2) * 0.5) / 8); clump(a, a + (r() - 0.5) * 22, 10 + q * 22, 62 + q * 27, { w: 0.026, off: 1.09, lift: 0.26 }); } break;
      case 3: back(N(15), (i) => len * (0.93 + (i % 3) * 0.05), { flare: 0.012 + flick }); break;
      case 4: back(N(15), (i) => len * (0.9 + (i % 3) * 0.07), { flare: 0.04, curl: 0.02 * hs, freq: 11, w: 0.026 }); break;
      case 5: back(N(17), (i) => (0.05 + len * 0.6) * (0.85 + (i % 3) * 0.12), { flare: 0.06, curl: 0.034 * hs, freq: 22, w: 0.022, th: 0.014 }); break;
      case 6: back(N(15), () => 0.085 * hs, { flare: 0.03, inn: 0.03 * hs, th: 0.013 }); break;
      case 7: pull(48); tail(surf(Math.PI, 52 * D, 1.17), new V(0, 0.8, -1), 0.2 * hs + len * 0.8, { n: 9, w: 1.2 }); break;
      case 8: back(N(11), () => 0, {}, 112); for (const sd of [1, -1]) tail(surf(sd * 112 * D, 62 * D, 1.13), new V(sd, 0.5, -0.25), 0.18 * hs + len * 0.8, { n: 7 }); break;
      case 9: pull(38); bun(surf(Math.PI, 36 * D, 1.33), 0.046 * hs); break;
      case 10: pull(52); for (const sd of [1, -1]) bun(surf(sd * 125 * D, 42 * D, 1.27), 0.036 * hs); break;
      case 11: pull(100); braid(surf(Math.PI, 112 * D, 1.1), 0.12 * hs + len * 0.75, -0.02); break;
      case 12: back(N(11), () => 0, {}, 112); for (const sd of [1, -1]) braid(surf(sd * 78 * D, 112 * D, 1.05), 0.1 * hs + len * 0.6, 0.03); break;
      case 13: pull(108); tail(surf(Math.PI, 112 * D, 1.08), new V(0, -0.2, -0.6), 0.1 * hs + len * 0.8, { n: 6, w: 0.8 }); break;
      case 14: pull(80); tail(surf(108 * D, 92 * D, 1.12), new V(1, 0, 0.1), 0.12 * hs + len * 0.7, { n: 7, w: 0.95 }); break;
      case 15: { const z = mix(0.02, 0.045, h.length) * hs; for (let i = 0; i < 120; i++) { const f = Math.acos(1 - (i / 120) * 1.55), a = i * 2.39996, q = Math.abs((((a / D) % 360) + 540) % 360 - 180); if (q < 58 && f > 46 * D) continue; const p = surf(a, f, 1.12 + z * 4); m.ball([p.x, p.y, p.z], [z, z, z], root.clone().lerp(hi, r() * 0.18), headW(0, 0, 0), { seg: 7 }); } break; }
    }
    if (h.extra === 1 || h.extra === 2) for (const sd of h.extra === 1 ? [0.6] : [1, -1]) m.ribbon(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new V(HC.x + sd * Math.sin(t * 2.6) * 0.045 * hs, HC.y + hh * 1.06 + Math.sin(t * 2.1) * 0.055 * hs, HC.z + (0.02 + t * 0.035) * hs); }), () => new V(0, 0, 1), (t) => 0.009 * hs * (1 - t ** 2) + 0.0005, 0.005 * hs, () => root, headW);
    if (h.extra === 3) for (const a of [34, 42]) clump(a * 0.3, a, 4, 96, { w: 0.013, off: 1.135, drop: 0.1 * hs, color: col(s.accent), ring: false });
  }

  private headwear(m: Builder, s: CharacterSpec, id: string, sh: Shape, k: Dim & { P: (y: number) => number; torso: (y: number) => { a: number; b: number } }, headW: WFn, torsoW: WFn) {
    if (id === "none") return;
    const { HC, hw, hh, hd, hs, bs, P } = k, c = col(s.head.color), c2 = col(s.head.color2), HWt = headW(0, 0, 0), D = Math.PI / 180;
    const neckW: WFn = (_x, py) => { const h = smooth(P(1.27), P(1.36), py); return [[BI.head, h], [BI.chest, 1 - h]]; };
    const shell = (off: number, open: number, colr = c, low = 1) => { // قوقعة قماش حول الرأس بفتحة بيضاوية للوجه
      const st = m.n, A = 14, Bn = 36, v = new V();
      for (let i = 0; i <= A; i++) for (let j = 0; j <= Bn; j++) {
        const b = (j / Bn) * 6.2832, op = open * (1 - 0.2 * Math.max(0, Math.cos(b))) + (Math.cos(b) < 0 ? 7 * -Math.cos(b) : 0), a = mix(op, 180, i / A) * D;
        v.set(Math.sin(a) * Math.sin(b), Math.sin(a) * Math.cos(b), Math.cos(a)); const dn = v.y < 0 ? 1 + v.y * v.y * 0.1 * low : 1, fold = 1 + 0.012 * Math.cos(b * 7) * (i / A);
        const x = HC.x + v.x * hw * off * fold, y = HC.y + v.y * hh * off * dn, z = HC.z + v.z * hd * off * fold - 0.003;
        m.vert(x, y, z, j / 8, i / 5, i === 0 ? colr.clone().multiplyScalar(0.8) : colr, HWt); const L = Math.hypot(v.x, v.y, v.z); m.nrm[(m.n - 1) * 3] = v.x / L; m.nrm[(m.n - 1) * 3 + 1] = v.y / L; m.nrm[(m.n - 1) * 3 + 2] = v.z / L;
      }
      for (let i = 0; i < A; i++) for (let j = 0; j < Bn; j++) { const a = st + i * (Bn + 1) + j; m.idx.push(a, a + 1, a + Bn + 1, a + 1, a + Bn + 2, a + Bn + 1); }
    };
    const drape = (end: number, colr = c, gap = 0) => m.loft("y", [[1.415, 0.07, 0.076], [1.365, 0.062, 0.07], [1.325, 0.066, 0.068], [1.28, 0.098, 0.082], [1.23, 0.145, 0.103], [Math.min(1.2, end + 0.02), 0.16, 0.118], [Math.min(1.19, end), 0.165 + (1.2 - end) * 0.12, 0.125 + (1.2 - end) * 0.12]].map(([a, x, z]) => ({ p: [0, P(a), 0.003], a: x * bs * (a > 1.3 ? hs : 1.04), b: z * bs * (a > 1.3 ? hs : 1.06) })), colr, (x, py, z) => (py < P(1.22) ? torsoW(x, Math.max(py, P(1.05)), z) : neckW(x, py, z)), { cap: false, seg: 30, gap, pleats: 7, amp: (t) => 0.02 * t });
    switch (id) {
      case "hijab": shell(1.13, 47); drape(1.17); break;
      case "hijab-long": shell(1.13, 47); drape(0.9); break;
      case "shayla": shell(1.13, 58); drape(1.15); m.ribbon(Array.from({ length: 12 }, (_, i) => { const a = mix(-1.5, 1.5, i / 11), r = k.torso(P(1.2)); return new V(Math.sin(a) * r.a * 1.3, P(1.235 - Math.cos(a) * 0.05), Math.cos(a) * r.b * 1.5); }), (p) => new V(p.x, 0, p.z).normalize(), () => 0.03 * bs, 0.006, () => c.clone().multiplyScalar(0.93), torsoW); break;
      case "niqab": {
        shell(1.13, 47); drape(1.0); m.loft("y", [[-0.27, 1.0, 1.05], [-0.6, 0.98, 1.1], [-1, 0.85, 1.14], [-1.7, 0.9, 1.1]].map(([a, x, z]) => ({ p: [HC.x, HC.y + a * hh, HC.z], a: x * hw * 1.1, b: z * hd * 1.06 })), c, headW, { from: -1.5, to: 1.5, cap: false, seg: 22 });
        break;
      }
      case "ghutra": {
        shell(1.13, 63, c, 0); m.loft("y", [[0.35, 1.13, 1.12], [-0.4, 1.2, 1.2], [-1.2, 1.35, 1.25], [-1.95, 1.62, 1.32], [-2.4, 1.72, 1.36]].map(([a, x, z]) => ({ p: [HC.x, HC.y + a * hh, HC.z - 0.012], a: x * hw, b: z * hd })), c, (x, py, z) => neckW(x, py, z), { from: 1.12, to: 5.16, cap: false, seg: 30, pleats: 11, amp: (t) => 0.03 * t });
        for (const d of [0.5, 0.62]) m.loft("y", [-0.007, 0, 0.007].map((q, i) => { const r = Math.sqrt(1 - d * d) * 1.16 + (i === 1 ? 0.05 : 0); return { p: [HC.x, HC.y + d * hh * 1.1 + q * hs, HC.z - 0.004], a: hw * r, b: hd * r }; }), col("#17161c"), headW, { cap: false, seg: 26 }); break;
      }
      case "fez": m.loft("y", [[0.62, 0.86], [1.42, 0.68], [1.44, 0.6]].map(([a, r]) => ({ p: [HC.x, HC.y + a * hh, HC.z - 0.006], a: hw * r * 1.08, b: hd * r * 1.08 })), c, headW, { seg: 26 }); m.ribbon(Array.from({ length: 7 }, (_, i) => new V(HC.x + hw * (0.1 + i * 0.13), HC.y + hh * (1.47 - (i > 4 ? (i - 4) * 0.22 : 0)), HC.z - 0.01)), () => new V(0, 1, 0.3), () => 0.005 * hs, 0.004, () => c2, headW); m.ball([HC.x + hw * 0.88, HC.y + hh * 0.9, HC.z - 0.01], [0.008 * hs, 0.028 * hs, 0.008 * hs], c2, HWt, { seg: 8 }); break;
      case "turban": m.ball([HC.x, HC.y + hh * 0.92, HC.z - 0.005], [hw * 0.8, hh * 0.45, hd * 0.8], c2, HWt); for (let i = 0; i < 4; i++) for (let j = 0; j < 22; j++) { const a = (j / 22) * 6.283, t = i / 3; m.ball([HC.x + Math.sin(a) * hw * mix(1.1, 0.93, t), HC.y + hh * (0.46 + i * 0.17 + Math.sin(a + i * 1.6) * 0.06), HC.z + Math.cos(a) * hd * mix(1.1, 0.93, t)], [0.024 * hs, 0.016 * hs, 0.024 * hs], c.clone().multiplyScalar(1 - (i % 2) * 0.06), HWt, { seg: 7 }); } break;
      case "taqiyah": case "beanie": { const w = id === "beanie"; m.ball([HC.x, HC.y + hh * 0.2, HC.z - 0.004], [hw * (w ? 1.2 : 1.13), hh * (w ? 1.12 : 0.98), hd * (w ? 1.2 : 1.13)], c, HWt, { top: w ? 1.42 : 1.2, seg: 24 }); if (w) { m.loft("y", [0.22, 0.44].map((a) => ({ p: [HC.x, HC.y + a * hh, HC.z - 0.004], a: hw * 1.23, b: hd * 1.23 })), c2, headW, { cap: false, seg: 28, pleats: 14, amp: () => 0.02 }); m.ball([HC.x, HC.y + hh * 1.42, HC.z], [0.03 * hs, 0.03 * hs, 0.03 * hs], c2, HWt); } break; }
      case "beret": m.ball([HC.x + 0.012, HC.y + hh * 0.82, HC.z - 0.01], [hw * 1.32, hh * 0.4, hd * 1.28], c, HWt, { seg: 22, rot: new THREE.Euler(0, 0, -0.18) }); m.ball([HC.x + 0.03, HC.y + hh * 1.22, HC.z - 0.01], [0.006, 0.013, 0.006], c, HWt, { seg: 6 }); break;
      case "cap": m.ball([HC.x, HC.y + hh * 0.24, HC.z], [hw * 1.17, hh * 1.03, hd * 1.17], c, HWt, { top: 1.4, seg: 24 }); m.ball([HC.x, HC.y + hh * 0.42, HC.z + hd * 1.15], [hw * 0.8, 0.007 * hs, hd * 0.62], c2, HWt, { rot: new THREE.Euler(0.15, 0, 0) }); break;
      case "straw": case "witch": { const wi = id === "witch"; m.loft("y", [{ p: [HC.x, HC.y + hh * 0.52, HC.z], a: hw * 2, b: hd * 2 }, { p: [HC.x, HC.y + hh * 0.6, HC.z], a: hw * 1.12, b: hd * 1.12 }], c, headW, { cap: false, seg: 32, pleats: 3, amp: () => 0.05 }); if (wi) m.loft("y", [[0.58, 1.12, 0], [0.95, 0.9, -0.005], [1.4, 0.58, -0.012], [1.9, 0.28, -0.045], [2.15, 0.03, -0.085]].map(([a, r, z]) => ({ p: [HC.x, HC.y + a * hh, HC.z + z * hs], a: hw * r, b: hd * r })), c, headW, { seg: 24 }); else m.ball([HC.x, HC.y + hh * 0.58, HC.z], [hw * 1.1, hh * 0.66, hd * 1.1], c, HWt, { top: 1.57, seg: 24 }); m.loft("y", [0.6, 0.78].map((a) => ({ p: [HC.x, HC.y + a * hh, HC.z], a: hw * (wi ? 1.09 : 1.12), b: hd * (wi ? 1.09 : 1.12) })), c2, headW, { cap: false, seg: 26 }); break; }
      case "grad": m.ball([HC.x, HC.y + hh * 0.2, HC.z], [hw * 1.14, hh * 1, hd * 1.14], c, HWt, { top: 1.35, seg: 22 }); m.loft("y", [1.2, 1.26].map((a) => ({ p: [HC.x, HC.y + a * hh, HC.z], a: hw * 1.75, b: hd * 1.75 })), c, headW, { seg: 4 }); m.ribbon(Array.from({ length: 6 }, (_, i) => new V(HC.x + hw * (0.2 * i), HC.y + hh * (1.3 - (i > 3 ? (i - 3) * 0.3 : 0)), HC.z + hd * 0.2 * i)), () => new V(0, 1, 0.3), () => 0.005, 0.004, () => c2, headW); break;
      case "crown": m.loft("y", [0.72, 0.92].map((a) => ({ p: [HC.x, HC.y + a * hh, HC.z], a: hw * 0.86, b: hd * 0.86 })), c, headW, { cap: false, seg: 28 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; m.ribbon([0, 1, 2].map((q) => new V(HC.x + Math.sin(a) * hw * 0.87, HC.y + hh * (0.9 + q * 0.16), HC.z + Math.cos(a) * hd * 0.87)), () => new V(Math.sin(a), 0, Math.cos(a)), (t) => 0.018 * hs * (1 - t) + 0.001, 0.004, () => c, headW); m.ball([HC.x + Math.sin(a) * hw * 0.89, HC.y + hh * 0.83, HC.z + Math.cos(a) * hd * 0.89], [0.007, 0.007, 0.004], c2, HWt, { seg: 6 }); } break;
    }
  }

  private accessories(m: Builder, s: CharacterSpec, k: Dim & { P: (y: number) => number; torso: (y: number) => { a: number; b: number }; J: Record<B, [number, number, number]>; armX: (t: number) => number; armR: (t: number) => number }, headW: WFn, torsoW: WFn, armW: (s: 1 | -1) => WFn) {
    const { HC, hw, hh, hd, hs, bs, P, torso } = k, has = (x: string) => s.accessories.includes(x), ac = col(s.accent), HWt = headW(0, 0, 0), dark = col("#26222e"), chibi = s.style === "chibi";
    const lay = 0.008 + (s.outer.id !== "none" ? 0.026 : 0), front = (y: number) => torso(P(y)).b + lay * bs;
    if (has("glasses") || has("glasses-square")) { const sq = has("glasses-square"), y0 = HC.y + (chibi ? -0.03 : -0.018) * hs, r = 0.0285 * hs * (chibi ? 1.25 : 1); for (const sd of [1, -1]) { const st: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * 6.283, q = sq ? Math.min(1.25, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)) * 1.25)) * 0.95 : 1; const x = sd * 0.0445 * hs + Math.cos(a) * r * q; st.push(new V(x, y0 + Math.sin(a) * r * q, HC.z + hd * 1.1 - (x / hw) ** 2 * 0.026 * hs)); } m.ribbon(st, (p) => new V(p.x - sd * 0.0445 * hs, p.y - y0, 0.001), () => 0.0018 * hs, 0.0018 * hs, () => dark, headW, () => new V(0, 0, 1)); m.ribbon([new V(sd * 0.073 * hs, y0 + 0.004, HC.z + hd * 0.94), new V(sd * hw * 1.03, y0, HC.z + hd * 0.4), new V(sd * hw * 1.05, y0, HC.z)], () => new V(sd, 0, 0), () => 0.002 * hs, 0.002, () => dark, headW); } m.ribbon([-1, 0, 1].map((i) => new V(i * 0.016 * hs, y0 + 0.003 - Math.abs(i) * 0.002, HC.z + hd * 1.105)), () => new V(0, 0, 1), () => 0.0018 * hs, 0.0018, () => dark, headW); }
    if (has("headphones")) { m.ribbon(Array.from({ length: 15 }, (_, i) => { const a = mix(-1.62, 1.62, i / 14); return new V(HC.x + Math.sin(a) * hw * 1.24, HC.y + Math.cos(a) * hh * 1.21, HC.z - 0.005); }), (p) => new V(p.x - HC.x, p.y - HC.y, 0).normalize(), () => 0.014 * hs, 0.007 * hs, () => dark, headW); for (const sd of [1, -1]) { m.ball([HC.x + sd * hw * 1.2, HC.y - hh * 0.1, HC.z - 0.004], [0.017 * hs, 0.038 * hs, 0.034 * hs], ac, HWt); m.ball([HC.x + sd * hw * 1.1, HC.y - hh * 0.1, HC.z - 0.004], [0.017 * hs, 0.04 * hs, 0.036 * hs], dark, HWt); } }
    if (has("scarf")) { m.loft("y", [[1.265, 0.08], [1.29, 0.098], [1.33, 0.094], [1.36, 0.07]].map(([a, r]) => ({ p: [0, P(a), 0], a: r * bs, b: r * bs })), ac, () => [[BI.chest, 0.6], [BI.neck, 0.4]], { cap: false, pleats: 5, amp: () => 0.05 }); m.ribbon([0, 1, 2, 3, 4, 5].map((i) => new V(0.045 * bs, P(1.29 - i * 0.055), front(1.25 - i * 0.05) + 0.02)), () => new V(0, 0, 1), () => 0.028 * bs, 0.01, () => ac, torsoW); }
    if (has("tie")) { m.ball([0, P(1.283), front(1.28) + 0.004], [0.013 * bs, 0.013 * bs, 0.01 * bs], ac, torsoW(0, P(1.28), 0), { seg: 8 }); m.ribbon([0, 1, 2, 3, 4, 5].map((i) => new V(0, P(1.275 - i * 0.045), front(1.275 - i * 0.045) + 0.005)), () => new V(0, 0, 1), (t) => (t > 0.98 ? 0.001 : mix(0.01, 0.022, t)) * bs, 0.004, () => ac, torsoW); }
    const bow = (p: [number, number, number], z: number, w: Weights) => { for (const sd of [1, -1]) m.ball([p[0] + sd * z * 0.95, p[1], p[2]], [z, z * 0.62, z * 0.35], ac, w, { seg: 10, rot: new THREE.Euler(0, 0, sd * 0.25), deform: (v) => { v.y *= 0.45 + 0.6 * Math.abs(v.x * sd + 0.2); } }); m.ball(p, [z * 0.33, z * 0.36, z * 0.36], ac.clone().multiplyScalar(0.85), w, { seg: 8 }); };
    if (has("bow")) bow([0, P(1.272), front(1.27) + 0.012], 0.032 * bs, torsoW(0, P(1.27), 0));
    if (has("hairbow")) bow([HC.x + hw * 0.75, HC.y + hh * 0.86, HC.z + 0.01], 0.034 * hs, HWt);
    if (has("flower")) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; m.ball([HC.x + hw * 1.06, HC.y + hh * 0.3 + Math.sin(a) * 0.014 * hs, HC.z + hd * 0.5 + Math.cos(a) * 0.014 * hs], [0.007 * hs, 0.01 * hs, 0.01 * hs], i === 5 ? col("#F5C26B") : col("#ffffff"), HWt, { seg: 7 }); }
    if (has("earrings")) for (const sd of [1, -1]) m.ball([sd * hw * 1.03, HC.y - hh * 0.42, HC.z - 0.002], [0.006 * hs, 0.012 * hs, 0.006 * hs], ac, HWt, { seg: 7 });
    if (has("backpack")) { const z = -(torso(P(1.12)).b + lay * bs + 0.05 * bs); m.ball([0, P(1.1), z], [0.115 * bs, 0.15 * bs, 0.065 * bs], ac, torsoW(0, P(1.12), 0), { deform: (v) => { v.x = Math.sign(v.x) * Math.abs(v.x) ** 0.6; v.y = Math.sign(v.y) * Math.abs(v.y) ** 0.65; } }); for (const sd of [1, -1]) m.ribbon(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 2.7; return new V(sd * 0.07 * bs, P(1.17 + Math.sin(a) * 0.11 - (i / 8) * 0.07), -Math.cos(a) * (front(1.15) + 0.007)); }), (p) => new V(0, p.y - P(1.12), p.z).normalize(), () => 0.013 * bs, 0.005, () => ac.clone().multiplyScalar(0.75), torsoW); }
    if (has("satchel")) { m.ball([torso(P(0.88)).a + lay * bs + 0.035 * bs, P(0.86), 0], [0.035 * bs, 0.07 * bs, 0.095 * bs], ac, [[BI.hips, 1]], { deform: (v) => { v.z = Math.sign(v.z) * Math.abs(v.z) ** 0.55; v.y = Math.sign(v.y) * Math.abs(v.y) ** 0.6; } }); for (const f of [1, -1]) m.ribbon(Array.from({ length: 10 }, (_, i) => { const t = i / 9, yy = mix(1.285, 0.93, t), r = torso(P(yy)), x = mix(-0.075, r.a / bs + 0.02, t) * bs; return new V(x, P(yy), f * (r.b * Math.sqrt(Math.max(0.05, 1 - (x / (r.a * 1.15)) ** 2)) + lay * bs + 0.003)); }), () => new V(0, 0, f), () => 0.01 * bs, 0.004, () => ac.clone().multiplyScalar(0.8), torsoW); }
    if (has("watch")) { const x = k.armX(0.94), r = k.armR(1) + 0.012 * bs; m.loft("x", [-0.009, 0.009].map((d) => ({ p: [x + d, k.J.lUp[1], -0.005], a: r, b: r })), ac, armW(1), { cap: false }); m.ball([x, k.J.lUp[1] + r, 0], [0.012, 0.005, 0.012], col("#f7f7ff"), [[BI.lLo, 1]], { seg: 10 }); }
    if (has("necklace")) { m.ribbon(Array.from({ length: 13 }, (_, i) => { const a = mix(-1.4, 1.4, i / 12); return new V(Math.sin(a) * 0.066 * bs, P(1.292 - Math.cos(a) * 0.075), front(1.29 - Math.cos(a) * 0.075) * Math.cos(a * 0.7) + 0.003); }), () => new V(0, 0, 1), () => 0.0028, 0.003, () => col("#F5C26B"), torsoW); m.ball([0, P(1.21), front(1.21) + 0.006], [0.01 * bs, 0.013 * bs, 0.005 * bs], ac, torsoW(0, P(1.21), 0), { seg: 8 }); }
    if (has("cat-ears")) for (const sd of [1, -1]) for (const [z, cl, q] of [[0, col(s.hair.color), 1], [0.006, col("#f0b3bd"), 0.62]] as const) m.ribbon([0, 1, 2, 3].map((i) => new V(HC.x + sd * hw * (0.62 + i * 0.045), HC.y + hh * (0.86 + i * 0.16 * q), HC.z + z * hs + 0.008)), () => new V(0, 0, 1), (t) => 0.034 * hs * q * (1 - t) + 0.001, 0.009 * hs, () => cl, headW);
    if (has("horns")) for (const sd of [1, -1]) m.ribbon(Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = t * 4.2; return new V(HC.x + sd * (hw * 0.95 + Math.sin(a * 0.5) * 0.03 * hs), HC.y + hh * 0.62 + Math.sin(a) * 0.04 * hs * (1 - t * 0.3), HC.z - 0.02 - (1 - Math.cos(a)) * 0.028 * hs); }), () => new V(sd, 0, 0), (t) => 0.016 * hs * (1 - t * 0.85), 0.015 * hs, () => col("#cfc3b2"), headW);
    if (has("halo")) m.ribbon(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 6.283; return new V(HC.x + Math.sin(a) * hw * 0.85, HC.y + hh * 1.5, HC.z + Math.cos(a) * hd * 0.85); }), () => new V(0, 1, 0), () => 0.007 * hs, 0.005, () => col("#ffe9a8"), headW);
    if (has("wings")) for (const sd of [1, -1]) for (let i = 0; i < 9; i++) { const a = mix(1.15, -0.85, i / 8), L = mix(0.42, 0.2, i / 8) * bs; m.ribbon(Array.from({ length: 8 }, (_, j) => { const t = j / 7; return new V(sd * (0.04 * bs + Math.cos(a) * L * t), P(1.16) + Math.sin(a) * L * t - t * t * 0.05, -(torso(P(1.15)).b + lay * bs + 0.02 + t * 0.09)); }), () => new V(0, 0, -1), (t) => 0.03 * bs * Math.sin(0.4 + t * 2.7), 0.006, () => col("#ffffff").lerp(ac, i * 0.05), torsoW); }
  }

  private redraw(blink: number) {
    const key = `${this.expression}|${blink > 0.5 ? 1 : 0}`;
    if (key === this.faceKey || !this.faceCtx) return;
    this.faceKey = key; drawFace(this.faceCtx, this.spec, this.expression, blink > 0.5 ? 1 : 0); this.faceTex!.needsUpdate = true;
  }
  setExpression(e: Expression) { this.expression = e; this.redraw(0); }
  setPose(p: Pose, instant = false) {
    if (p === this.pose && !instant) return;
    this.pose = p; this.poseT = 0; this.syncProps(); if (instant) this.applyPose(0, 1);
  }
  private syncProps() {
    const want = { read: ["book"], write: ["pen"], drink: ["cup"], carry: ["books"] }[this.pose as string] ?? [];
    for (const n of ["book", "pen", "cup", "books"]) {
      let o = this.props.get(n); const on = want.includes(n);
      if (on && !o) { o = this.makeProp(n); this.props.set(n, o); }
      if (o) o.visible = on;
    }
  }
  private makeProp(n: string) {
    const g = new THREE.Group(), M = (c: string) => { const m = new THREE.MeshToonMaterial({ color: c }); this.trash.push(m); return m; }, mesh = (geo: THREE.BufferGeometry, m: THREE.Material) => { this.trash.push(geo); const x = new THREE.Mesh(geo, m); g.add(x); return x; };
    const bs = this.hipsBase.y / 0.88;
    if (n === "pen") { const p = mesh(new THREE.CylinderGeometry(0.004, 0.0015, 0.13, 6), M("#F5C26B")); p.rotation.set(0.5, 0, 0.35); p.position.set(-0.07 * bs, 0.02, 0.055 * bs); this.bones[BI.rHand].add(g); }
    if (n === "cup") { const c = mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.07, 16), M("#f2ead9")); c.position.set(0, 0, 0); const k = mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12), M("#f2ead9")); k.position.x = 0.036; const co = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.002, 16), M("#4a2c1c")); co.position.y = 0.032; g.position.set(-0.075 * bs, 0.012, 0.045); g.rotation.set(1.25, 0, -0.35); this.bones[BI.rHand].add(g); }
    if (n === "book") { for (const sd of [1, -1]) { const c = mesh(new THREE.BoxGeometry(0.125, 0.006, 0.18), M("#8B80D6")); c.position.x = sd * 0.06; c.rotation.z = sd * 0.22; const p = mesh(new THREE.BoxGeometry(0.115, 0.012, 0.168), M("#fbf6ea")); p.position.set(sd * 0.057, 0.01, 0); p.rotation.z = sd * 0.22; } g.position.set(0, 0.0 * bs, 0.29 * bs); g.rotation.x = 0.75; this.bones[BI.chest].add(g); }
    if (n === "books") { ["#8B80D6", "#F5C26B", "#4d6a5a"].forEach((c, i) => { const b = mesh(new THREE.BoxGeometry(0.2, 0.035, 0.15), M(c)); b.position.y = i * 0.036; b.rotation.y = i * 0.12; }); g.position.set(0, 0.0, 0.25 * bs); this.bones[BI.chest].add(g); }
    return g;
  }
  private e = new THREE.Euler(); private qn = new THREE.Quaternion(); private tv = new V(); private look = new THREE.Vector2();
  private applyPose(t: number, k: number) {
    const { r, y } = poseAngles(this.pose, t, this.spec);
    for (const b of BONES) { const a = r[b]; if (a) this.bones[BI[b]].quaternion.copy(this.cur[BI[b]].slerp(this.qn.setFromEuler(this.e.set(...a)), k)); }
    const seat = SEATED.has(this.pose), H = this.hipsBase.y;
    const target = this.pose === "floor" ? H - this.seatY + 0.02 : seat ? H - this.seatY : H; // عند الجلوس يصبح أصل المجموعة سطح المقعد
    const h = this.bones[BI.hips]; h.position.y = mix(h.position.y, target + y, this.poseT < 1 || k === 1 ? k : 0.5);
    this.syncProps();
  }
  update(dt: number, t: number) {
    this.poseT += dt; this.applyPose(this.pose === "bow" ? this.poseT : t, 1 - Math.exp(-dt * 9));
    const head = this.bones[BI.head], nk = this.bones[BI.neck];
    let lx = 0, ly = 0;
    if (this.lookTarget) { this.group.updateWorldMatrix(true, false); this.tv.copy(this.lookTarget); this.group.worldToLocal(this.tv); this.tv.y -= seatedOffset(this) ; lx = clamp(Math.atan2(this.tv.x, this.tv.z), -0.9, 0.9); ly = clamp(-Math.atan2(this.tv.y - this.headTop + 0.15, Math.hypot(this.tv.x, this.tv.z)), -0.4, 0.4); }
    this.look.lerp(new THREE.Vector2(lx, ly), 1 - Math.exp(-dt * 4));
    nk.rotation.y += this.look.x * 0.35; head.rotation.y += this.look.x * 0.4; head.rotation.x += this.look.y * 0.5;
    if (t > this.blinkAt) { this.redraw(1); if (t > this.blinkAt + 0.12) { this.redraw(0); this.blinkAt = t + 2 + Math.random() * 3.5; } }
  }
  dispose() { this.trash.forEach((x) => x.dispose()); this.faceTex?.dispose(); this.skeleton.dispose(); this.group.removeFromParent(); }
}
const seatedOffset = (c: AnimeCharacter) => (SEATED.has(c.pose) ? -c.seatY : 0);
type Dim = { HC: THREE.Vector3; hw: number; hh: number; hd: number; hs: number; bs: number; y: Record<string, number> };
