"use client";
import { useFrame } from "@react-three/fiber";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AnimeCharacter } from "../character/character";
import { AnimeActor } from "../character/rig";
import { randomCharacter, type CharacterSpec } from "../character/spec";
import type { Pose } from "../character/poses";
import type { Expression } from "../character/face";
import { ramp } from "../character/geo";
import { PinePaint, TreePaint } from "./paint";
import { buildCat } from "../pixel/cat";
import { flameMaterial } from "../pixel/flame";
import { life } from "../pixel/life";
import { Bag, bookcase, bookPile, bookUnit, openBook, potted, seeded as dice, shrub } from "../pixel/things";
import { useTouch } from "./touch";
import type { WorldState } from "./types";
import type { SkyColors } from "./sky";

export type V3 = [number, number, number];
export type Env = WorldState & { sky: SkyColors; low: boolean };
export const EnvCtx = createContext<Env>(null!);
export const useEnv = () => useContext(EnvCtx);

const mats = new Map<string, THREE.MeshToonMaterial>();
let grad: THREE.Texture | undefined;
export function toon(color: string, glow = 0, opacity = 1) {
  const k = `${color}|${glow}|${opacity}`; let m = mats.get(k);
  if (!m) { grad ??= ramp("cel"); m = new THREE.MeshToonMaterial({ color, gradientMap: grad, emissive: glow ? color : "#000", emissiveIntensity: glow, transparent: opacity < 1, opacity, side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide }); mats.set(k, m); }
  return m;
}
const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 18, 12), PLANE = new THREE.PlaneGeometry(1, 1);
let vm: THREE.MeshToonMaterial | undefined; const made = new Map<string, THREE.BufferGeometry>();
/** قطعة مبنية مسبقًا بألوان على رؤوسها؛ تُبنى مرة واحدة وتشترك فيها كل المشاهد. */
export function Thing({ id, make, p, r = 0, s = 1, inner }: { id: string; make: () => THREE.BufferGeometry; p?: V3; r?: number; s?: number; inner?: React.Ref<THREE.Mesh> }) { let g = made.get(id); if (!g) made.set(id, (g = make())); if (!vm) { grad ??= ramp("cel"); vm = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }); } return <mesh ref={inner} geometry={g} material={vm} position={p} rotation={[0, r, 0]} scale={s} castShadow receiveShadow />; }
const cyl = new Map<string, THREE.CylinderGeometry>();
const cylG = (t: number, b: number, h: number, n: number) => { const k = [t, b, h, n].join(); if (!cyl.has(k)) cyl.set(k, new THREE.CylinderGeometry(t, b, h, n)); return cyl.get(k)!; };
type P = { p?: V3; r?: V3; c?: string; glow?: number; o?: number; m?: THREE.Material; children?: React.ReactNode; onClick?: () => void };
export const Box = ({ p, r, s, c = "#fff", glow, o, m, children, onClick }: P & { s: V3 }) => <mesh geometry={BOX} material={m ?? toon(c, glow, o)} position={p} rotation={r} scale={s} castShadow receiveShadow onClick={onClick}>{children}</mesh>;
export const Ball = ({ p, r, s, c = "#fff", glow, o, m }: P & { s: V3 | number }) => <mesh geometry={SPH} material={m ?? toon(c, glow, o)} position={p} rotation={r} scale={s} castShadow />;
export const Cyl = ({ p, r, t, b, h, n = 16, c = "#fff", glow, o, m }: P & { t: number; b?: number; h: number; n?: number }) => <mesh geometry={cylG(t, b ?? t, h, n)} material={m ?? toon(c, glow, o)} position={p} rotation={r} castShadow receiveShadow />;
export const Plane = ({ p, r, s, c = "#fff", glow, o, m }: P & { s: [number, number] }) => <mesh geometry={PLANE} material={m ?? toon(c, glow, o)} position={p} rotation={r} scale={[s[0], s[1], 1]} receiveShadow />;

const texs = new Map<string, THREE.CanvasTexture>();
export function tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, rep?: [number, number]) {
  let t = texs.get(key);
  if (!t) { const c = document.createElement("canvas"); c.width = w; c.height = h; let s = 11; draw(c.getContext("2d")!, () => ((s = (s * 16807) % 2147483647) / 2147483647)); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } texs.set(key, t); }
  return t;
}
const tmats = new Map<string, THREE.Material>();
export function toonTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, o: { rep?: [number, number]; glow?: number; basic?: boolean; alpha?: boolean } = {}) {
  let m = tmats.get(key);
  if (!m) { const map = tex(key, w, h, draw, o.rep); grad ??= ramp("cel"); m = o.basic ? new THREE.MeshBasicMaterial({ map, transparent: o.alpha, side: THREE.DoubleSide, depthWrite: !o.alpha }) : new THREE.MeshToonMaterial({ map, gradientMap: grad, emissive: o.glow ? "#fff" : "#000", emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow ?? 0, transparent: o.alpha, alphaTest: o.alpha ? 0.3 : 0, side: o.alpha ? THREE.DoubleSide : THREE.FrontSide }); tmats.set(key, m); }
  return m;
}
export const wood = (base: string, dark: string, rep: [number, number] = [3, 3]) => toonTex(`wood${base}${rep}`, 256, 256, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { g.globalAlpha = 0.12 + r() * 0.16; g.fillStyle = r() > 0.5 ? dark : "#fff3d8"; g.fillRect(i * 64, 0, 64, 256); g.globalAlpha = 0.25; g.strokeStyle = dark; for (let k = 0; k < 5; k++) { const x = i * 64 + 8 + r() * 48; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 10, 80, x - r() * 10, 170, x, 256); g.stroke(); } g.globalAlpha = 0.85; g.fillStyle = dark; g.fillRect(i * 64, 0, 3, 256); g.fillRect(i * 64, r() * 256, 64, 3); } g.globalAlpha = 1; }, { rep });

export const bark = (c = "#6b4a36") => toonTex(`bark${c}`, 256, 256, (g, r) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.lineCap = "round"; for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256; g.globalAlpha = 0.18 + r() * 0.3; g.strokeStyle = r() > 0.55 ? "#2b1c1c" : "#c79a72"; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r() * 8 - 4, y + 18, x + r() * 8 - 4, y + 34, x + r() * 6 - 3, y + 30 + r() * 46); g.stroke(); } g.globalAlpha = 1; });
export const rings = () => toonTex("rings", 128, 128, (g, r) => { g.fillStyle = "#c99b6d"; g.fillRect(0, 0, 128, 128); for (let i = 1; i < 11; i++) { g.strokeStyle = i % 2 ? "#8f6242" : "#e0b98a"; g.globalAlpha = 0.6; g.lineWidth = 1.5 + r() * 1.5; g.beginPath(); g.ellipse(64, 64, i * 6, i * 6 - r() * 3, r(), 0, 7); g.stroke(); } g.globalAlpha = 1; });
export const Log = ({ p, r, t = 0.17, h = 1.05 }: { p: V3; r?: V3; t?: number; h?: number }) => <group position={p} rotation={r}><Cyl t={t} h={h} n={18} m={bark()} />{[-1, 1].map((k) => <Cyl key={k} p={[0, k * (h / 2 + 0.003), 0]} t={t * 0.9} h={0.012} n={18} m={rings()} />)}</group>;

export type Inst = { p: V3; s: V3; c: string; r?: V3 };
export function Instances({ items, geo = BOX, glow = 0, book = false }: { items: Inst[]; geo?: THREE.BufferGeometry; glow?: number; book?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => { grad ??= ramp("cel"); const m = new THREE.MeshToonMaterial({ gradientMap: grad, emissive: glow ? "#ffffff" : "#000", emissiveIntensity: glow, vertexColors: book });
    if (book) { m.customProgramCacheKey = () => "book"; m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nif(color.r-color.b>.05)vColor.xyz=color.xyz;"); }; } return m; }, [glow, book]);
  useLayoutEffect(() => { const o = new THREE.Object3D(), c = new THREE.Color(), m = ref.current!; items.forEach((x, i) => { o.position.set(...x.p); o.scale.set(...x.s); o.rotation.set(...(x.r ?? [0, 0, 0])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(x.c)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }, [items]);
  return <instancedMesh key={items.length} ref={ref} args={[book ? bookUnit() : geo, mat, items.length]} castShadow receiveShadow />;
}
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const BOOKS = ["#a8302e", "#2c4c9a", "#3f7a3c", "#d9963c", "#7c4694", "#cf5a34", "#22808a", "#f2dfae", "#8a2f52", "#51305e"];
export function books(w: number, x0: number, y: number, z: number, r: () => number, h = 0.24, d = 0.16, fill = 0.92): Inst[] {
  const out: Inst[] = []; let x = x0;
  while (x < x0 + w * fill) { const t = 0.038 + r() * 0.034, hh = h * (0.68 + r() * 0.32); if (r() > 0.04) out.push({ p: [x + t / 2, y + hh / 2, z], s: [t * 0.94, hh, d * (0.8 + r() * 0.2)], c: BOOKS[Math.floor(r() * BOOKS.length)], r: [0, 0, r() > 0.96 ? 0.18 : 0] }); x += t; }
  return out;
}
export function Shelf({ p, r, w = 1.2, h = 2.1, n = 5, c = "#7a4a30", seed = 5, fill = 1 }: { p: V3; r?: V3; w?: number; h?: number; n?: number; c?: string; seed?: number; fill?: number }) {
  return <group position={p} rotation={r}><Thing id={`shelf${[w, h, n, c, seed, fill]}`} make={() => bookcase({ w, h, n, c, seed, fill, u: 1.15 })} /></group>;
}

/** لهب متحرك بمظلل ضوضاء. */
export function Fire({ p, s = 1, on = true }: { p: V3; s?: number; on?: boolean }) {
  const light = useRef<THREE.PointLight>(null), g = useRef<THREE.Group>(null), at = useRef<THREE.Group>(null), k = useRef(on ? 1 : 0), mat = useMemo(flameMaterial, []), seed = useMemo(() => Math.random() * 100, []), w = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => () => mat.dispose(), [mat]); useTouch(at, "fire", 0.6 * s, on);
  // النار تأكل حطبها مع الوقت، وتميل مع الريح، وتشتعل حين تُضاف حطبة
  useFrame(({ clock, camera }, dt) => { const t = clock.elapsedTime + seed, u = mat.uniforms, h = life.heat; k.current += ((on ? 1 : 0) - k.current) * Math.min(1, dt * 1.6); u.t.value = t; u.k.value = h * k.current; u.lean.value = life.lean; u.spark.value = life.spark; if (light.current) light.current.intensity = k.current * s * (0.55 + h * 0.6 + life.spark * 0.25) * (5.2 + Math.sin(t * 9) * 0.5 + Math.sin(t * 23.7) * 0.4 + Math.sin(t * 3.1) * 0.5); if (g.current) { g.current.visible = k.current > 0.03; g.current.getWorldPosition(w); g.current.rotation.y = Math.atan2(camera.position.x - w.x, camera.position.z - w.z); } });
  return <group ref={at} position={p}><group ref={g} renderOrder={5}><mesh material={mat} geometry={PLANE} position={[0, 0.5 * s, 0.12 * s]} scale={[1.0 * s, 1.0 * s, 1]} /><Glow p={[0, 0.42 * s, -0.05]} s={2.6 * s} c="#ff8a3c" o={on ? 0.42 : 0} /></group><pointLight ref={light} position={[0, 0.65 * s, 0.25]} color="#ff9a4a" distance={11} decay={1.7} />
    {[0, 1, 2, 3].map((i) => <Cyl key={i} p={[Math.cos(i * 1.57) * 0.1 * s, 0.06 * s, Math.sin(i * 1.57) * 0.1 * s]} r={[1.35, 0, i * 1.57 + 0.8]} t={0.045 * s} h={0.5 * s} n={7} c={on ? "#5e3420" : "#3b2a24"} />)}</group>;
}
export function Embers({ p, n = 40, spread = 0.4, h = 3, on = true, c = "#ffb35a", size = 0.03 }: { p: V3; n?: number; spread?: number; h?: number; on?: boolean; c?: string; size?: number }) {
  const ref = useRef<THREE.Points>(null);
  const [geo, seed] = useMemo(() => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), q = Array.from({ length: n }, () => [Math.random(), Math.random() * 6, 0.3 + Math.random() * 0.7]); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); return [g, q] as const; }, [n]);
  useFrame(({ clock }) => { if (!ref.current) return; ref.current.visible = on; const live = c === "#ffb35a" ? n * (0.25 + life.heat * 0.75) : n, a = geo.attributes.position as THREE.BufferAttribute, t = clock.elapsedTime; seed.forEach(([o, ph, v], i) => { const k = (o + t * 0.16 * v) % 1; if (i > live) { a.setXYZ(i, 0, -99, 0); return; } a.setXYZ(i, Math.sin(ph + t * 0.8 * v) * spread * (0.3 + k), k * h, Math.cos(ph * 2 + t * 0.6 * v) * spread * (0.3 + k)); }); a.needsUpdate = true; });
  return <points ref={ref} position={p} geometry={geo} frustumCulled={false}><pointsMaterial color={c} size={size} map={dot()} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} /></points>;
}
export const dot = () => tex("dot", 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "rgba(255,255,255,.75)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
export function Glow({ p, s = 1, c = "#ffd9a0", o = 0.5 }: { p: V3; s?: number; c?: string; o?: number }) { return <sprite position={p} scale={[s, s, 1]}><spriteMaterial map={dot()} color={c} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>; }
export function Lamp({ p, c = "#ffce85", i = 2.4, d = 5, shade = "#f3dcb0", hang = 0 }: { p: V3; c?: string; i?: number; d?: number; shade?: string; hang?: number }) {
  const { lamps } = useEnv();
  return <group position={p}>{hang > 0 && <Cyl p={[0, hang / 2 + 0.08, 0]} t={0.006} h={hang} n={5} c="#2a2230" />}<Cyl t={0.08} b={0.15} h={0.16} c={shade} glow={0.25 + lamps * 0.9} /><pointLight position={[0, -0.12, 0]} color={c} intensity={i * lamps} distance={d} decay={1.6} /><Glow p={[0, -0.05, 0]} s={0.95} c={c} o={0.45 * lamps} /></group>;
}
export function DeskLamp({ p, r }: { p: V3; r?: V3 }) { const { lamps } = useEnv(); return <group position={p} rotation={r}><Cyl p={[0, 0.012, 0]} t={0.07} h={0.024} c="#c98b3c" /><Cyl p={[0.0, 0.17, 0]} r={[0, 0, 0.12]} t={0.009} h={0.32} n={7} c="#c98b3c" /><Cyl p={[0.055, 0.34, 0]} r={[0, 0, 0.75]} t={0.035} b={0.085} h={0.1} c="#4d6a5a" glow={lamps * 0.25} /><pointLight position={[0.14, 0.27, 0.05]} color="#ffcf8a" intensity={1.5 * lamps} distance={3.2} decay={1.5} /><Glow p={[0.09, 0.29, 0]} s={0.6} o={0.42 * lamps} /></group>; }
export function Lights({ a, b, n = 12, sag = 0.3 }: { a: V3; b: V3; n?: number; sag?: number }) {
  const { lamps } = useEnv(); return <group>{Array.from({ length: n }, (_, i) => { const t = i / (n - 1), p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; return <group key={i}><Ball p={p} s={0.028} c="#ffe0a0" glow={0.3 + lamps} /><Glow p={p} s={0.26} o={0.5 * lamps} /></group>; })}</group>;
}
export function Plant({ p, s = 1, c = "#4f7d55", pot = "#b9694a", seed = 3 }: { p: V3; s?: number; c?: string; pot?: string; seed?: number }) {
  const ref = useRef<THREE.Mesh>(null), big = s >= 1.5, k = big ? s * 0.4 : s * 1.08, get = () => { const v = big ? shrub(seed, c, pot) : potted(seed, c, pot); v.crown.translate(0, -v.top, 0); made.set(`${id}t`, v.crown); made.set(`${id}b`, v.base); return v; }, id = `plant${[big, seed, c, pot]}`, top = 0.02 + (big ? 0.32 : 0.15);
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (ref.current) ref.current.rotation.z = Math.sin(t * 0.8 + seed) * 0.013 + life.wind * 0.012 * Math.sin(t * 2.4 + seed); });
  return <group position={p} scale={k}><Thing id={`${id}b`} make={() => get().base} /><Thing id={`${id}t`} make={() => get().crown} p={[0, top, 0]} inner={ref} /></group>;
}
export function Pine({ p, s = 1, snow }: { p: V3; s?: number; snow?: boolean }) { const { sky } = useEnv(); return <PinePaint p={p} s={s} snow={snow} sky={sky} />; }
export function Tree({ p, s = 1, season }: { p: V3; s?: number; season: string }) { const { sky } = useEnv(); return <TreePaint p={p} s={s} season={season} sky={sky} />; }

const THUNDER = new THREE.Vector3(3, 5, -9);
/** شخصية داخل المشهد. */
export function Actor({ spec, p, r = 0, pose, expression = "neutral", quality = "high", look = false, s = 1, still = false, talking = false, mine = false }: { spec: CharacterSpec; p: V3; r?: number; pose: Pose; expression?: Expression; quality?: "high" | "low"; look?: boolean; s?: number; still?: boolean; talking?: boolean; mine?: boolean }) {
  const host = useRef<THREE.Group>(null), c = useRef<AnimeCharacter | AnimeActor | null>(null), key = JSON.stringify(spec);
  const now = useRef({ pose, expression }); now.current = { pose, expression }; // eslint-disable-line react-hooks/refs
  useEffect(() => { let on = true; const a = spec.model === "drawn" ? new AnimeCharacter(spec, quality) : new AnimeActor(spec, quality); // القديمة تبقى حتى تجهز الجديدة، فلا تختفي الشخصية عند تغيير لون
    void (a instanceof AnimeActor ? a.ready : Promise.resolve()).then(() => { if (!on || !host.current) return; a.setPose(now.current.pose, true); a.setExpression(now.current.expression); const old = c.current; c.current = a; host.current.add(a.group); old?.dispose(); }).catch((e) => console.warn("actor", e)); return () => { on = false; if (c.current !== a) a.dispose(); }; /* المواصفات هي المفتاح */ // eslint-disable-next-line
  }, [key, quality]);
  useEffect(() => () => { c.current?.dispose(); c.current = null; }, []);
  useEffect(() => c.current?.setPose(pose), [pose]); useEffect(() => c.current?.setExpression(expression), [expression]);
  const off = useMemo(() => Math.random() * 20, []); useTouch(host, "me", 0.5, mine, 0.55);
  useFrame(({ clock, camera }, dt) => { const a = c.current; if (!a) return; // الرعد يلفت الجميع، ولمسة منك ترفع رأس شخصيتك مبتسمة
    const hi = mine && life.smile > 0.1, wow = quality === "high" && life.glance > 0.1, ex = hi ? "laugh" : wow ? "surprised" : now.current.expression; if (a.expression !== ex) a.setExpression(ex);
    a.lookTarget = look || hi ? camera.position : wow ? THUNDER : null; if (a instanceof AnimeActor) a.talking = talking; a.update(Math.min(dt, 0.1), still ? 1 : clock.elapsedTime + off); });
  return <group ref={host} position={p} rotation={[0, r, 0]} scale={s} />;
}
const crowd = new Map<number, CharacterSpec>();
export const npc = (i: number) => { if (!crowd.has(i)) { const s = randomCharacter(`npc${i}`, seeded(i * 7919 + 13)); s.style = "modern"; s.hair.extra = 0; s.accessories = s.accessories.filter((x) => !["wings", "halo", "horns", "cat-ears"].includes(x)); if (["witch", "crown", "straw"].includes(s.head.id)) s.head.id = "none"; if (["mage", "elf"].includes(s.top.id)) s.top.id = "sweater"; if (["cloak", "robe"].includes(s.outer.id)) s.outer.id = "cardigan"; crowd.set(i, s); } return crowd.get(i)!; };
/** زائر يسير ذهابًا وإيابًا. */
export function Walker({ i, a, b, speed = 0.6 }: { i: number; a: V3; b: V3; speed?: number }) {
  const g = useRef<THREE.Group>(null), A = useMemo(() => new THREE.Vector3(...a), [a]), B = useMemo(() => new THREE.Vector3(...b), [b]);
  useFrame(({ clock }) => { const L = A.distanceTo(B), t = (clock.elapsedTime * speed + i * 3) % (2 * L), f = t < L; g.current!.position.lerpVectors(A, B, f ? t / L : 2 - t / L); g.current!.rotation.y = Math.atan2((f ? 1 : -1) * (B.x - A.x), (f ? 1 : -1) * (B.z - A.z)); });
  return <group ref={g}><Actor spec={npc(i)} p={[0, 0, 0]} pose="walk" quality="low" /></group>;
}
export const Chair = ({ p, r = 0, c = "#7d5236", h = 0.45 }: { p: V3; r?: number; c?: string; h?: number }) => <group position={p} rotation={[0, r, 0]}><Box p={[0, h - 0.03, 0]} s={[0.44, 0.05, 0.42]} c={c} />{[-1, 1].map((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} p={[x * 0.19, h / 2, z * 0.18]} s={[0.04, h, 0.04]} c={c} />))}<Box p={[0, h + 0.42, -0.2]} s={[0.42, 0.14, 0.035]} c={c} />{[-1, 1].map((x) => <Box key={x} p={[x * 0.19, h + 0.24, -0.2]} s={[0.035, 0.5, 0.035]} c={c} />)}</group>;
export const Table = ({ p, s = [1.3, 0.72, 0.65], c = "#8a5a3c", r = 0 }: { p: V3; s?: V3; c?: string; r?: number }) => <group position={p} rotation={[0, r, 0]}><Box p={[0, s[1], 0]} s={[s[0], 0.05, s[2]]} m={wood(c, "#3c2720", [2, 1])} />{[-1, 1].map((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} p={[x * (s[0] / 2 - 0.05), s[1] / 2, z * (s[2] / 2 - 0.05)]} s={[0.055, s[1], 0.055]} c="#5a3b2e" />))}</group>;
export const Mug = ({ p, c = "#f2ead9" }: { p: V3; c?: string }) => <group position={p}><Cyl p={[0, 0.04, 0]} t={0.035} b={0.03} h={0.08} c={c} /><Cyl p={[0, 0.079, 0]} t={0.029} h={0.004} c="#4a2c1c" /><Steam p={[0, 0.1, 0]} /></group>;
export function Steam({ p }: { p: V3 }) { const g = useRef<THREE.Group>(null); useFrame(({ clock }) => g.current?.children.forEach((s, i) => { const k = (clock.elapsedTime * 0.3 + i / 3) % 1; s.position.set(Math.sin(k * 5 + i) * 0.015, k * 0.22, 0); s.scale.setScalar(0.05 + k * 0.1); ((s as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.2 * (1 - k); })); return <group ref={g} position={p}>{[0, 1, 2].map((i) => <sprite key={i}><spriteMaterial map={dot()} transparent depthWrite={false} opacity={0.2} /></sprite>)}</group>; }
export const OpenBook = ({ p, r = 0 }: { p: V3; r?: number }) => <Thing id="open" make={() => { const b = new Bag(); openBook(b, [0, 0, 0]); return b.done(); }} p={p} r={r} />;
export const Stack = ({ p, n = 4, seed = 2 }: { p: V3; n?: number; seed?: number }) => <Thing id={`stack${n}|${seed}`} make={() => { const b = new Bag(); bookPile(b, [0, 0, 0], n, dice(seed * 311 + 7), 0.95, 0.6); return b.done(); }} p={p} />;
/** الهرة نفسها في كل الأماكن: تتنفس وترمش وتغفو مع الهدوء، وترفع رأسها للرعد، وتخرخر إن لمستها. */
export function Cat({ p, r = 0, c = "#d98a4e", s = 1 }: { p: V3; r?: number; c?: string; s?: number; awake?: boolean }) {
  const host = useRef<THREE.Group>(null), cat = useMemo(() => buildCat(c), [c]); useEffect(() => () => cat.dispose(), [cat]);
  useLayoutEffect(() => { cat.root.traverse((o) => o.layers.set(0)); cat.detail(false); }, [cat]); useTouch(host, "cat", 0.35 * s);
  const off = useMemo(() => Math.random() * 40, []); useFrame(({ clock }) => cat.update(clock.elapsedTime + off, life));
  return <group ref={host} position={p} rotation={[0, r, 0]} scale={s * 0.86}><primitive object={cat.root} dispose={null} /></group>;
}
