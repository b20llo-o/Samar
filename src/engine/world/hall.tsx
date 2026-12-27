"use client";
import { OrbitControls } from "@react-three/drei";
import type { CharacterSpec } from "../character/spec";
import type { Expression } from "../character/face";
import type { Pose } from "../character/poses";
import { Actor, Box, Chair, Cyl, DeskLamp, Embers, Fire, Lamp, Lights, OpenBook, Pine, Plane, Shelf, Stack, useEnv, wood, type V3 } from "./kit";
import { Sky } from "./outdoors";
import { Mini } from "./mini";
export type Sitter = { id: string; name: string; spec: CharacterSpec; pose: Pose; expression: Expression; me?: boolean };
export const MAX_SEATS = 20;
const TB: [number, number][] = [[-3.1, 0.6], [0, 0.6], [3.1, 0.6], [-1.65, -2.5], [1.65, -2.5]];
const HALL = [0, 1, 2, 3].flatMap((k) => TB.map(([x, z]): { p: V3; r: number } => ({ p: [x + (k % 2 ? 0.55 : -0.55), 0.46, z + (k < 2 ? -0.72 : 0.72)], r: k < 2 ? 0 : Math.PI })));
const RING = Array.from({ length: 20 }, (_, i): { p: V3; r: number } => { const inn = i < 8, n = inn ? 8 : 12, a = ((inn ? i : i - 8) / n) * Math.PI * 2 + (inn ? 0.2 : 0), R = inn ? 2 : 3.7; return { p: [Math.sin(a) * R, 0.34, -Math.cos(a) * R], r: -a }; });
/** قاعة تتسع لعشرين طالبًا، أو حلقة سمر حول نار كبيرة. */
export default function Hall({ people, camp, label, canvasRef }: { people: Sitter[]; camp?: boolean; label: string; canvasRef?: (c: HTMLCanvasElement) => void }) {
  const seats = camp ? RING : HALL;
  return <Mini cam={camp ? [0, 4.6, 9.4] : [0, 4.4, 8.6]} fov={38} label={label} tags={people.slice(0, MAX_SEATS).map((s, i) => ({ id: s.id, p: [seats[i].p[0], 1.62, seats[i].p[2]], el: <span className={s.me ? "pointer-events-none rounded-full bg-amber px-2 py-0.5 text-[11px] whitespace-nowrap text-[#2a1a05]" : "pointer-events-none rounded-full bg-midnight/80 px-2 py-0.5 text-[11px] whitespace-nowrap text-moon"}>{s.name}</span> }))} inside={!camp} canvasRef={canvasRef} className="h-[clamp(320px,58vh,640px)] w-full overflow-hidden rounded-2xl">
    {camp ? <Camp /> : <Room />}
    {people.slice(0, MAX_SEATS).map((s, i) => <Actor key={s.id} spec={s.spec} p={seats[i].p} r={seats[i].r} pose={s.pose} expression={s.expression} quality={people.length > 6 ? "low" : "high"} />)}
    <OrbitControls enablePan={false} target={[0, 0.7, camp ? 0 : -0.6]} minDistance={4} maxDistance={13} minPolarAngle={0.5} maxPolarAngle={1.42} minAzimuthAngle={camp ? -Infinity : -0.7} maxAzimuthAngle={camp ? Infinity : 0.7} />
  </Mini>;
}
function Room() { const oak = wood("#8a5a3c", "#3c2720", [2, 1]); return <><Plane p={[0, 0, 0]} r={[-Math.PI / 2, 0, 0]} s={[16, 14]} m={wood("#6b4634", "#3a251f", [8, 7])} /><Box p={[0, 2.4, -5.1]} s={[14, 4.8, 0.2]} c="#4d4460" />{[-5.4, -3.8, -2.2, 2.2, 3.8, 5.4].map((x, i) => <Shelf key={x} p={[x, 0, -4.8]} w={1.45} h={2.9} n={7} seed={i + 3} />)}<Window3 />{TB.map(([x, z], i) => <group key={i} position={[x, 0, z]}><Box p={[0, 0.72, 0]} s={[2.3, 0.06, 0.95]} m={oak} />{[-1, 1].map((a) => <Box key={a} p={[a * 0.95, 0.36, 0]} s={[0.1, 0.72, 0.7]} c="#5a3b2e" />)}{[-1, 1].map((a) => [-1, 1].map((b) => <group key={`${a}${b}`}><Chair p={[a * 0.55, 0, b * 0.78]} r={b < 0 ? 0 : Math.PI} /><OpenBook p={[a * 0.55, 0.755, b * 0.27]} r={b < 0 ? Math.PI : 0} /></group>))}<DeskLamp p={[0, 0.75, 0]} />{i % 2 === 0 && <Stack p={[1, 0.75, 0]} n={3} seed={i + 2} />}</group>)}<Lamp p={[-3, 3.6, 0]} hang={1.1} d={8} /><Lamp p={[3, 3.6, 0]} hang={1.1} d={8} /></>; }
function Window3() { const { sky } = useEnv(); return <group position={[0, 2.2, -4.97]}><Box s={[2.7, 3.2, 0.08]} p={[0, 0, 0]} c="#6d4a37" /><Plane p={[0, 0, 0.05]} s={[2.45, 2.95]} c={`#${sky.mid.getHexString()}`} glow={0.7} /><Box p={[0, 0, 0.07]} s={[0.06, 3, 0.04]} c="#6d4a37" /><Box p={[0, 0.4, 0.07]} s={[2.5, 0.06, 0.04]} c="#6d4a37" /></group>; }
function Camp() { const { season } = useEnv(); return <><Sky /><Cyl p={[0, -0.05, 0]} t={24} h={0.1} n={48} c={season === "winter" ? "#c9d6ea" : "#3f5a48"} /><Cyl p={[0, 0.005, 0]} t={4.9} h={0.02} n={48} c={season === "winter" ? "#aab6cc" : "#6a5240"} /><Fire p={[0, 0.05, 0]} s={2} /><Embers p={[0, 0.6, 0]} n={70} spread={0.8} h={5} />{RING.map((s, i) => <group key={i} position={[s.p[0], 0.16, s.p[2]]} rotation={[0, s.r, 0]}><Cyl p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} t={0.17} h={0.72} c="#6b4733" /></group>)}{Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2, R = 8.6 + (i % 4) * 1.1; return <Pine key={i} p={[Math.sin(a) * R, 0, Math.cos(a) * R]} s={1.2 + (i % 3) * 0.35} snow={season === "winter"} />; }).filter((_, i) => i > 3 && i < 23)}<Lights a={[-6, 3.6, -5]} b={[6, 3.6, -5]} n={20} sag={0.8} /></>; }
