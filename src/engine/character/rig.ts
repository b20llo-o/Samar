import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneRig } from "three/examples/jsm/utils/SkeletonUtils.js";
import { MToonMaterial, VRMAimConstraint, VRMLoaderPlugin, VRMRollConstraint, VRMSpringBoneCollider, VRMSpringBoneJoint, VRMSpringBoneManager, VRMUtils, type VRM } from "@pixiv/three-vrm";
import type { Expression } from "./face";
import { modelOf, type Look, type ModelDef } from "./models";
import { poseAngles, SEATED, type Pose } from "./poses";
import type { CharacterSpec } from "./spec";
const V = THREE.Vector3, Q = THREE.Quaternion, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const BONES: Record<string, string> = { hips: "hips", spine: "spine", chest: "chest", neck: "neck", head: "head", lUp: "leftUpperArm", lLo: "leftLowerArm", lHand: "leftHand", rUp: "rightUpperArm", rLo: "rightLowerArm", rHand: "rightHand", lLeg: "leftUpperLeg", lKnee: "leftLowerLeg", lFoot: "leftFoot", rLeg: "rightUpperLeg", rKnee: "rightLowerLeg", rFoot: "rightFoot", lSh: "leftShoulder", rSh: "rightShoulder", lEye: "leftEye", rEye: "rightEye" };
const FINGERS = ["Index", "Middle", "Ring", "Little"].flatMap((f) => ["Proximal", "Intermediate", "Distal"].map((p) => f + p));
type Bind = { mesh: number; i: number; w: number };
type Proto = { scene: THREE.Object3D; index: Map<THREE.Object3D, number>; bones: Record<string, number>; ex: Record<string, Bind[]>; joints: { bone: number; child: number; s: VRMSpringBoneJoint["settings"]; g: number[] }[]; colliders: { parent: number; shape: VRMSpringBoneCollider["shape"] }[]; mats: THREE.Material[]; links: { aim: boolean; axis: string; d: number; s: number; w: number }[] };
const protos = new Map<string, Promise<Proto>>();
const flat = (o: THREE.Object3D) => { const a: THREE.Object3D[] = []; o.traverse((x) => a.push(x)); return a; };
/** ينزّل النموذج مرة واحدة، ثم تُنسخ منه كل الشخصيات فتتقاسم الهندسة والصور. */
function proto(id: string): Promise<Proto> {
  let p = protos.get(id); if (p) return p;
  p = (async () => {
    const r = await fetch(`/models/${id}.bin`); if (!r.ok || !r.body) throw new Error(`model ${id}: ${r.status}`);
    const data = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), l = new GLTFLoader(); l.register((x) => new VRMLoaderPlugin(x));
    const vrm = (await l.parseAsync(data, "")).userData.vrm as VRM, scene = vrm.scene; VRMUtils.rotateVRM0(vrm);
    const cols = [...(vrm.springBoneManager?.colliders ?? [])], colP = cols.map((c) => c.parent!); cols.forEach((c) => c.removeFromParent()); vrm.humanoid.normalizedHumanBonesRoot.removeFromParent();
    const list = flat(scene), index = new Map(list.map((o, i) => [o, i])), bones: Record<string, number> = {};
    for (const [n, b] of Object.entries(vrm.humanoid.rawHumanBones)) if (b) bones[n] = index.get(b.node)!;
    const ex: Record<string, Bind[]> = {};
    for (const e of vrm.expressionManager?.expressions ?? []) ex[e.expressionName.toLowerCase()] = (e.binds as unknown as { primitives?: THREE.Mesh[]; index: number; weight: number }[]).flatMap((b) => (b.primitives ?? []).map((m) => ({ mesh: index.get(m)!, i: b.index, w: b.weight })));
    const joints = [...(vrm.springBoneManager?.joints ?? [])].filter((j) => index.has(j.bone)).map((j) => ({ bone: index.get(j.bone)!, child: j.child ? (index.get(j.child) ?? -1) : -1, s: j.settings, g: j.colliderGroups.flatMap((g) => g.colliders.map((c) => cols.indexOf(c))) }));
    const links = [...(vrm.nodeConstraintManager?.constraints ?? [])].flatMap((c) => (c instanceof VRMAimConstraint ? [{ aim: true, axis: c.aimAxis as string, d: index.get(c.destination)!, s: index.get(c.source)!, w: c.weight }] : c instanceof VRMRollConstraint ? [{ aim: false, axis: c.rollAxis as string, d: index.get(c.destination)!, s: index.get(c.source)!, w: c.weight }] : []));
    const mats = new Set<THREE.Material>(); list.forEach((o) => { const m = (o as THREE.Mesh).material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => mats.add(x)); });
    return { scene, index, bones, ex, joints, colliders: cols.map((c, i) => ({ parent: index.get(colP[i])!, shape: c.shape })), mats: [...mats], links };
  })(); p.catch(() => protos.delete(id)); protos.set(id, p); return p;
}
type Paint = { base: THREE.Color; to: THREE.Color; tip?: THREE.Color; mode: "chroma" | "all" | "dark" };
/** يعيد تلوين صورة القماش أو الشعر مع بقاء ظلاله ونقوشه. */
function repaint(src: THREE.Texture, p: Paint, max: number): THREE.Texture {
  const im = src.image as ImageBitmap, k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), a = d.data, hex = (x: THREE.Color) => { const n = x.getHex(); return [n >> 16, (n >> 8) & 255, n & 255]; }, L = (r: number, gg: number, b: number) => r * 0.3 + gg * 0.59 + b * 0.11;
  const B = hex(p.base), T = hex(p.to), E = p.tip ? hex(p.tip) : T; let bl = L(B[0], B[1], B[2]);
  if (p.mode === "all") { let s = 0, n = 0; for (let i = 0; i < a.length; i += 64) if (a[i + 3] > 128) { s += L(a[i], a[i + 1], a[i + 2]); n++; } bl = Math.max(24, n ? s / n : 60); }
  const bn = B.map((x) => x / Math.max(1, bl));
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue; const l = L(a[i], a[i + 1], a[i + 2]), y = Math.floor(i / 4 / w) / h; let q = 1;
    if (p.mode === "chroma") { const e = Math.max(10, l), x = Math.abs(a[i] / e - bn[0]) + Math.abs(a[i + 1] / e - bn[1]) + Math.abs(a[i + 2] / e - bn[2]); q = 1 - smooth(x, 0.32, 0.62); } else if (p.mode === "dark") q = 1 - smooth(l, 62, 96);
    if (q <= 0) continue; const t = p.mode === "dark" ? 0.72 : l / bl, u = smooth(y, 0.35, 1);
    for (let j = 0; j < 3; j++) { const to = T[j] + (E[j] - T[j]) * u, o = t <= 1 ? to * (0.25 + 0.75 * t) : to + (255 - to) * Math.min(0.75, (t - 1) * (p.mode === "all" ? 0.22 : 0.5)); a[i + j] += (o - a[i + j]) * q; }
  }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = src.colorSpace; t.flipY = src.flipY; t.wrapS = src.wrapS; t.wrapT = src.wrapT; t.anisotropy = 4; return t;
}
type Skin = { mats: Map<THREE.Material, THREE.Material>; tex: THREE.Texture[]; n: number };
const skins = new Map<string, Skin>();
function dress(pr: Proto, d: ModelDef, k: Look, low: boolean): { key: string; skin: Skin } {
  const key = JSON.stringify([d.id, k, low]); let s = skins.get(key);
  if (!s) {
    const tex: THREE.Texture[] = [], done = new Map<string, THREE.Texture>(), C = (x: string) => new THREE.Color(x), max = low ? 512 : 1024;
    const mats = new Map(pr.mats.map((m0) => {
      const m = m0.clone() as MToonMaterial, n = m.name; m.update?.(0); /* النسخ لا ينقل حد الشفافية إلى الظلال */
      const paint = (p: Paint) => { for (const f of ["map", "shadeMultiplyTexture"] as const) { const src = m[f]; if (!src?.image) continue; const id = (src.source.uuid ?? src.uuid) + JSON.stringify([p.mode, p.to, p.tip, p.base]); let t = done.get(id); if (!t) { t = repaint(src, p, max); done.set(id, t); tex.push(t); } m[f] = t; } };
      const tone = (to: string) => { const a = C(d.skin), b = C(to), q = new THREE.Color(Math.min(1.15, b.r / a.r), Math.min(1.15, b.g / a.g), Math.min(1.15, b.b / a.b)); m.color.multiply(q); m.shadeColorFactor?.multiply(q); };
      if (/HAIR/.test(n)) { if (k.hair && !(d.id === "kumi" && /HAIR_0[3-6]/.test(n))) paint({ mode: "all", base: C("#000"), to: C(k.hair), tip: k.tip && !/HairBack/.test(n) ? C(k.tip) : undefined }); }
      else if (/Brow/.test(n)) { if (k.hair) paint({ mode: "all", base: C("#000"), to: C(k.hair).lerp(C("#2a1c1c"), 0.35) }); }
      else if (/EyeIris/.test(n)) { if (k.eyes) paint({ mode: "all", base: C("#000"), to: C(k.eyes) }); }
      else if (/SKIN/.test(n)) { if (/Face/.test(n) && k.hair && d.id !== "nana" && d.id !== "yuki") paint({ mode: "dark", base: C("#000"), to: C(k.hair) }); if (k.skin) tone(k.skin); }
      else if (d.top.m.test(n)) { if (k.top) paint({ mode: "chroma", base: C(d.top.base), to: C(k.top) }); } else if (d.bottom.m.test(n)) { if (k.bottom) paint({ mode: "chroma", base: C(d.bottom.base), to: C(k.bottom) }); }
      return [m0, m] as const;
    }));
    s = { mats, tex, n: 0 }; skins.set(key, s);
  } s.n++; return { key, skin: s };
}
const undress = (key: string) => { const s = skins.get(key); if (!s || --s.n > 0) return; setTimeout(() => { if (s.n > 0 || skins.get(key) !== s) return; skins.delete(key); s.mats.forEach((m) => m.dispose()); s.tex.forEach((t) => t.dispose()); }, 4000); };
const FACE: Record<Expression, Record<string, number>> = { neutral: { relaxed: 0.22 }, happy: { relaxed: 0.9 }, laugh: { happy: 1 }, sad: { sad: 0.8 }, angry: { angry: 0.85 }, surprised: { surprised: 0.9 }, sleepy: { blink: 0.62, relaxed: 0.2 }, focus: { angry: 0.16, blink: 0.1 }, wink: { blinkleft: 1, relaxed: 0.8 }, shy: { relaxed: 0.5, sad: 0.35 }, proud: { relaxed: 1, blink: 0.25 }, worried: { sad: 0.55 }, sing: { oh: 0.6, relaxed: 0.5, blink: 0.5 }, tears: { sad: 1, blink: 0.3 } };
const CURL: Partial<Record<Pose, [number, number]>> = { write: [0.3, 0.75], read: [0.5, 0.5], drink: [0.3, 0.8], carry: [0.5, 0.5], think: [0.35, 0.7], wave: [0.3, 0.04], open: [0.1, 0.1], celebrate: [0.9, 0.9], stretch: [0.1, 0.1], salute: [0.3, 0.05], clap: [0.08, 0.08], heart: [0.3, 0.15], type: [0.45, 0.45], warm: [0.12, 0.12] };
/** كتف ناعم للضوء: قرب النار أو تحت مصباح قوي يدفأ الوجه ولا يحترق. */
function gentle(m: MToonMaterial) {
  if (!m.isMToonMaterial || !m.fragmentShader.includes("gl_FragColor = vec4( col, diffuseColor.a );") || m.fragmentShader.includes("gentle")) return m;
  m.fragmentShader = m.fragmentShader.replace("gl_FragColor = vec4( col, diffuseColor.a );", "{ vec3 gentle = col / max( diffuseColor.rgb, vec3( 0.04 ) ); float L = max( gentle.r, max( gentle.g, gentle.b ) ); if ( L > 0.72 ) col *= ( 0.72 + 0.3 * ( 1.0 - exp( - ( L - 0.72 ) / 0.5 ) ) ) / L; }\n  gl_FragColor = vec4( col, diffuseColor.a );"); return m;
}
/** دوران الكفين نحو الأسفل حيث تستند اليد إلى مكتب أو ركبة. */
const ROLL: Partial<Record<Pose, [number, number]>> = { sit: [1.1, 1.1], write: [1.2, 0.6], type: [1.25, 1.25], sleep: [1.2, 1.2], listen: [1.1, 1.1], floor: [1.1, 1.1], warm: [0.9, 0.9], think: [1.1, 0], drink: [1.1, 0], carry: [-1.3, -1.3], read: [-0.6, -0.6] };
type B = { o: THREE.Object3D; rest: THREE.Quaternion; pw: THREE.Quaternion; pi: THREE.Quaternion; cur: THREE.Quaternion; at: THREE.Vector3; wq: THREE.Quaternion };
/** شخصية أنمي حية: هيكل كامل، تعابير، رمش ونظر، وشعر يتحرك مع الهواء. */
export class AnimeActor {
  group = new THREE.Group(); headTop = 1.55; seatY = 0; pose: Pose = "stand"; expression: Expression = "neutral"; lookTarget: THREE.Vector3 | null = null; talking = false;
  ready: Promise<void>; private dead = false; private b: Record<string, B> = {}; private meshes: Record<number, THREE.Mesh> = {}; private pr?: Proto; private key = ""; private springs?: VRMSpringBoneManager; private links: (VRMAimConstraint | VRMRollConstraint)[] = []; private trash: { dispose(): void }[] = [];
  private faceW: Record<string, number> = {}; private poseT = 0; private blinkAt = 1 + Math.random() * 3; private hipY = 0; private hipP = new V(); private unit = 1; private look = new THREE.Vector2(); private eye = new THREE.Vector2(); private eyeTo = new THREE.Vector2(); private eyeAt = 0; private props = new Map<string, THREE.Object3D>(); private fresh = true; private seed = Math.random() * 9;
  constructor(public spec: CharacterSpec, private q: "high" | "low" = "high") { this.ready = this.build(); this.ready.catch(() => undefined); }
  private async build() {
    const m = modelOf(this.spec)!, pr = await proto(m.def.id); if (this.dead) return; const s = this.spec, low = this.q === "low", chibi = s.style === "chibi";
    const root = cloneRig(pr.scene), list = flat(root), { key, skin } = dress(pr, m.def, m.look, low); this.key = key; this.pr = pr;
    root.updateMatrixWorld(true); const head0 = list[pr.bones.head]; let top = 0; const hair = m.look.veil;
    list.forEach((o, i) => { const x = o as THREE.SkinnedMesh; if (!x.isMesh) return; this.meshes[i] = x; x.frustumCulled = false; x.castShadow = !low; const arr = Array.isArray(x.material) ? x.material : [x.material], nm = (arr[0] as THREE.Material).name;
      const own = (z: THREE.Material) => { const q = gentle(skin.mats.get(z)!.clone() as MToonMaterial); q.update?.(0); this.trash.push(q); return q; }; /* نسخة لكل شخصية: مشاركة المادة بين لوحتين تخلط أضواءهما */ x.material = low ? own(arr[0]) : arr.map(own); if (!low && arr.length === 1) x.material = (x.material as THREE.Material[])[0]; if (hair && /HAIR/.test(nm)) x.visible = false; if (m.look.skirt && m.def.bottom.m.test(nm)) x.visible = false;
      if (x.morphTargetInfluences) x.morphTargetInfluences = x.morphTargetInfluences.map(() => 0); if (/HAIR|SKIN/.test(nm)) { x.geometry.computeBoundingBox(); top = Math.max(top, x.geometry.boundingBox!.max.y); } });
    const k = (m.def.height / Math.max(1, top)) * (0.93 + s.body.height * 0.14) * (chibi ? 0.7 : 1); this.unit = k; root.scale.setScalar(k); this.headTop = top * k; if (chibi) { head0.scale.setScalar(1.55); this.headTop += 0.16; }
    this.group.add(root); const par = this.group.parent; par?.remove(this.group); const pos = this.group.position.clone(), rot = this.group.quaternion.clone(); this.group.position.set(0, 0, 0); this.group.quaternion.identity(); this.group.updateMatrixWorld(true);
    const reg = (n: string, o?: THREE.Object3D) => { if (!o) return; const pw = o.parent!.getWorldQuaternion(new Q()); this.b[n] = { o, rest: o.quaternion.clone(), pw, pi: pw.clone().invert(), cur: new Q(), at: o.getWorldPosition(new V()), wq: o.getWorldQuaternion(new Q()) }; };
    for (const [a, n] of Object.entries(BONES)) reg(a, list[pr.bones[n]]); for (const sd of ["left", "right"]) for (const f of [...FINGERS, "ThumbProximal", "ThumbDistal", "ThumbMetacarpal"]) reg(sd + f, list[pr.bones[sd + f]]);
    this.hipY = this.b.hips.at.y; this.hipP.copy(this.b.hips.o.position); this.seatY = this.hipY - 0.1 * k;
    this.links = pr.links.map((c) => { const x = c.aim ? new VRMAimConstraint(list[c.d], list[c.s]) : new VRMRollConstraint(list[c.d], list[c.s]); if (x instanceof VRMAimConstraint) x.aimAxis = c.axis as typeof x.aimAxis; else x.rollAxis = c.axis as typeof x.rollAxis; x.weight = c.w; x.setInitState(); return x; });
    if (m.look.skirt) { this.long = true; this.group.add(this.skirt(m.look.skirt)); } if (hair) this.veil(hair, chibi ? 1.55 : 1);
    if (!low && pr.joints.length) {
      const cs = pr.colliders.map((c) => { const x = new VRMSpringBoneCollider(c.shape); list[c.parent].add(x); return x; }), sm = new VRMSpringBoneManager();
      for (const j of pr.joints) if (!(hair && /hair/i.test(list[j.bone].name))) sm.addJoint(new VRMSpringBoneJoint(list[j.bone], j.child >= 0 ? list[j.child] : null, { ...j.s, gravityDir: j.s.gravityDir.clone() }, [{ colliders: j.g.map((i) => cs[i]) }])); this.group.updateMatrixWorld(true); sm.setInitState(); this.springs = sm;
    }
    this.group.position.copy(pos); this.group.quaternion.copy(rot); par?.add(this.group); this.fresh = true; this.setPose(this.pose, true);
  }
  private toon(c: string) { const m = new MToonMaterial({ color: new THREE.Color(c), shadeColorFactor: new THREE.Color(c).multiply(new THREE.Color("#a58fb0")), shadingToonyFactor: 0.85, shadingShiftFactor: -0.1, giEqualizationFactor: 0.9, side: THREE.DoubleSide } as ConstructorParameters<typeof MToonMaterial>[0]); this.trash.push(m); return m; }
  private skinned(pos: number[], idx: number[], si: number[], sw: number[], bones: string[], c: string) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.addGroup(0, idx.length, 0); g.addGroup(0, idx.length, 1); this.trash.push(g);
    const lit = this.toon(c), line = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.28), side: THREE.BackSide }); line.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.0022;"); }; this.trash.push(line);
    const me = new THREE.SkinnedMesh(g, [lit, line]); me.frustumCulled = false; me.castShadow = this.q === "high"; const sk = new THREE.Skeleton(bones.map((n) => this.b[n].o as THREE.Bone), bones.map((n) => this.b[n].o.matrixWorld.clone().invert())); me.bind(sk, new THREE.Matrix4()); this.trash.push(sk); return me;
  }
  /** تنورة طويلة بطيّات تتبع الساقين عند المشي والجلوس. */
  private skirt(c: string) {
    const k = this.unit, h = this.b.hips.at, leg = this.b.lLeg.at, kn = this.b.lKnee.at.y, an = this.b.lFoot.at.y + 0.02 * k, y0 = h.y + 0.075 * k, R = 26, S = 96, pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], sit: number[] = [], z0 = h.z;
    for (let r = 0; r <= R; r++) for (let j = 0; j <= S; j++) { const t = r / R, y = y0 + (an - y0) * t, a = (j / S) * Math.PI * 2, f = smooth(t, 0, 0.32), rx = (0.112 + 0.036 * f + 0.088 * t) * k, rz = (0.09 + 0.018 * f + 0.1 * t) * k, pl = 1 + Math.cos(a * 22) * 0.062 * smooth(t, 0.12, 0.9); const x = Math.sin(a) * rx * pl, z = z0 + Math.cos(a) * rz * pl; pos.push(x, y, z);
      { const fr = Math.cos(a) > 0 ? 1 : 0.8, th = smooth(kn + 0.02 * k - y, 0, 0.3 * k), zs = z0 + Math.cos(a) * pl * k * (0.082 + 0.05 * th) * fr, xs = Math.sin(a) * pl * k * (0.128 + 0.045 * th); sit.push(xs - x, 0, zs - z); }
      const hip = 1 - smooth(y0 - y, 0.04 * k, 0.2 * k), lo = smooth(kn + 0.1 * k - y, 0, 0.2 * k), L = smooth(x / Math.max(0.01, leg.x), -1.3, 1.3), up = 1 - hip; si.push(0, 1, 2, lo > 0.001 ? 3 : 0); const wl = up * L, wr = up * (1 - L); if (lo > 0.001) { si.splice(-4, 4, 1, 2, 3, 4); sw.push(wl * (1 - lo), wr * (1 - lo), wl * lo, wr * lo); } else sw.push(hip, wl, wr, 0); }
    for (let r = 0; r < R; r++) for (let j = 0; j < S; j++) { const a = r * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } const m = this.skinned(pos, idx, si, sw, ["hips", "lLeg", "rLeg", "lKnee", "rKnee"], c); m.geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(sit, 3)]; m.geometry.morphTargetsRelative = true; m.updateMorphTargets(); this.cloth = m; return m;
  }
  /** حجاب يغطي الشعر والرقبة وينسدل على الصدر. */
  private veil(c: string, hs: number) {
    const k = this.unit, hd = this.b.head.at, ce = new V(0, hd.y + 0.098 * k * hs, hd.z + 0.012 * k), A = 0.103 * k * hs, H = 0.128 * k * hs, D = 0.112 * k * hs, S = 72, R = 20; let pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = []; const v = new V(), e = new V(), back = new V(0, 0.12, -1).normalize();
    const grid = (R1: number) => { for (let r = 0; r < R1; r++) for (let j = 0; j < S; j++) { const a = r * (S + 1) + j, b = a + S + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } };
    for (let r = 0; r <= R; r++) for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, t = r / R; e.set(Math.sin(a) * 0.62, Math.cos(a) * (Math.cos(a) > 0 ? 0.27 : 1.0) - 0.1, 0.62).normalize(); v.copy(e).lerp(back, t).normalize(); const puff = 1 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.4)) + 0.012 * Math.sin(a * 7 + t * 9) * Math.sin(Math.PI * t); pos.push(ce.x + v.x * A * puff, ce.y + v.y * H * puff, ce.z + v.z * D * puff); si.push(0, 0, 0, 0); sw.push(1, 0, 0, 0); }
    grid(R); const m1 = this.skinned(pos, idx, si, sw, ["head", "neck", "chest"], c); pos = []; si = []; sw = []; idx = [];
    const ny = this.b.neck.at.y, y0 = hd.y + 0.04 * k * hs, y1 = ny - 0.19 * k, R2 = 18, nz = this.b.neck.at.z;
    for (let r = 0; r <= R2; r++) for (let j = 0; j <= S; j++) { const t = r / R2, a = (j / S) * Math.PI * 2, y = y0 + (y1 - y0) * t, sh = smooth(t, 0.3, 0.8), fo = 1 + (0.034 * Math.sin(a * 8 + t * 6) + 0.016 * Math.sin(a * 17 - t * 5)) * smooth(t, 0.12, 0.7), rx = (0.09 * hs * (1 - sh) + 0.186 * sh) * k * fo, rz = (0.094 * hs * (1 - sh) + 0.158 * sh) * k * fo; pos.push(Math.sin(a) * rx, y - (Math.cos(a) > 0 ? (0.05 * sh + 0.075 * hs * (1 - sh)) * k * Math.cos(a) : 0), nz + 0.012 * k + Math.cos(a) * rz * (Math.cos(a) > 0 ? 1.06 : 0.95)); const hw = 1 - smooth(t, 0.05, 0.45), cw = smooth(t, 0.3, 0.75); si.push(0, 1, 2, 0); sw.push(hw * (1 - cw), Math.max(0, 1 - hw * (1 - cw) - cw), cw, 0); }
    grid(R2); this.group.add(m1, this.skinned(pos, idx.reverse(), si, sw, ["head", "neck", "chest"], c));
  }
  setExpression(e: Expression) { this.expression = e; }
  setPose(p: Pose, instant = false) { if (p === this.pose && !instant) return; this.pose = p; this.poseT = 0; if (this.b.hips) { this.syncProps(); if (instant) this.fresh = true; } }
  private syncProps() { const want = { read: ["book"], write: ["pen"], drink: ["cup"], carry: ["books"] }[this.pose as string] ?? []; for (const n of ["book", "pen", "cup", "books"]) { let o = this.props.get(n); const on = want.includes(n); if (on && !o) { o = this.prop(n); this.props.set(n, o); } if (o) o.visible = on; } }
  private hold(n: string, g: THREE.Object3D) { const b = this.b[n], h = new THREE.Group(); h.quaternion.copy(b.wq).invert(); h.scale.setScalar(1 / this.unit); h.add(g); b.o.add(h); }
  private prop(n: string) {
    const g = new THREE.Group(), M = (c: string) => { const m = new THREE.MeshToonMaterial({ color: c }); this.trash.push(m); return m; }, mesh = (geo: THREE.BufferGeometry, m: THREE.Material) => { this.trash.push(geo); const x = new THREE.Mesh(geo, m); x.castShadow = this.q === "high"; g.add(x); return x; };
    if (n === "pen") { const p = mesh(new THREE.CylinderGeometry(0.004, 0.0015, 0.13, 8), M("#F5C26B")); p.rotation.set(0.5, 0, 0.35); p.position.set(-0.075, -0.005, 0.045); this.hold("rHand", g); }
    if (n === "cup") { mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.07, 20), M("#f2ead9")); const k = mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 16), M("#f2ead9")); k.position.x = 0.036; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.002, 20), M("#4a2c1c")).position.y = 0.032; g.position.set(-0.08, -0.03, 0.04); g.rotation.set(1.25, 0, -0.35); this.hold("rHand", g); }
    if (n === "book") { for (const sd of [1, -1]) { const c = mesh(new THREE.BoxGeometry(0.125, 0.006, 0.18), M("#8B80D6")); c.position.x = sd * 0.06; c.rotation.z = sd * 0.22; const p = mesh(new THREE.BoxGeometry(0.115, 0.012, 0.168), M("#fbf6ea")); p.position.set(sd * 0.057, 0.01, 0); p.rotation.z = sd * 0.22; } g.position.set(0, -0.02, 0.31); g.rotation.x = 0.75; this.hold("chest", g); }
    if (n === "books") { ["#8B80D6", "#F5C26B", "#4d6a5a"].forEach((c, i) => { const b = mesh(new THREE.BoxGeometry(0.2, 0.035, 0.15), M(c)); b.position.y = i * 0.036; b.rotation.y = i * 0.12; }); g.position.set(0, -0.02, 0.27); this.hold("chest", g); }
    return g;
  }
  private e = new THREE.Euler(); private qn = new Q(); private tv = new V();
  private turn(n: string, x: number, y: number, z: number, k: number) { const b = this.b[n]; if (!b) return; b.cur.slerp(this.qn.setFromEuler(this.e.set(x, y, z)), k); b.o.quaternion.copy(b.pi).multiply(b.cur).multiply(b.pw).multiply(b.rest); }
  update(dt: number, t: number) {
    if (!this.pr || !this.b.hips) return; this.poseT += dt; const first = this.fresh, k = first ? 1 : 1 - Math.exp(-dt * 8), p = this.pose, { r, y } = poseAngles(p, p === "bow" ? this.poseT : t, this.spec), seat = SEATED.has(p), s = t + this.seed;
    // حياة خفيفة فوق كل وضعية: تنفس، ونقل للوزن، وميل للرأس
    const idle = p === "stand" || p === "wave" || p === "heart" || p === "point", sw = Math.sin(s * 0.55), hz = idle ? 0.028 + sw * 0.018 : 0; r.hips = [0, idle ? sw * 0.03 : 0, hz]; if (idle) { r.spine[2] -= hz * 0.8; r.chest[2] -= hz * 0.5; r.lLeg[2] -= hz; r.rLeg[2] -= hz + 0.03; r.rLeg[1] -= 0.12; r.head[2] += 0.035 + sw * 0.02; r.lUp[2] += 0.1 + Math.sin(s * 1.6) * 0.008; if (p === "stand") r.rUp[2] -= 0.1 + Math.sin(s * 1.6) * 0.008; r.lLo[1] -= 0.12; if (p === "stand") r.rLo[1] += 0.12; }
    if (seat && p !== "sleep") { r.head[2] += Math.sin(s * 0.43) * 0.025; r.head[1] += Math.sin(s * 0.31) * 0.04; } r.lSh = [0, 0, 0.02 + Math.sin(s * 1.6) * 0.012]; r.rSh = [0, 0, -0.02 - Math.sin(s * 1.6) * 0.012];
    if (this.talking) { r.head[0] += Math.sin(t * 5.1) * 0.03; r.head[1] += Math.sin(t * 2.3) * 0.05; }
    let lx = 0, ly = 0; if (this.lookTarget) { this.group.updateWorldMatrix(true, false); this.group.worldToLocal(this.tv.copy(this.lookTarget)); const hy = this.headTop - 0.13 - (seat ? this.seatY : 0); lx = clamp(Math.atan2(this.tv.x, this.tv.z), -0.95, 0.95); ly = clamp(-Math.atan2(this.tv.y - hy, Math.hypot(this.tv.x, this.tv.z)), -0.4, 0.4); }
    this.look.x += (lx - this.look.x) * (1 - Math.exp(-dt * 3.5)); this.look.y += (ly - this.look.y) * (1 - Math.exp(-dt * 3.5)); r.neck[1] += this.look.x * 0.3; r.head[1] += this.look.x * 0.38; r.head[0] += this.look.y * 0.45;
    if (p === "drink") { const c = Math.max(0, Math.sin(t * 0.55)); r.rUp = [-0.72 - c * 0.12, -0.3 - c * 0.5, 1.12]; r.rLo[1] = 1.4 + c * 0.62; }
    const roll = ROLL[p]; if (roll) { r.lHand[0] += roll[0]; r.rHand[0] += roll[1]; } if (p === "floor" && this.long) { r.lLeg = [-1.3, -0.05, 0.03]; r.rLeg = [-1.3, 0.05, -0.03]; r.lKnee = [2.45, 0, 0]; r.rKnee = [2.45, 0, 0]; r.lFoot = [0.7, 0, 0]; r.rFoot = [0.7, 0, 0]; }
    for (const n in r) this.turn(n, r[n][0], r[n][1], r[n][2], k);
    const [cl, cr] = CURL[p] ?? [0.28, 0.28]; for (const [sd, c, g] of [["left", cl, -1], ["right", cr, 1]] as const) { for (const f of ["Index", "Middle", "Ring", "Little"]) { const o = c * (f === "Index" ? 0.75 : f === "Little" ? 1.2 : 1) + 0.03 * Math.sin(s * 0.9 + f.length); this.turn(sd + f + "Proximal", 0, 0, g * o, k); this.turn(sd + f + "Intermediate", 0, 0, g * o * 1.15, k); this.turn(sd + f + "Distal", 0, 0, g * o * 0.7, k); } this.turn(sd + "ThumbProximal", 0, g * (0.15 + c * 0.5), 0, k); this.turn(sd + "ThumbDistal", 0, g * c * 0.5, 0, k); }
    if (t > this.eyeAt) { this.eyeAt = t + 0.7 + Math.random() * 2.4; const calm = p === "read" || p === "write" || p === "type"; this.eyeTo.set((Math.random() - 0.5) * (calm ? 0.2 : 0.16), (calm ? 0.12 : 0) + (Math.random() - 0.5) * 0.07); }
    this.eye.lerp(this.eyeTo, 1 - Math.exp(-dt * 22)); const ex = clamp(this.eye.x + this.look.x * 0.18, -0.2, 0.2), ey = clamp(this.eye.y + this.look.y * 0.25, -0.12, 0.14); this.turn("lEye", ey, ex, 0, 1); this.turn("rEye", ey, ex, 0, 1);
    const h = this.b.hips, target = (seat ? this.hipY - this.seatY + (p === "floor" ? (this.long ? 0.13 * this.unit : 0.02) : 0) : this.hipY) + y, now = first ? target : (this.hy ?? target) + (target - (this.hy ?? target)) * (this.poseT < 1 ? k : 0.5); this.hy = now;
    this.tv.set(0, (now - this.hipY) / this.unit, 0).applyQuaternion(h.pi); h.o.position.copy(this.hipP).add(this.tv); if (this.links.length) { this.group.updateWorldMatrix(true, true); this.links.forEach((c) => c.update()); } this.syncProps(); this.face(first ? 1 : 1 - Math.exp(-dt * 12), t);
    if (this.springs) { const wind = Math.sin(s * 0.7) * 0.5 + Math.sin(s * 1.9) * 0.3; this.group.updateWorldMatrix(true, true); if (first) { this.springs.reset(); for (let i = 0; i < 24; i++) this.springs.update(0.033); } this.springs.joints.forEach((j) => { j.settings.gravityDir.set(wind * 0.35, -1, wind * 0.12).normalize(); }); this.springs.update(Math.min(dt, 0.034)); } if (this.cloth) { const w = this.cloth.morphTargetInfluences!; w[0] += ((seat ? 1 : 0) - w[0]) * k; } this.fresh = false;
  }
  private hy?: number; private long = false; private cloth?: THREE.SkinnedMesh;
  private face(k: number, t: number) {
    const want: Record<string, number> = { ...FACE[this.expression] }, shut = (want.happy ?? 0) > 0.7 || (want.blink ?? 0) > 0.5 || want.blinkleft; if (this.pose === "sleep") { want.blink = 1; delete want.happy; }
    let bl = 0; if (!shut && t > this.blinkAt) { const q = (t - this.blinkAt) / 0.17; bl = q < 1 ? Math.sin(Math.PI * q) : 0; if (q >= 1) this.blinkAt = t + 1.6 + Math.random() * 4; } if (t < this.blinkAt - 9) this.blinkAt = t + 2;
    const mo = this.talking ? Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 7.3) * 0.5) : 0, all = { ...this.faceW }; for (const n in want) all[n] ??= 0;
    for (const n in all) { all[n] += ((want[n] ?? 0) - all[n]) * k; if (all[n] < 0.002 && !want[n]) delete all[n]; } this.faceW = all; const now = { ...all, blink: Math.max(all.blink ?? 0, bl), aa: mo * 0.7, ou: this.talking ? Math.max(0, Math.sin(t * 5.7)) * 0.3 : 0 } as Record<string, number>;
    for (const m of Object.values(this.meshes)) m.morphTargetInfluences?.fill(0); for (const n in now) for (const b of this.pr!.ex[n] ?? []) { const inf = this.meshes[b.mesh]?.morphTargetInfluences; if (inf) inf[b.i] = Math.min(1, inf[b.i] + b.w * now[n]); }
  }
  dispose() { this.dead = true; if (this.key) undress(this.key); this.trash.forEach((x) => x.dispose()); this.group.removeFromParent(); this.group.traverse((o) => { const s = (o as THREE.SkinnedMesh).skeleton; s?.dispose(); }); }
}
