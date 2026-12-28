"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { CharacterSpec } from "../character/spec";
import { Actor, Ball, Box, books, Cat, Chair, Cyl, DeskLamp, Embers, Fire, Glow, Instances, Lamp, Log, Lights, Mug, npc, OpenBook, Pine, Plane, Plant, seeded, Shelf, Stack, Table, toon, toonTex, Tree, useEnv, Walker, wood, type Inst, type V3, Thing } from "./kit";
import { wingchair } from "../pixel/things";
import { Kit, puff } from "../realm/kit";
import { Mountains, Precipitation, Water, Valley } from "./outdoors";
import { Hearth, Meadow, soil } from "./paint";
import type { PlaceId } from "./types";

export type Seat = { p: V3; r: number; h: number; pose?: "floor" | "warm" };
/** مقعد الطالب، ومقاعد الرفاق في كل مكان. */
export const SEATS: Record<PlaceId, { me: Seat; mates: Seat[] }> = {
  camp: { me: { p: [-0.98, 0.34, -0.55], r: 0.75, h: 0.34 }, mates: [{ p: [0.95, 0.34, -0.6], r: -0.72, h: 0.34 }, { p: [-1.75, 0.34, 0.65], r: 1.5, h: 0.34 }, { p: [1.8, 0.34, 0.55], r: -1.5, h: 0.34 }] },
  cabin: { me: { p: [0, 0.46, -0.85], r: 0.1, h: 0.46 }, mates: [{ p: [-1.75, 0.44, -0.55], r: 0.55, h: 0.44 }, { p: [1.25, 0.46, -0.5], r: -0.3, h: 0.46 }] },
  tokyo: { me: { p: [0, 0.46, -0.85], r: 0.1, h: 0.46 }, mates: [{ p: [1.25, 0.46, -0.75], r: -0.45, h: 0.46 }, { p: [-1.3, 0.46, -0.95], r: 0.5, h: 0.46 }] },
  library: { me: { p: [0, 0.46, -0.85], r: 0.1, h: 0.46 }, mates: [{ p: [0.95, 0.46, -0.85], r: -0.15, h: 0.46 }, { p: [-0.95, 0.46, -0.85], r: 0.2, h: 0.46 }] },
  train: { me: { p: [0, 0.46, -0.72], r: 0.1, h: 0.46 }, mates: [{ p: [0.85, 0.46, -0.72], r: -0.2, h: 0.46 }] },
  space: { me: { p: [0, 0.46, -0.85], r: 0.1, h: 0.46 }, mates: [{ p: [1.3, 0.46, -0.85], r: -0.35, h: 0.46 }] },
  damascus: { me: { p: [0, 0.46, -0.6], r: 0.1, h: 0.46 }, mates: [{ p: [1.2, 0.46, -0.5], r: -0.5, h: 0.46 }, { p: [-1.25, 0.46, -0.6], r: 0.5, h: 0.46 }] },
  coast: { me: { p: [0, 0.46, -0.85], r: 0.1, h: 0.46 }, mates: [{ p: [1.4, 0.46, -0.8], r: -0.35, h: 0.46 }] },
};
const Desk = ({ mug = "#f2ead9", w = 1.45, lamp = true, z = -0.32 }: { mug?: string; w?: number; lamp?: boolean; z?: number }) => <group position={[0, 0, z]}><Table p={[0, 0, 0]} s={[w, 0.72, 0.62]} /><OpenBook p={[0, 0.748, -0.04]} r={Math.PI + 0.1} /><Mug p={[-w * 0.3, 0.745, 0.08]} c={mug} /><Stack p={[w * 0.37, 0.745, 0.02]} n={5} />{lamp && <DeskLamp p={[-w * 0.42, 0.745, -0.17]} r={[0, -0.3, 0]} />}<Cyl p={[w * 0.18, 0.79, 0.17]} t={0.032} h={0.09} c="#8B80D6" />{[0, 1, 2].map((i) => <Cyl key={i} p={[w * 0.18 + i * 0.012 - 0.012, 0.85, 0.17]} r={[0.1 * i, 0, 0.12 * (i - 1)]} t={0.004} h={0.12} n={5} c={["#F5C26B", "#b5483f", "#4a7fa8"][i]} />)}</group>;

/** غرفة بجدار خلفي ونافذة تُفتح فعليًا. */
function Room({ w = 7.4, d = 6, h = 3.1, wall, floor, win = { w: 3.4, h: 1.9, y: 0.85, x: 0 }, side = true, frame = "#5a3b2e", panes = 3, children }: { w?: number; d?: number; h?: number; wall: THREE.Material; floor: THREE.Material; win?: { w: number; h: number; y: number; x: number }; side?: boolean; frame?: string; panes?: number; children?: React.ReactNode }) {
  const { windowOpen } = useEnv(), z = -2.5, top = h - win.y - win.h, L = win.x - win.w / 2 + w / 2, R = w / 2 - win.x - win.w / 2;
  return <group>
    <Box p={[0, -0.05, z + d / 2]} s={[w, 0.1, d]} m={floor} />
    <Box p={[win.x, win.y / 2, z]} s={[win.w, win.y, 0.14]} m={wall} /><Box p={[win.x, h - top / 2, z]} s={[win.w, top, 0.14]} m={wall} />
    <Box p={[-w / 2 + L / 2, h / 2, z]} s={[L, h, 0.14]} m={wall} /><Box p={[w / 2 - R / 2, h / 2, z]} s={[R, h, 0.14]} m={wall} />
    {side && [-1, 1].map((k) => <Box key={k} p={[(k * w) / 2, h / 2, z + d / 2]} s={[0.12, h, d]} m={wall} />)}
    <Box p={[win.x, win.y, z + 0.1]} s={[win.w + 0.24, 0.07, 0.26]} c={frame} />
    <Box p={[win.x, win.y + win.h, z + 0.03]} s={[win.w + 0.2, 0.09, 0.18]} c={frame} />{[-1, 1].map((k) => <Box key={k} p={[win.x + (k * win.w) / 2, win.y + win.h / 2, z + 0.03]} s={[0.09, win.h, 0.18]} c={frame} />)}
    {Array.from({ length: panes }, (_, i) => <Sash key={i} x={win.x - win.w / 2 + (i * win.w) / panes} y={win.y} w={win.w / panes} h={win.h} z={z} open={windowOpen && i !== Math.floor(panes / 2)} dir={i < panes / 2 ? 1 : -1} c={frame} />)}
    {children}
  </group>;
}
function Sash({ x, y, w, h, z, open, dir, c }: { x: number; y: number; w: number; h: number; z: number; open: boolean; dir: number; c: string }) {
  const g = useRef<THREE.Group>(null), px = dir > 0 ? x : x + w; useFrame((_, dt) => { if (g.current) g.current.rotation.y += ((open ? dir * 1.25 : 0) - g.current.rotation.y) * Math.min(1, dt * 3); });
  const o = (dir * w) / 2;
  return <group ref={g} position={[px, y, z + 0.02]}>{[0, 1].map((k) => <Box key={k} p={[o, k * h, 0]} s={[w, 0.05, 0.05]} c={c} />)}{[0, 1].map((k) => <Box key={k} p={[dir * k * w * 0.985 + dir * 0.012, h / 2, 0]} s={[0.05, h, 0.05]} c={c} />)}<Box p={[o, h * 0.62, 0]} s={[w, 0.028, 0.03]} c={c} /><mesh position={[o, h / 2, 0]} scale={[w, h, 1]}><planeGeometry /><meshBasicMaterial color="#cfe0ff" transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} /></mesh></group>;
}
function Curtains({ x = 0, w = 3.4, y = 2.85, h = 2.1, c = "#8B80D6" }: { x?: number; w?: number; y?: number; h?: number; c?: string }) {
  const { windowOpen } = useEnv(), refs = useRef<THREE.Mesh[]>([]); const g = useMemo(() => [0, 1].map(() => new THREE.PlaneGeometry(0.62, h, 14, 10)), [h]);
  useFrame(({ clock }) => g.forEach((q, k) => { const a = q.attributes.position, t = clock.elapsedTime; for (let i = 0; i < a.count; i++) { const px = a.getX(i), py = a.getY(i), f = 0.5 - py / h; a.setZ(i, Math.sin(px * 30) * 0.035 + (windowOpen ? Math.max(0, Math.sin(t * 0.9 + k + px * 2)) * f * 0.42 : Math.sin(t * 0.5) * 0.01 * f)); } a.needsUpdate = true; q.computeVertexNormals(); }));
  const m = useMemo(() => { const q = toon(c).clone(); q.side = THREE.DoubleSide; return q; }, [c]);
  return <group><Cyl p={[x, y, -2.32]} r={[0, 0, Math.PI / 2]} t={0.018} h={w + 0.9} n={8} c="#c98b3c" />{[-1, 1].map((k, i) => <mesh key={k} ref={(e) => { if (e) refs.current[i] = e; }} geometry={g[i]} material={m} position={[x + k * (w / 2 + 0.08), y - h / 2, -2.3]} />)}</group>;
}
const plaster = (c: string) => toonTex(`plaster${c}`, 256, 256, (g, r) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.globalAlpha = 0.018; g.fillStyle = r() > 0.5 ? "#fff" : "#000"; g.beginPath(); g.arc(r() * 256, r() * 256, 4 + r() * 22, 0, 7); g.fill(); } g.globalAlpha = 1; });
const Ground = ({ c = "#33503f", snow }: { c?: string; snow?: boolean }) => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow material={soil(snow ? "#d9e4f2" : c, 26)}><circleGeometry args={[60, 40]} /></mesh>;
/** ضفة المخيم: عشب ينتهي عند الماء بحافة متعرجة. */
const Shore = ({ c, snow }: { c: string; snow?: boolean }) => { const g = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-40, -40); s.lineTo(40, -40); for (let i = 40; i >= -40; i--) s.lineTo(i, 7.5 + Math.sin(i * 0.9) * 0.22 + Math.sin(i * 2.3 + 1) * 0.12 + Math.abs(i) * 0.03); return new THREE.ShapeGeometry(s); }, []); const m = useMemo(() => { const q = soil(snow ? "#d9e4f2" : c, 26).clone(); q.map = q.map!.clone(); q.map.repeat.set(0.22, 0.22); return q; }, [c, snow]); return <mesh geometry={g} material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow />; };
const Forest = ({ n = 26, seed = 4, snow, near = -7, far = -22, wide = 40, clear = 0 }: { n?: number; seed?: number; snow?: boolean; near?: number; far?: number; wide?: number; clear?: number }) => { const t = useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: (r() - 0.5) * wide, z: near + (far - near) * r(), s: 1.1 + r() * 1.7 })).filter((q) => Math.abs(q.x) > clear); }, [n, seed, near, far, wide, clear]); return <group>{t.map((q, i) => <Pine key={i} p={[q.x, -0.1, q.z]} s={q.s} snow={snow} />)}</group>; };

function Camp() {
  const { season, weather, fire, people, sky, low } = useEnv(), snow = season === "winter" || weather === "snow", lit = fire && weather !== "storm";
  return <group>
    <Hearth p={[0, 0.5, 0]} on={lit} /><Meadow n={5200} r0={1.25} r1={9.5} season={snow ? "winter" : season} sky={sky} low={low} skip={(x, z) => z < -7.4 || (Math.hypot(x - 3.4, z + 3.1) < 1.5) || [[-1, -0.58], [1, -0.62], [-1.85, 0.65], [1.9, 0.55], [-0.42, -0.95]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.42)} />
    <Shore c={season === "autumn" ? "#6b5a34" : "#3a6a45"} snow={snow} /><Mountains snow={snow} z={-52} w={220} /><Valley p={[0.4, 3.6, -30]} h={17} snow={snow} />
    <Forest n={30} near={-3.6} far={-6.8} wide={40} clear={8} snow={snow} />{[[-5.6, -2.6, 2], [5.9, -3.2, 2.3], [-7.4, 0.6, 2.4], [7.4, -0.2, 2]].map(([x, z, s], i) => <Pine key={i} p={[x, -0.1, z]} s={s} snow={snow} />)}
    <Fire p={[0, 0, 0]} s={1.15} on={fire && weather !== "storm"} /><Embers p={[0, 0.5, 0]} on={fire} n={46} />
    {Array.from({ length: 11 }, (_, i) => <Ball key={i} p={[Math.cos(i * 0.571) * 0.52, 0.02, Math.sin(i * 0.571) * 0.52]} s={[0.12, 0.09, 0.1]} c={i % 2 ? "#7d8291" : "#666b7c"} />)}
    {([[-1.0, -0.58, 0.8], [1.0, -0.62, -0.75], [-1.85, 0.65, 1.55], [1.9, 0.55, -1.55]] as V3[]).map(([x, z, r], i) => <Log key={i} p={[x, 0.17, z]} r={[0, r, Math.PI / 2]} />)}
    <group position={[3.4, 0, -3.1]} rotation={[0, -0.6, 0]}><Tent /></group>
    <group position={[-3.0, 0, -2.3]}><Cyl p={[0, 0.9, 0]} t={0.03} h={1.9} n={6} c="#5d4132" /><Lamp p={[0.24, 1.62, 0]} hang={0.12} i={1.5} /><Box p={[0.12, 1.82, 0]} s={[0.3, 0.03, 0.03]} c="#5d4132" /></group>
    <Stack p={[-0.42, 0, -0.95]} n={3} />
    {people > 0.65 && <Walker i={4} a={[-6, 0, -4.4]} b={[6, 0, -4.8]} speed={0.5} />}
    {season === "summer" && <Embers p={[0, 0.2, -2.5]} n={34} spread={7} h={2.2} c="#d6ff8a" size={0.055} />}
    <Precipitation box={[[-9, 0, -12], [9, 8, 5]]} />
  </group>;
}
function Tent() { const g = useMemo(() => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([-1.1, 0, 1, 0, 1.5, 1, 0, 1.5, -1, -1.1, 0, 1, 0, 1.5, -1, -1.1, 0, -1, 1.1, 0, 1, 0, 1.5, -1, 0, 1.5, 1, 1.1, 0, 1, 1.1, 0, -1, 0, 1.5, -1, -1.1, 0, 1, -0.25, 0, 1, 0, 1.5, 1, 1.1, 0, 1, 0, 1.5, 1, 0.25, 0, 1], 3)); q.computeVertexNormals(); return q; }, []); const m = useMemo(() => { const t = toon("#d98a4e").clone(); t.side = THREE.DoubleSide; return t; }, []); const { lamps } = useEnv(); return <group><mesh geometry={g} material={m} castShadow /><Box p={[0, 0.03, 0]} s={[1.9, 0.05, 1.8]} c="#8B80D6" /><pointLight position={[0, 0.7, 0.1]} intensity={1.7 * lamps} distance={3.5} color="#ffd28a" /><Glow p={[0, 0.6, 0.6]} s={1.6} o={0.35 * lamps} /></group>; }

function Cabin() {
  const { fire, season, weather, people } = useEnv(), snow = season === "winter" || weather === "snow", log = wood("#8a5f42", "#452c20", [1, 4]);
  return <group>
    <Room wall={log} floor={wood("#7d5236", "#452c20", [4, 3])} win={{ w: 2.7, h: 1.7, y: 0.95, x: -0.6 }} h={3.2}>
      {[-2.4, 0, 2.4].map((x) => <Box key={x} p={[x, 3.12, 0.4]} s={[0.17, 0.2, 5.8]} c="#4a3024" />)}<Box p={[0, 3.3, 0.5]} s={[7.4, 0.08, 6]} c="#5a3b2e" />
      <group position={[2.55, 0, -2.0]}><Box p={[0, 1.6, -0.15]} s={[1.0, 3.2, 0.6]} m={stone()} /><Box p={[0, 0.6, 0.02]} s={[1.75, 1.35, 0.75]} m={stone()} /><Box p={[0, 0.52, 0.31]} s={[1.05, 0.88, 0.2]} c="#1b1416" /><Box p={[0, 1.31, 0.08]} s={[1.95, 0.09, 0.9]} c="#4a3024" /><Fire p={[0, 0.12, 0.43]} s={0.78} on={fire} /><Embers p={[0, 0.4, 0.5]} n={14} h={0.9} spread={0.16} on={fire} /><Box p={[0, 0.02, 0.7]} s={[1.9, 0.05, 0.6]} m={stone()} /><Stack p={[-0.65, 1.36, 0.15]} n={3} seed={8} /><Plant p={[0.65, 1.35, 0.1]} s={0.65} /><Glow p={[0.2, 1.5, 0.2]} s={0.5} /><Cyl p={[0.2, 1.42, 0.2]} t={0.03} h={0.14} c="#f7f7ff" glow={0.4} /></group>
      <Shelf p={[-2.75, 0, -2.25]} w={1.25} h={2.2} seed={12} c="#5a3b2e" />
      <Cyl p={[0.5, 0.012, 0.4]} t={1.75} h={0.02} n={36} c="#7c2f3e" /><Cyl p={[0.5, 0.018, 0.4]} t={1.4} h={0.02} n={36} c="#d9cdb8" /><Cyl p={[0.5, 0.024, 0.4]} t={1.05} h={0.02} n={36} c="#7c2f3e" />
      <Desk mug="#7c2f3e" /><Chair p={[0, 0, -0.85]} /><Cat p={[1.35, 0.03, 0.6]} r={-0.5} />
      <Armchair p={[-1.75, 0, -0.57]} r={0.55} />
      <Curtains x={-0.6} w={2.7} c="#7c2f3e" h={1.95} y={2.75} /><Lights a={[-3.2, 2.85, -2.35]} b={[1.7, 2.85, -2.35]} n={16} sag={0.18} />
      <group position={[-2.05, 2.55, -2.36]}><Clock /></group><Lamp p={[0, 2.35, 0.1]} hang={0.7} i={1.6} />
      {people > 0.7 && <Actor spec={npc(6)} p={[2.4, 0, 1.3]} r={-0.6} pose="floor" quality="low" />}
    </Room>
    <group position={[0, -0.35, 0]}><Ground snow={snow} c="#4b6a4e" /><Mountains snow /><Forest n={40} near={-12} far={-26} wide={44} snow={snow} clear={1.2} /></group>
    <Precipitation box={[[-8, -0.4, -12], [8, 7, -2.8]]} />
  </group>;
}
const stone = () => toonTex("stone", 256, 256, (g, r) => { g.fillStyle = "#4b4650"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 6; y++) for (let x = -1; x < 5; x++) { g.fillStyle = ["#8d8793", "#7b7582", "#9b939d", "#6f6a78"][Math.floor(r() * 4)]; g.beginPath(); g.roundRect(x * 56 + (y % 2) * 28 + 3, y * 43 + 3, 50, 37, 11); g.fill(); } });
export const Armchair = ({ p, r = 0, c = "#4d6a5a", w = 0.9 }: { p: V3; r?: number; c?: string; w?: number }) => <Thing id={`arm${c}${w}`} make={() => wingchair(c, { w, throwOn: w < 1.2 })} p={p} r={r} />;
export function Clock({ s = 0.2 }: { s?: number }) { const h = useRef<THREE.Group>(null), m = useRef<THREE.Group>(null), q = useRef<THREE.Group>(null); useFrame(() => { const d = new Date(), M = d.getMinutes() + d.getSeconds() / 60; if (h.current) h.current.rotation.z = -((d.getHours() % 12) + M / 60) * (Math.PI / 6); if (m.current) m.current.rotation.z = -M * (Math.PI / 30); if (q.current) q.current.rotation.z = -d.getSeconds() * (Math.PI / 30); }); return <group><Cyl r={[Math.PI / 2, 0, 0]} t={s} h={0.04} n={28} c="#5a3b2e" /><Cyl p={[0, 0, 0.012]} r={[Math.PI / 2, 0, 0]} t={s * 0.87} h={0.03} n={28} c="#fbf6ea" />{Array.from({ length: 12 }, (_, i) => <Box key={i} p={[Math.sin(i * 0.5236) * s * 0.73, Math.cos(i * 0.5236) * s * 0.73, 0.03]} s={[0.011, 0.011, 0.004]} c="#1B2235" />)}<group ref={h} position={[0, 0, 0.032]}><Box p={[0, s * 0.22, 0]} s={[0.013, s * 0.45, 0.005]} c="#1B2235" /></group><group ref={m} position={[0, 0, 0.037]}><Box p={[0, s * 0.33, 0]} s={[0.009, s * 0.66, 0.005]} c="#1B2235" /></group><group ref={q} position={[0, 0, 0.041]}><Box p={[0, s * 0.33, 0]} s={[0.004, s * 0.7, 0.003]} c="#b5483f" /></group></group>; }

const tower = (i: number) => toonTex(`tower${i}`, 128, 256, (g, r) => { for (let k = 0; k < i * 40; k++) r(); g.fillStyle = ["#1c2447", "#231d45", "#182b4b", "#2b2350"][i % 4]; g.fillRect(0, 0, 128, 256); for (let y = 6; y < 250; y += 11) for (let x = 6; x < 122; x += 12) { const q = r(); if (q > 0.45) { g.fillStyle = q > 0.9 ? "#ff9ecb" : q > 0.82 ? "#8fe3ff" : "#ffdf9e"; g.globalAlpha = 0.35 + r() * 0.65; g.fillRect(x, y, 7, 6); } } g.globalAlpha = 1; }, { glow: 0.75 });
const NEON: [string, string][] = [["珈琲", "#ff7fb0"], ["本", "#59d8ff"], ["夜", "#8B80D6"], ["ラーメン", "#ffb35a"], ["学", "#8fffc4"]];
const neon = (i: number) => toonTex(`neon${i}`, 128, 256, (g) => { const [t, c] = NEON[i]; g.fillStyle = "#14122a"; g.fillRect(0, 0, 128, 256); g.strokeStyle = c; g.lineWidth = 7; g.strokeRect(9, 9, 110, 238); g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.textAlign = "center"; g.textBaseline = "middle"; const z = Math.min(74, 210 / t.length); g.font = `700 ${z}px sans-serif`; [...t].forEach((ch, k) => g.fillText(ch, 64, 128 + (k - (t.length - 1) / 2) * z * 1.06)); }, { basic: true });
function City({ y = -7 }: { y?: number }) { const B = useMemo(() => { const r = seeded(21); return Array.from({ length: 44 }, (_, i) => { const z = -9 - r() * 32; return { x: (r() - 0.5) * (26 + -z * 1.3), z, w: 2 + r() * 2.6, h: 7 + r() * 15 + -z * 0.18, m: i % 4 }; }).filter((b) => !(Math.abs(b.x) < 1.8 && b.z > -20)); }, []); return <group>{B.map((b, i) => <Box key={i} p={[b.x, y + b.h / 2, b.z]} s={[b.w, b.h, b.w]} m={tower(b.m)} />)}{([[-3.3, 1.7, -8, 0], [3.6, 2.6, -8.6, 1], [-5.6, 3.4, -10, 3], [5.6, 0.8, -8, 2], [1.7, 0.4, -11.5, 4]] as [number, number, number, number][]).map(([x, yy, z, k]) => <group key={k}><Plane p={[x, yy, z]} s={[0.95, 1.9]} m={neon(k)} /><Glow p={[x, yy, z + 0.1]} s={4} c={NEON[k][1]} o={0.28} /></group>)}<Cars y={y + 0.2} /></group>; }
function Cars({ y }: { y: number }) { const g = useRef<THREE.Group>(null); useFrame(({ clock }) => g.current?.children.forEach((c, i) => { c.position.x = (((clock.elapsedTime * (3 + (i % 3)) * (i % 2 ? 1 : -1) + i * 9) % 50) + 50) % 50 - 25; })); return <group ref={g}>{Array.from({ length: 10 }, (_, i) => <sprite key={i} position={[0, y, -13 - (i % 2) * 1.4]} scale={[1.4, 0.7, 1]}><spriteMaterial color={i % 2 ? "#ff5a5a" : "#fff0c0"} transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite>)}</group>; }
function Tokyo() {
  const { people } = useEnv(), n = Math.round(people * 5);
  const spots: [V3, number, "drink" | "read" | "type" | "listen" | "think"][] = [[[-2.75, 0.46, -1.35], 1.1, "drink"], [[2.7, 0.46, -1.45], -0.9, "read"], [[-2.9, 0.46, 0.35], 1.4, "listen"], [[2.95, 0.46, 0.2], -1.3, "type"]];
  return <group>
    <Room wall={plaster("#4c3a4e")} floor={wood("#6b4a3a", "#33211d", [4, 3])} win={{ w: 4.6, h: 2.0, y: 0.8, x: 0 }} panes={4} frame="#2b2230" h={3.2}>
      <Box p={[0, 3.25, 0.5]} s={[7.4, 0.1, 6]} c="#33262f" /><Desk mug="#F5C26B" /><Chair p={[0, 0, -0.85]} c="#4a3024" />
      {([[-1.7, -0.6], [1.75, -0.7], [0, 0.45]] as [number, number][]).map(([x, z], i) => <Lamp key={i} p={[x, 2.15, z]} hang={1} i={1.9} d={4.5} shade={["#F5C26B", "#e7a5b8", "#F5C26B"][i]} />)}
      <Lights a={[-3.6, 2.95, -2.3]} b={[3.6, 2.95, -2.3]} n={20} sag={0.25} />
      {([[-2.45, -1.2], [2.35, -1.25], [-2.45, 0.45], [2.5, 0.3]] as [number, number][]).map(([x, z], i) => <group key={i}><Cyl p={[x, 0.7, z]} t={0.36} h={0.04} n={24} c="#8a5a3c" /><Cyl p={[x, 0.35, z]} t={0.035} h={0.7} n={8} c="#2b2230" /><Mug p={[x + 0.1, 0.72, z + 0.08]} c={i % 2 ? "#e7a5b8" : "#f2ead9"} /></group>)}
      {spots.map(([p, r, pose], i) => <group key={i}><Chair p={[p[0], 0, p[2]]} r={r} c="#4a3024" />{i < n && <Actor spec={npc(20 + i)} p={p} r={r} pose={pose} quality="low" expression={i === 2 ? "happy" : "neutral"} />}</group>)}
      {n > 4 && <Walker i={27} a={[-3.1, 0, 1.6]} b={[3.1, 0, 1.6]} speed={0.45} />}
      <Plant p={[-3.2, 0, -2.05]} s={2.2} c="#3f6e52" /><Plant p={[3.25, 0, -2.05]} s={2} seed={7} c="#3f6e52" /><Plant p={[1.95, 0.84, -2.25]} s={0.7} seed={9} />
    </Room><City /><Precipitation box={[[-7, -4, -11], [7, 7, -2.8]]} /></group>;
}

const glass = () => toonTex("stained", 512, 1024, (g, r) => { g.fillStyle = "#15131f"; g.fillRect(0, 0, 512, 1024); g.save(); g.beginPath(); g.moveTo(16, 1010); g.lineTo(16, 330); g.quadraticCurveTo(30, 90, 256, 14); g.quadraticCurveTo(482, 90, 496, 330); g.lineTo(496, 1010); g.closePath(); g.clip(); const C = ["#4b7fe0", "#8B80D6", "#59b7e0", "#F5C26B", "#e0708e", "#5fc4a4", "#3a52b4"]; for (let y = 0; y < 26; y++) for (let x = 0; x < 13; x++) { g.fillStyle = C[Math.floor(r() * C.length)]; g.beginPath(); const X = x * 42 + (y % 2) * 21 - 20, Y = y * 41; g.moveTo(X + 21, Y); g.lineTo(X + 41, Y + 21); g.lineTo(X + 21, Y + 60); g.lineTo(X, Y + 21); g.fill(); } g.translate(256, 390); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * 0.5236 + k * 0.26); g.fillStyle = C[(i + k * 2) % 7]; g.beginPath(); g.ellipse(0, -(62 + k * 54), 23 + k * 5, 34, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#15131f"; g.stroke(); g.restore(); } g.fillStyle = "#ffe3a0"; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.restore(); g.strokeStyle = "#15131f"; g.lineWidth = 12; for (const x of [170, 342]) { g.beginPath(); g.moveTo(x, 610); g.lineTo(x, 1024); g.stroke(); } for (const y of [610, 760, 900]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } }, { basic: true });
function Library() {
  const { people, lamps, sky } = useEnv(), day = 1 - sky.night;
  const all = useMemo(() => { const r = seeded(77), out: Inst[] = [], fr: Inst[] = []; for (const sd of [-1, 1]) for (let bay = 0; bay < 6; bay++) for (let f = 0; f < 2; f++) for (let row = 0; row < 6; row++) { const z0 = 1.2 - bay * 2, y = f * 3.1 + 0.12 + row * 0.44; books(1.62, -0.81, y, 0, r, 0.35, 0.24).forEach((b) => out.push({ ...b, p: [sd * 3.95, b.p[1], z0 + b.p[0]], r: [0, (-sd * Math.PI) / 2, 0] })); fr.push({ p: [sd * 3.98, y - 0.03, z0], s: [0.4, 0.045, 1.72], c: "#4a3024" }); } return [out, fr]; }, []);
  const g = useRef<THREE.Group>(null); useFrame(({ clock }) => g.current?.children.forEach((c, i) => { const t = clock.elapsedTime * 0.35 + i * 1.7; c.position.y = 3.7 + (i % 4) * 0.6 + Math.sin(t) * 0.25; c.position.x = Math.sin(t * 0.5 + i) * 2.4; c.rotation.set(Math.sin(t) * 0.35, t * 0.6, Math.cos(t) * 0.3); }));
  return <group>
    <Box p={[0, -0.05, -4]} s={[9, 0.1, 15]} m={wood("#8a5a3c", "#4a2f22", [5, 8])} /><Box p={[0, 0.012, -4]} s={[1.9, 0.02, 14]} c="#7c2f3e" />{[-1, 1].map((k) => <Box key={k} p={[k * 0.88, 0.02, -4]} s={[0.06, 0.02, 14]} c="#F5C26B" />)}
    <Instances items={all[0]} book /><Instances items={all[1]} />
    {[-1, 1].map((k) => <group key={k}><Box p={[k * 4.22, 3.6, -4]} s={[0.2, 7.4, 15]} c="#3c2720" /><Box p={[k * 3.5, 3.0, -4]} s={[1.2, 0.12, 14.4]} c="#5a3b2e" />{Array.from({ length: 30 }, (_, i) => <Cyl key={i} p={[k * 2.95, 3.35, 2.8 - i * 0.48]} t={0.022} h={0.62} n={6} c="#c98b3c" />)}<Box p={[k * 2.95, 3.68, -4]} s={[0.07, 0.06, 14.4]} c="#c98b3c" />{Array.from({ length: 7 }, (_, i) => <group key={i}><Box p={[k * 3.82, 3.4, 2.2 - i * 2]} s={[0.55, 6.8, 0.24]} c="#5a3b2e" /><mesh position={[0, 5.8, 2.2 - i * 2]} rotation={[0, 0, k > 0 ? 0 : Math.PI / 2]} material={toon("#5a3b2e")}><torusGeometry args={[3.85, 0.13, 6, 14, Math.PI / 2]} /></mesh></group>)}</group>)}
    <Plane p={[0, 4.3, -11.4]} s={[4.4, 8.4]} m={glass()} /><Box p={[0, 4, -11.6]} s={[9, 11, 0.1]} c="#33241f" /><Glow p={[0, 5, -10.8]} s={13} c="#8fa5ff" o={0.16 + day * 0.24} /><pointLight position={[0, 5, -8.6]} color="#93a6ff" intensity={5 + day * 9} distance={15} decay={1.3} />
    {[-1.3, 0, 1.3].map((x, i) => <mesh key={x} position={[x * 1.3, 2.9, -7]} rotation={[0.95, 0, x * 0.1]}><planeGeometry args={[0.85, 10]} /><meshBasicMaterial color={["#93a6ff", "#ffe3a0", "#c69bf0"][i]} transparent opacity={0.05 + day * 0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
    <group ref={g}>{Array.from({ length: 8 }, (_, i) => <group key={i} position={[0, 4, -2.8 - i * 0.9]}><OpenBook p={[0, 0, 0]} /></group>)}</group>
    <Desk w={3.2} mug="#8B80D6" />{[-0.95, 0, 0.95].map((x) => <Chair key={x} p={[x, 0, -0.85]} c="#4a3024" />)}<DeskLamp p={[1.25, 0.745, -0.45]} /><Stack p={[0.62, 0.745, -0.2]} n={7} seed={5} />
    {[-3.6, -6.4, -9].map((z, i) => <group key={z}>{[-1.75, 1.75].map((x, k) => <group key={x}><Table p={[x, 0, z]} s={[1.2, 0.72, 0.6]} /><DeskLamp p={[x + 0.4, 0.745, z]} /><Chair p={[x, 0, z - 0.6]} c="#4a3024" />{people * 6 > i * 2 + k && <Actor spec={npc(40 + i * 2 + k)} p={[x, 0.46, z - 0.6]} pose={(["read", "write", "think"] as const)[(i + k) % 3]} quality="low" />}</group>)}</group>)}
    {people > 0.4 && <Walker i={33} a={[-2.5, 0, 0.6]} b={[-2.5, 0, -9]} speed={0.4} />}
    {[1.2, -2.6, -6.2].map((z) => [-1, 1].map((k) => <Lamp key={`${z}${k}`} p={[k * 2.6, 2.45, z]} hang={0.4} i={2.7} d={6} />))}<Embers p={[0, 0.6, -4]} n={60} spread={3.4} h={5} c="#ffe3a0" size={0.028} /><pointLight position={[0, 3, 2.4]} intensity={2 + lamps * 2} color="#ffd9a8" distance={8} />
  </group>;
}

function Train() {
  const { sky, season, weather } = useEnv(), g = useRef<THREE.Group>(null), car = useRef<THREE.Group>(null), W = 60;
  const items = useMemo(() => { const r = seeded(31); return Array.from({ length: 58 }, (_, i) => ({ x: r() * W, z: -6 - r() * 20, k: i % 7, s: 0.8 + r() * 0.9 })); }, []);
  useFrame(({ clock }) => { const t = clock.elapsedTime; g.current?.children.forEach((c, i) => { const q = items[i]; c.position.x = W / 2 - ((((q.x + t * 5.2) % W) + W) % W); }); if (car.current) { car.current.position.y = Math.sin(t * 7) * 0.004 + Math.sin(t * 2.3) * 0.004; car.current.rotation.z = Math.sin(t * 1.4) * 0.0025; } });
  const snow = season === "winter" || weather === "snow";
  return <group><group ref={car}>
    <Room w={6.6} h={2.55} d={4.6} wall={wood("#a86f4c", "#5a3527", [2, 1])} floor={plaster("#6b4a3a")} win={{ w: 3.7, h: 1.35, y: 0.88, x: 0 }} panes={2} frame="#c98b3c">
      <Box p={[0, 2.6, -0.2]} s={[6.6, 0.1, 4.6]} c="#e9dcc3" /><Desk w={1.3} mug="#e7a5b8" lamp={false} z={-0.18} /><Box p={[0.1, 0.24, -0.88]} s={[2.2, 0.4, 0.5]} c="#7c2f3e" /><Box p={[0.1, 0.78, -1.16]} s={[2.2, 0.8, 0.13]} c="#7c2f3e" /><Box p={[0.1, 1.2, -1.16]} s={[2.24, 0.06, 0.16]} c="#c98b3c" />
      {[-1, 1].map((k) => <group key={k}><Box p={[k * 2.55, 0.24, -1.4]} s={[0.55, 0.4, 1.6]} c="#7c2f3e" /><Box p={[k * 2.88, 0.82, -1.4]} s={[0.13, 0.9, 1.6]} c="#7c2f3e" /></group>)}
      <Box p={[0, 2.28, -2.15]} s={[5.6, 0.035, 0.5]} c="#c98b3c" />{([[-1.7, "#4a7fa8"], [-0.7, "#d98a4e"], [1.1, "#4d6a5a"], [1.9, "#8B80D6"]] as [number, string][]).map(([x, c]) => <Box key={x} p={[x, 2.42, -2.15]} s={[0.62, 0.25, 0.34]} c={c} />)}
      <Lamp p={[-1.9, 2.0, -2.2]} i={1.2} d={3.5} /><Lamp p={[1.95, 2.0, -2.2]} i={1.2} d={3.5} /><Cat p={[0.92, 0.45, -0.85]} r={0.4} c="#f2ead9" s={0.9} /><Curtains w={3.7} y={2.27} h={1.3} c="#d9cdb8" />
    </Room></group>
    <group position={[0, -0.7, 0]}><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, -24]} material={soil(snow ? "#dbe6f3" : { spring: "#8fbf77", summer: "#7fae62", autumn: "#c9a35a", winter: "#dbe6f3" }[season], 20)}><planeGeometry args={[150, 42]} /></mesh><Mountains snow={snow} z={-44} />
      <group ref={g}>{items.map((q, i) => <group key={i} position={[0, 0, q.z]}>{q.k === 0 ? <group scale={q.s}><Box p={[0, 0.7, 0]} s={[1.8, 1.4, 1.3]} c={i % 2 ? "#f2ead9" : "#e8c9a0"} /><Cyl p={[0, 1.75, 0]} r={[0, 0.785, 0]} t={0.02} b={1.5} h={0.85} n={4} c={snow ? "#eef4fb" : "#b5483f"} />{[-0.45, 0.45].map((x) => <Box key={x} p={[x, 0.75, 0.66]} s={[0.32, 0.4, 0.04]} c="#ffe0a0" glow={0.2 + sky.night} />)}</group> : q.k === 1 && i > 40 ? <group><Cyl p={[0, 2, 0]} t={0.5} b={0.6} h={4} n={10} c="#f2ead9" /><Ball p={[0, 4.2, 0]} s={[0.75, 0.85, 0.75]} c="#d9b06a" /><Cyl p={[0, 5.2, 0]} t={0.01} b={0.09} h={0.6} n={6} c="#d9b06a" /></group> : <Tree p={[0, 0, 0]} s={q.s * 1.25} season={season} />}</group>)}</group></group>
    <Precipitation box={[[-8, -1, -11], [8, 6, -2.8]]} speed={7} /></group>;
}

function Space() {
  const e = useRef<THREE.Mesh>(null), h = useRef<THREE.Group>(null);
  const earth = useMemo(() => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: "varying vec3 n,q;void main(){q=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 n,q;uniform float t;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.1+3.;a*=.5;}return s;}
  void main(){vec3 p=normalize(q);float l=smoothstep(.5,.54,fb(p*2.6+1.7));vec3 c=mix(mix(vec3(.05,.19,.46),vec3(.09,.42,.68),fb(p*4.)),mix(vec3(.2,.44,.25),vec3(.66,.55,.34),smoothstep(.4,.7,fb(p*5.))),l);c=mix(c,vec3(.95),smoothstep(.8,.95,abs(p.y)));float cl=smoothstep(.52,.72,fb(p*4.+vec3(t*.02,0.,t*.01)));c=mix(c,vec3(1.),cl*.85);vec3 s=normalize(vec3(-.55,.55,.62));float d=dot(n,s);float lit=smoothstep(-.12,.3,d);vec3 night=vec3(.02,.03,.08)+vec3(1.,.72,.3)*l*step(.72,ns(p*38.))*(1.-lit)*.9;c=mix(night,c*(.45+.7*lit),lit);float r=pow(1.-max(n.z,0.),2.6);c+=vec3(.3,.6,1.)*r*(.35+lit);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }), []);
  useFrame(({ clock }) => { earth.uniforms.t.value = clock.elapsedTime; if (e.current) e.current.rotation.y = clock.elapsedTime * 0.012; if (h.current) { h.current.position.y = 1.32 + Math.sin(clock.elapsedTime) * 0.015; h.current.rotation.y = -0.5 + Math.sin(clock.elapsedTime * 0.5) * 0.06; } });
  const wall = toon("#39415f"), pan = toon("#c9d0e2");
  const hole = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-3.7, -1.55); s.lineTo(3.7, -1.55); s.lineTo(3.7, 1.75); s.lineTo(-3.7, 1.75); const c = new THREE.Path(); c.absarc(0, 0.1, 1.36, 0, Math.PI * 2, true); s.holes.push(c); return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 40 }); }, []);
  return <group>
    <mesh geometry={hole} material={wall} position={[0, 1.55, -2.6]} /><mesh position={[0, 1.65, -2.42]} material={pan}><torusGeometry args={[1.42, 0.1, 12, 48]} /></mesh><mesh position={[0, 1.65, -2.37]} material={toon("#59d8ff", 1.6)}><torusGeometry args={[1.3, 0.018, 8, 48]} /></mesh>{Array.from({ length: 12 }, (_, i) => <Ball key={i} p={[Math.cos(i * 0.5236) * 1.42, 1.65 + Math.sin(i * 0.5236) * 1.42, -2.33]} s={0.026} c="#7d86a3" />)}
    <Box p={[0, -0.05, 0.4]} s={[7.4, 0.1, 6]} c="#2b3352" />{[-2.2, 2.2].map((x) => <Box key={x} p={[x, 0.01, 0.4]} s={[0.05, 0.02, 6]} c="#8B80D6" glow={1.7} />)}{[-1, 1].map((k) => <group key={k}><Box p={[k * 3.55, 1.6, 0.4]} r={[0, 0, k * 0.14]} s={[0.2, 3.5, 6]} m={pan} />{[-1.7, -0.5, 0.7].map((z, i) => <group key={z}><Box p={[k * 3.36, 1.75, z]} r={[0, 0, k * 0.14]} s={[0.05, 0.62, 0.9]} c={["#59d8ff", "#ff7fb0", "#8fffc4"][i]} glow={0.85} /><Box p={[k * 3.3, 0.85, z]} r={[0, 0, k * 0.14]} s={[0.12, 0.5, 0.95]} c="#4c5678" /></group>)}</group>)}<Box p={[0, 3.35, 0.4]} s={[7, 0.12, 6]} c="#39415f" /><Box p={[0, 3.26, 0]} s={[1.6, 0.05, 4]} c="#dfe8ff" glow={0.9} />
    <Table p={[0, 0, -0.32]} s={[1.9, 0.72, 0.62]} c="#aeb8d2" /><OpenBook p={[0, 0.748, -0.36]} r={Math.PI} /><Mug p={[-0.52, 0.745, -0.2]} c="#59d8ff" /><Plant p={[0.8, 0.745, -0.36]} s={0.9} pot="#59d8ff" /><Chair p={[0, 0, -0.85]} c="#7d86a3" /><Chair p={[1.3, 0, -0.85]} r={-0.35} c="#7d86a3" />
    <group ref={h} position={[1.35, 1.32, -0.2]}><mesh><planeGeometry args={[0.75, 0.48]} /><meshBasicMaterial map={holo().map} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} /></mesh></group>
    <mesh ref={e} position={[2.5, -7.4, -27]} material={earth}><sphereGeometry args={[12.5, 64, 40]} /></mesh><Glow p={[2.5, -7.4, -29]} s={36} c="#4f9dff" o={0.4} /><pointLight position={[0, 2.6, 1.6]} intensity={6} color="#dfe8ff" distance={9} /><pointLight position={[0, 1.7, -2]} intensity={2.4} color="#6fbfff" distance={6} />
  </group>;
}
const holo = () => toonTex("holo", 512, 320, (g, r) => { g.fillStyle = "rgba(60,190,255,.16)"; g.fillRect(0, 0, 512, 320); g.strokeStyle = g.fillStyle = "#8feaff"; g.lineWidth = 4; g.strokeRect(6, 6, 500, 308); for (let i = 0; i < 9; i++) g.fillRect(34, 40 + i * 28, 60 + r() * 190, 9); g.beginPath(); for (let x = 0; x < 180; x += 6) g.lineTo(300 + x, 190 + Math.sin(x / 13) * 42 * (0.5 + r() * 0.5)); g.stroke(); g.beginPath(); g.arc(390, 90, 42, 0, 7); g.stroke(); }, { basic: true, alpha: true }) as THREE.MeshBasicMaterial;

const ablaq = (rep: [number, number]) => toonTex(`ablaq${rep}`, 256, 256, (g, r) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#e9d3a9" : "#b87f56"; g.fillRect(0, i * 32, 256, 32); for (let x = 0; x < 6; x++) { g.fillStyle = `rgba(80,50,30,${0.05 + r() * 0.1})`; g.fillRect(x * 44 + (i % 2) * 22, i * 32, 42, 32); g.fillStyle = "rgba(70,45,30,.35)"; g.fillRect(x * 44 + (i % 2) * 22, i * 32, 2, 32); } g.fillStyle = "rgba(70,45,30,.35)"; g.fillRect(0, i * 32, 256, 2); } }, { rep });
const mosaic = () => toonTex("mosaic", 256, 256, (g) => { g.fillStyle = "#e8d8b8"; g.fillRect(0, 0, 256, 256); const star = (x: number, y: number, R: number, c: string) => { g.fillStyle = c; for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-R, -R, R * 2, R * 2); g.restore(); } }; for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) { star(x, y, 48, "#7a4a3a"); star(x, y, 36, "#d9b06a"); star(x, y, 22, "#2f6d72"); } g.fillStyle = "#4a3b36"; for (const [x, y] of [[128, 0], [0, 128], [256, 128], [128, 256]]) { g.save(); g.translate(x, y); g.rotate(0.785); g.fillRect(-17, -17, 34, 34); g.restore(); } }, { rep: [7, 6] });
const inlay = () => toonTex("inlay", 256, 512, (g) => { g.fillStyle = "#3f2a22"; g.fillRect(0, 0, 256, 512); g.strokeStyle = "#d9b06a"; g.lineWidth = 5; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + 32, Y = y * 64 + 32; for (const a of [0, 0.785]) { g.save(); g.translate(X, Y); g.rotate(a); g.strokeRect(-17, -17, 34, 34); g.restore(); } g.fillStyle = "#f2ead9"; g.beginPath(); g.arc(X, Y, 5, 0, 7); g.fill(); } g.strokeRect(4, 4, 248, 504); });
function Arch({ p, r = 0, w = 1.7, h = 2.9, dark = "#4a3b36", door }: { p: V3; r?: number; w?: number; h?: number; dark?: string; door?: boolean }) {
  const g = useMemo(() => { const f = (k: number) => { const s = new THREE.Shape(), W = (w / 2) * k, H = h - w * 0.62; s.moveTo(-W, 0); s.lineTo(-W, H); s.quadraticCurveTo(-W, H + w * 0.45 * k, 0, H + w * 0.72 * k); s.quadraticCurveTo(W, H + w * 0.45 * k, W, H); s.lineTo(W, 0); return s; }; const o = f(1.2); o.holes.push(new THREE.Path(f(1).getPoints(20))); return [new THREE.ExtrudeGeometry(o, { depth: 0.14, bevelEnabled: false }), new THREE.ShapeGeometry(f(1), 20)]; }, [w, h]);
  return <group position={p} rotation={[0, r, 0]}><mesh geometry={g[0]} material={toon("#f0e0c0")} castShadow /><mesh geometry={g[1]} material={toon(dark)} position={[0, 0, 0.02]} />{door && <Box p={[0, 1.05, 0.05]} s={[w * 0.92, 2.1, 0.06]} m={inlay()} />}</group>;
}
function Jasmine({ p, w = 2, h = 2.2, seed = 3 }: { p: V3; w?: number; h?: number; seed?: number }) { const it = useMemo(() => { const r = seeded(seed * 131), L: Inst[] = [], F: Inst[] = []; for (let i = 0; i < 210; i++) { const x = (r() - 0.5) * w, k = r() ** 1.7, y = -k * h * (0.35 + 0.65 * Math.abs(Math.sin(x * 4 + seed))); L.push({ p: [x, y, r() * 0.17], s: [0.07 + r() * 0.05, 0.05 + r() * 0.03, 0.02], c: ["#4f7d4a", "#6b9a58", "#3f6a45"][i % 3], r: [r(), r() * 3, r() * 3] }); if (i % 3 === 0) F.push({ p: [x + 0.03, y + 0.02, 0.15 + r() * 0.06], s: [0.034, 0.034, 0.02], c: "#ffffff", r: [0, 0, r() * 3] }); } return [L, F]; }, [w, h, seed]); return <group position={p}><Instances items={it[0]} /><Instances items={it[1]} glow={0.12} /></group>; }
function Drops() { const g = useMemo(() => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(150 * 3), 3)); return q; }, []); useFrame(({ clock }) => { const a = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 150; i++) { const k = (clock.elapsedTime * 0.85 + i / 150 * 7.3) % 1, th = i * 2.4, v = 0.32 + (i % 3) * 0.08; a.setXYZ(i, Math.cos(th) * v * k, 0.58 * k * 2 - 1.75 * k * k + 0.55, Math.sin(th) * v * k); } a.needsUpdate = true; }); return <points geometry={g} frustumCulled={false}><pointsMaterial color="#d8f0ff" size={0.028} transparent opacity={0.9} /></points>; }
/** نارنجة البيت الدمشقي: أغصان وأوراق حقيقية، وثمر في غير الشتاء. */
function orangeTree(seed: number, fruit: boolean) {
  const k = new Kit(), r = seeded(seed); for (const [x, y, z] of [[0.42, 1.95, 0.1], [-0.4, 2, 0.16], [0.02, 2.3, -0.2]] as V3[]) k.limb([[0, 1.45, 0], [x * 0.5, y - 0.25, z * 0.5], [x, y, z]], 0.05, 0.02, "#6b4a36", 0, 5, 6);
  puff(k, [0, 2.1, 0], [0.82, 0.7, 0.8], 420, 0.2, ["#24492f", "#3a6b3e", "#5f9348", "#9ab857"], r); if (fruit) for (let i = 0; i < 15; i++) { const a = r() * 6.28, e = r() * 2 - 1; k.ball([Math.sin(a) * 0.76 * Math.cos(e), 2.1 + Math.sin(e) * 0.62, Math.cos(a) * 0.76 * Math.cos(e)], [0.075, 0.075, 0.075], "#f0953a"); }
  const m = new THREE.Mesh(k.done().solid!, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; return m;
}
function Damascus() {
  const { people, season, lamps } = useEnv(), citrus = useMemo(() => [orangeTree(3, season !== "winter"), orangeTree(8, season !== "winter")], [season]);
  useEffect(() => () => citrus.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }), [citrus]);
  return <group>
    <Box p={[0, -0.05, -1.4]} s={[11, 0.1, 10]} m={mosaic()} />
    <Box p={[0, 2.6, -6.1]} s={[11, 5.4, 0.3]} m={ablaq([4, 2.4])} />{[-1, 1].map((k) => <Box key={k} p={[k * 5.3, 2.6, -1.4]} s={[0.3, 5.4, 10]} m={ablaq([4, 2.4])} />)}{[0, -1, 1].map((k) => <Box key={k} p={k ? [k * 5.25, 5.38, -1.4] : [0, 5.38, -6.05]} s={k ? [0.6, 0.18, 10] : [11, 0.18, 0.6]} c="#8a5a3c" />)}
    <Arch p={[0, 0, -5.94]} w={2.7} h={4.0} dark="#6a4a3a" /><Box p={[0, 0.25, -5.75]} s={[2.4, 0.42, 0.6]} c="#7c2f3e" />{[-0.7, 0, 0.7].map((x) => <Ball key={x} p={[x, 0.6, -5.72]} s={[0.24, 0.22, 0.1]} c={x ? "#d9b06a" : "#2f6d72"} />)}<Lamp p={[0, 2.6, -5.5]} hang={0.8} i={2.6} d={5} shade="#d9b06a" />
    <Arch p={[-3.1, 0, -5.94]} w={1.25} h={2.6} door /><Arch p={[3.1, 0, -5.94]} w={1.25} h={2.6} door />{[-3.1, 3.1].map((x) => <group key={x}><Arch p={[x, 3.05, -5.94]} w={0.95} h={1.7} dark="#ffd998" /><Glow p={[x, 3.8, -5.7]} s={1.7} o={0.35 * lamps} /></group>)}<Arch p={[-5.13, 0, -2.6]} r={1.57} w={1.5} h={2.9} door /><Arch p={[5.13, 0, -2.6]} r={-1.57} w={1.5} h={2.9} door />
    <group position={[0.2, 0, -2.75]}><Cyl p={[0, 0.27, 0]} r={[0, 0.39, 0]} t={1.22} b={1.3} h={0.54} n={8} m={ablaq([3, 0.4])} /><Cyl p={[0, 0.555, 0]} r={[0, 0.39, 0]} t={1.27} h={0.05} n={8} c="#f0e0c0" /><Cyl p={[0, 0.567, 0]} r={[0, 0.39, 0]} t={1.07} h={0.045} n={8} c="#4a9fb0" glow={0.12} /><Cyl p={[0, 0.72, 0]} t={0.07} b={0.12} h={0.35} n={10} c="#f0e0c0" /><Cyl p={[0, 0.92, 0]} t={0.33} b={0.09} h={0.12} n={16} c="#f0e0c0" /><group position={[0, 0.42, 0]}><Drops /></group>{[0, 1, 2, 3, 4].map((i) => <Ball key={i} p={[Math.cos(i * 1.3) * 0.78, 0.6, Math.sin(i * 1.3) * 0.78]} s={[0.05, 0.02, 0.05]} c={i % 2 ? "#e7a5b8" : "#fff"} />)}</group>
    {([[-3.75, -4.4], [3.85, -4.5]] as [number, number][]).map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cyl p={[0, 0.2, 0]} t={0.42} b={0.34} h={0.4} n={14} c="#b9694a" /><Cyl p={[0, 1.0, 0]} t={0.05} b={0.08} h={1.4} n={7} c="#6b4a36" /><primitive object={citrus[i]} /></group>)}
    <Jasmine p={[-1.9, 4.9, -5.85]} w={2.4} h={2.5} /><Jasmine p={[2.0, 5.0, -5.85]} w={2.2} h={2.1} seed={6} /><group rotation={[0, 1.57, 0]} position={[-5.1, 5, -0.4]}><Jasmine p={[0, 0, 0]} w={3.4} h={2.4} seed={8} /></group><group rotation={[0, -1.57, 0]} position={[5.1, 5, -0.4]}><Jasmine p={[0, 0, 0]} w={3.4} h={2.2} seed={9} /></group>
    {Array.from({ length: 7 }, (_, i) => <group key={i}><Plant p={[-4.7, 0, 1.2 - i * 0.62]} s={1.15} seed={i + 2} /><Plant p={[4.7, 0, 1.2 - i * 0.62]} s={1.05} seed={i + 12} c="#5f8f55" /></group>)}
    <Desk mug="#2f6d72" z={-0.08} /><Chair p={[0, 0, -0.6]} /><Cat p={[1.7, 0, 0.35]} r={0.5} c="#f2ead9" awake />{([[-2.4, 2.5, -3.6], [2.6, 2.5, -3.6]] as V3[]).map((p, i) => <Lamp key={i} p={p} hang={2.6} i={1.7} d={4.5} shade="#d9b06a" />)}<Lights a={[-5, 4.5, -1.5]} b={[5, 4.5, -1.5]} n={18} sag={0.7} />
    {people > 0.35 && <Walker i={51} a={[-3.6, 0, -4.2]} b={[-3.4, 0, 0.8]} speed={0.4} />}{people > 0.6 && <><Chair p={[2.7, 0, -1.6]} r={-0.8} /><Actor spec={npc(54)} p={[2.7, 0.46, -1.6]} r={-0.8} pose="drink" quality="low" /></>}
    <Precipitation box={[[-5, 0, -5.8], [5, 8, 3.4]]} /></group>;
}
function Coast() {
  const { people, season } = useEnv(), g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => g.current?.children.forEach((b, i) => { const t = clock.elapsedTime * 0.23 + i * 1.3; b.position.set(Math.sin(t) * (5 + i), 3.4 + Math.sin(t * 1.7) * 0.7 + i * 0.35, -13 - i * 1.6 + Math.cos(t) * 3); b.rotation.y = t + (Math.cos(t) > 0 ? 0 : 0); b.children.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * (0.2 + Math.sin(clock.elapsedTime * 4 + i) * 0.45); }); }));
  return <group>
    <Room wall={plaster("#e9ddc8")} floor={wood("#c49a6c", "#8a6340", [4, 3])} win={{ w: 4.4, h: 2.05, y: 0.62, x: 0 }} panes={4} frame="#f7f1e2" h={3.05}>
      <Box p={[0, 3.1, 0.5]} s={[7.4, 0.1, 6]} c="#f3e9d6" />{[-2, 0, 2].map((x) => <Box key={x} p={[x, 3.0, 0.4]} s={[0.12, 0.14, 5.8]} c="#a87a50" />)}<Desk mug="#4a7fa8" /><Chair p={[0, 0, -0.85]} c="#a87a50" /><Armchair p={[2.45, 0, -0.9]} r={-0.7} c="#4a7fa8" /><Curtains w={4.4} y={2.78} h={2.25} c="#F7F7FF" /><Shelf p={[-3.15, 0, -1.3]} r={[0, 1.57, 0]} w={1.5} h={1.5} n={3} c="#a87a50" seed={19} /><Plant p={[-2.85, 0, -2.05]} s={2} /><Plant p={[2.0, 0.66, -2.3]} s={0.7} seed={5} pot="#4a7fa8" /><Lamp p={[0.7, 2.35, 0.2]} hang={0.65} i={1.5} /><Box p={[0.3, 0.012, 0.6]} s={[2.9, 0.02, 1.8]} c="#9cc3d6" /><Box p={[0.3, 0.018, 0.6]} s={[2.6, 0.02, 1.5]} c="#F7F7FF" /><Cat p={[2.45, 0.46, -0.85]} r={0.3} c="#8d97a8" />
      {([[-1.7, 0.73], [-1.45, 0.7]] as [number, number][]).map(([x, y], i) => <mesh key={i} position={[x, y, -2.3]} rotation={[0, i, 0.4]} material={toon(i ? "#e7a5b8" : "#f2e2c4")}><coneGeometry args={[0.055, 0.13, 8]} /></mesh>)}
    </Room>
    <Water p={[0, -1.1, -38]} s={[150, 68]} c="#3f8fae" wave={0.09} /><mesh rotation={[-Math.PI / 2 + 0.09, 0, 0]} position={[0, -0.92, -5]} material={toon(season === "winter" ? "#d9d8d2" : "#e8cf9f")}><planeGeometry args={[60, 8]} /></mesh>
    {([[-7.5, -9, 2], [8.4, -11, 2.6], [10.5, -8, 1.6]] as V3[]).map(([x, z, s], i) => <Ball key={i} p={[x, -1, z]} s={[s, s * 0.8, s * 0.9]} c="#7d7480" />)}<group position={[9, 0.6, -11.4]}><Cyl p={[0, 1.5, 0]} t={0.35} b={0.52} h={3.2} n={14} c="#f7f1e2" /><Cyl p={[0, 1.6, 0]} t={0.43} b={0.46} h={0.7} n={14} c="#b5483f" /><Cyl p={[0, 3.35, 0]} t={0.28} h={0.5} n={12} c="#ffe0a0" glow={1.2} /><Cyl p={[0, 3.8, 0]} t={0.02} b={0.4} h={0.4} n={12} c="#b5483f" /><Glow p={[0, 3.35, 0]} s={3.5} /></group>
    <group ref={g}>{[0, 1, 2, 3, 4].map((i) => <group key={i}>{[-1, 1].map((k) => <group key={k}><Box p={[k * 0.22, 0, 0]} s={[0.42, 0.02, 0.12]} c="#f7f7ff" /></group>)}</group>)}</group>
    {people > 0.5 && <group position={[0, -0.88, 0]}><Walker i={62} a={[-6, 0, -5]} b={[6, 0, -5]} speed={0.7} /></group>}
    <Precipitation box={[[-9, -1, -13], [9, 7, -2.8]]} /></group>;
}
export const SCENES: Record<PlaceId, () => React.JSX.Element> = { camp: Camp, cabin: Cabin, tokyo: Tokyo, library: Library, train: Train, space: Space, damascus: Damascus, coast: Coast };
export type Cast = { spec: CharacterSpec }[];
