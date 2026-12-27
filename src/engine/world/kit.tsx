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
export function Instances({ items, geo = BOX, glow = 0 }: { items: Inst[]; geo?: THREE.BufferGeometry; glow?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => { grad ??= ramp("cel"); return new THREE.MeshToonMaterial({ gradientMap: grad, emissive: glow ? "#ffffff" : "#000", emissiveIntensity: glow }); }, [glow]);
  useLayoutEffect(() => { const o = new THREE.Object3D(), c = new THREE.Color(), m = ref.current!; items.forEach((x, i) => { o.position.set(...x.p); o.scale.set(...x.s); o.rotation.set(...(x.r ?? [0, 0, 0])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(x.c)); }); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }, [items]);
  return <instancedMesh key={items.length} ref={ref} args={[geo, mat, items.length]} castShadow receiveShadow />;
}
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const BOOKS = ["#7c2f3e", "#39456b", "#4d6a5a", "#b98336", "#5a4f9e", "#8a563a", "#2f6d72", "#c9b48c", "#6a2b4a", "#28324f"];
export function books(w: number, x0: number, y: number, z: number, r: () => number, h = 0.24, d = 0.16, fill = 0.92): Inst[] {
  const out: Inst[] = []; let x = x0;
  while (x < x0 + w * fill) { const t = 0.022 + r() * 0.035, hh = h * (0.68 + r() * 0.32); if (r() > 0.04) out.push({ p: [x + t / 2, y + hh / 2, z], s: [t * 0.94, hh, d * (0.8 + r() * 0.2)], c: BOOKS[Math.floor(r() * BOOKS.length)], r: [0, 0, r() > 0.96 ? 0.18 : 0] }); x += t; }
  return out;
}
export function Shelf({ p, r, w = 1.2, h = 2.1, n = 5, c = "#5a3b2e", seed = 5, fill }: { p: V3; r?: V3; w?: number; h?: number; n?: number; c?: string; seed?: number; fill?: number }) {
  const items = useMemo(() => { const q = seeded(seed), out: Inst[] = []; for (let i = 0; i < n; i++) out.push(...books(w - 0.08, -w / 2 + 0.04, 0.06 + (i * (h - 0.06)) / n, 0.02, q, ((h - 0.06) / n) * 0.82, 0.2, fill)); return out; }, [w, h, n, seed, fill]);
  return <group position={p} rotation={r}>{[-1, 1].map((k) => <Box key={k} p={[(k * w) / 2, h / 2, 0]} s={[0.05, h, 0.28]} c={c} />)}<Box p={[0, h / 2, -0.13]} s={[w, h, 0.02]} c="#3c2720" />{Array.from({ length: n + 1 }, (_, i) => <Box key={i} p={[0, 0.03 + (i * (h - 0.06)) / n, 0]} s={[w, 0.035, 0.28]} c={c} />)}<Instances items={items} /></group>;
}

/** لهب متحرك بمظلل ضوضاء. */
export function Fire({ p, s = 1, on = true }: { p: V3; s?: number; on?: boolean }) {
  const light = useRef<THREE.PointLight>(null), g = useRef<THREE.Group>(null), k = useRef(on ? 1 : 0);
  const mat = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 u;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float T(vec2 p,float o,float w,float hh){float s=n(vec2(o*7.+p.y*2.6-t*2.3,o*3.))-.5;p.x-=o*(1.-p.y*.6)+s*.5*p.y;float y=p.y/hh;float r=w*pow(max(0.,1.-y),.72)*smoothstep(-.12,.24,y+.02);r*=.82+.4*n(vec2(p.x*6.+o*9.,p.y*6.-t*4.2));return y>1.?-1.:1.-abs(p.x)/max(r,.001);}
  void main(){vec2 p=vec2(u.x*2.-1.,u.y);float g=.86+.14*sin(t*5.),f=max(T(p,0.,.42,.96*g),max(T(p,-.3,.24,.62+.1*sin(t*3.7)),T(p,.29,.26,.7+.12*sin(t*4.3+1.))));float i=max(T(p,.02,.27,.66*g),max(T(p,-.24,.13,.38),T(p,.23,.14,.44))),q=T(p,0.,.17,.38*g);float s=smoothstep(0.,.22,f)*k;vec3 c=mix(vec3(.95,.2,.04),vec3(1.,.5,.1),smoothstep(0.,.55,f));c=mix(c,vec3(1.,.76,.26),smoothstep(0.,.3,i));c=mix(c,vec3(1.,.96,.74),smoothstep(0.,.45,q));gl_FragColor=vec4(c*1.12,s*(.78+.22*(1.-p.y)));}` }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const seed = useMemo(() => Math.random() * 100, []);
  useFrame(({ clock, camera }, dt) => { const t = clock.elapsedTime + seed; k.current += ((on ? 1 : 0) - k.current) * Math.min(1, dt * 1.6); mat.uniforms.t.value = t; mat.uniforms.k.value = k.current; if (light.current) light.current.intensity = k.current * s * (5.2 + Math.sin(t * 9) * 0.5 + Math.sin(t * 23.7) * 0.4 + Math.sin(t * 3.1) * 0.5); if (g.current) { const w = g.current.getWorldPosition(new THREE.Vector3()); g.current.rotation.y = Math.atan2(camera.position.x - w.x, camera.position.z - w.z); } });
  return <group position={p}><group ref={g} renderOrder={5}><mesh material={mat} geometry={PLANE} position={[0, 0.46 * s, 0]} scale={[0.95 * s, 1.0 * s, 1]} /><mesh material={mat} geometry={PLANE} position={[0.05, 0.3 * s, 0.05]} scale={[-0.65 * s, 0.7 * s, 1]} /><Glow p={[0, 0.42 * s, -0.05]} s={2.6 * s} c="#ff8a3c" o={on ? 0.42 : 0} /></group><pointLight ref={light} position={[0, 0.65 * s, 0.25]} color="#ff9a4a" distance={11} decay={1.7} />
    {[0, 1, 2, 3].map((i) => <Cyl key={i} p={[Math.cos(i * 1.57) * 0.1 * s, 0.06 * s, Math.sin(i * 1.57) * 0.1 * s]} r={[1.35, 0, i * 1.57 + 0.8]} t={0.045 * s} h={0.5 * s} n={7} c={on ? "#5e3420" : "#3b2a24"} />)}</group>;
}
export function Embers({ p, n = 40, spread = 0.4, h = 3, on = true, c = "#ffb35a", size = 0.03 }: { p: V3; n?: number; spread?: number; h?: number; on?: boolean; c?: string; size?: number }) {
  const ref = useRef<THREE.Points>(null);
  const [geo, seed] = useMemo(() => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), q = Array.from({ length: n }, () => [Math.random(), Math.random() * 6, 0.3 + Math.random() * 0.7]); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); return [g, q] as const; }, [n]);
  useFrame(({ clock }) => { if (!ref.current) return; ref.current.visible = on; const a = geo.attributes.position as THREE.BufferAttribute, t = clock.elapsedTime; seed.forEach(([o, ph, v], i) => { const k = (o + t * 0.16 * v) % 1; a.setXYZ(i, Math.sin(ph + t * 0.8 * v) * spread * (0.3 + k), k * h, Math.cos(ph * 2 + t * 0.6 * v) * spread * (0.3 + k)); }); a.needsUpdate = true; });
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
  const ref = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (ref.current) ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + seed) * 0.02; });
  const L = useMemo(() => { const r = seeded(seed * 97); return Array.from({ length: 12 }, () => ({ a: r() * 6.28, t: 0.35 + r() * 0.75, l: 0.16 + r() * 0.16 })); }, [seed]);
  return <group position={p} scale={s}><Cyl p={[0, 0.09, 0]} t={0.11} b={0.075} h={0.18} c={pot} /><group ref={ref} position={[0, 0.18, 0]}>{L.map((x, i) => <group key={i} rotation={[0, x.a, 0]}><Ball p={[Math.sin(x.t) * x.l, Math.cos(x.t) * x.l + 0.04, 0]} r={[0, 0, -x.t + 0.1]} s={[0.035, x.l * 0.85, 0.012]} c={i % 3 ? c : "#76a765"} /></group>)}</group></group>;
}
export function Pine({ p, s = 1, snow }: { p: V3; s?: number; snow?: boolean }) { const { sky } = useEnv(); return <PinePaint p={p} s={s} snow={snow} sky={sky} />; }
export function Tree({ p, s = 1, season }: { p: V3; s?: number; season: string }) { const { sky } = useEnv(); return <TreePaint p={p} s={s} season={season} sky={sky} />; }

/** شخصية داخل المشهد. */
export function Actor({ spec, p, r = 0, pose, expression = "neutral", quality = "high", look = false, s = 1, still = false, talking = false }: { spec: CharacterSpec; p: V3; r?: number; pose: Pose; expression?: Expression; quality?: "high" | "low"; look?: boolean; s?: number; still?: boolean; talking?: boolean }) {
  const host = useRef<THREE.Group>(null), c = useRef<AnimeCharacter | AnimeActor | null>(null), key = JSON.stringify(spec);
  const now = useRef({ pose, expression }); now.current = { pose, expression }; // eslint-disable-line react-hooks/refs
  useEffect(() => { let on = true; const a = spec.model === "drawn" ? new AnimeCharacter(spec, quality) : new AnimeActor(spec, quality); // القديمة تبقى حتى تجهز الجديدة، فلا تختفي الشخصية عند تغيير لون
    void (a instanceof AnimeActor ? a.ready : Promise.resolve()).then(() => { if (!on || !host.current) return; a.setPose(now.current.pose, true); a.setExpression(now.current.expression); const old = c.current; c.current = a; host.current.add(a.group); old?.dispose(); }).catch((e) => console.warn("actor", e)); return () => { on = false; if (c.current !== a) a.dispose(); }; /* المواصفات هي المفتاح */ // eslint-disable-next-line
  }, [key, quality]);
  useEffect(() => () => { c.current?.dispose(); c.current = null; }, []);
  useEffect(() => c.current?.setPose(pose), [pose]); useEffect(() => c.current?.setExpression(expression), [expression]);
  const off = useMemo(() => Math.random() * 20, []);
  useFrame(({ clock, camera }, dt) => { const a = c.current; if (!a) return; a.lookTarget = look ? camera.position : null; if (a instanceof AnimeActor) a.talking = talking; a.update(Math.min(dt, 0.05), still ? 1 : clock.elapsedTime + off); });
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
export const OpenBook = ({ p, r = 0 }: { p: V3; r?: number }) => <group position={p} rotation={[0, r, 0]}>{[-1, 1].map((k) => <group key={k}><Box p={[k * 0.078, 0.01, 0]} r={[0, 0, k * 0.07]} s={[0.155, 0.014, 0.21]} c="#fbf6ea" />{[0, 1, 2, 3, 4].map((i) => <Box key={i} p={[k * 0.078, 0.0185 + 0.0006, -0.07 + i * 0.033]} r={[0, 0, k * 0.07]} s={[0.115, 0.001, 0.005]} c="#a9a4b8" />)}</group>)}</group>;
export const Stack = ({ p, n = 4, seed = 2 }: { p: V3; n?: number; seed?: number }) => { const r = seeded(seed * 31); return <group position={p}>{Array.from({ length: n }, (_, i) => <Box key={i} p={[0, 0.02 + i * 0.037, 0]} r={[0, (r() - 0.5) * 0.5, 0]} s={[0.2 + r() * 0.04, 0.034, 0.15]} c={BOOKS[Math.floor(r() * BOOKS.length)]} />)}</group>; };
export function Cat({ p, r = 0, c = "#d98a4e", s = 1, awake = false }: { p: V3; r?: number; c?: string; s?: number; awake?: boolean }) {
  const b = useRef<THREE.Group>(null), t = useRef<THREE.Group>(null); useFrame(({ clock }) => { const k = clock.elapsedTime; if (b.current) b.current.scale.y = 1 + Math.sin(k * 1.8) * 0.03; if (t.current) t.current.rotation.y = Math.sin(k * 0.9) * 0.35; });
  return <group position={p} rotation={[0, r, 0]} scale={s}><group ref={b}><Ball p={[0, 0.09, 0]} s={[0.17, 0.095, 0.12]} c={c} /></group><Ball p={[0.15, awake ? 0.2 : 0.09, 0.05]} s={[0.078, 0.068, 0.07]} c={c} />{[-1, 1].map((k) => <Cyl key={k} p={[0.15 + k * 0.04, (awake ? 0.2 : 0.09) + 0.075, 0.05]} t={0.002} b={0.026} h={0.05} n={4} c={c} />)}{awake && [-1, 1].map((k) => <Ball key={k} p={[0.15 + k * 0.03, 0.21, 0.115]} s={[0.012, 0.016, 0.006]} c="#2a2020" />)}<group ref={t} position={[-0.14, 0.05, 0]}><Ball p={[-0.02, 0, 0.09]} r={[0, 0.5, 0]} s={[0.03, 0.028, 0.12]} c={c} /></group></group>;
}
