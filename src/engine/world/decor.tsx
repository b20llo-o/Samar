"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Occasion } from "@/lib/occasions";
import { Ball, Box, Cat, Cyl, Embers, Glow, toon, type V3 } from "./kit";
import type { PlaceId } from "./types";
import type { Pet } from "@/lib/store";
const SPOT: Record<PlaceId, { a: V3; b: V3; pet: V3 }> = { camp: { a: [-3.4, 2.7, -2.6], b: [3.2, 2.7, -3.4], pet: [-0.35, 0, 1.25] }, cabin: { a: [-3, 2.65, -2.1], b: [1.6, 2.65, -2.1], pet: [0.75, 0.03, 0.5] }, tokyo: { a: [-3.4, 2.7, -2.1], b: [3.4, 2.7, -2.1], pet: [0.95, 0, 0.35] }, library: { a: [-2.8, 3.4, -2.5], b: [2.8, 3.4, -2.5], pet: [0.95, 0.03, 0.4] }, train: { a: [-2.6, 2.2, -1.9], b: [2.6, 2.2, -1.9], pet: [-0.85, 0, 0.35] }, space: { a: [-2.6, 3.0, -2.1], b: [2.6, 3.0, -2.1], pet: [0.95, 0, 0.35] }, damascus: { a: [-4.6, 3.8, -3], b: [4.6, 3.8, -3], pet: [-0.95, 0, 0.4] }, coast: { a: [-3.2, 2.6, -2.1], b: [3.2, 2.6, -2.1], pet: [0.95, 0.03, 0.4] } };
/** زينة المناسبة على سلك معلق في كل مكان. */
export function Decor({ place, o }: { place: PlaceId; o: Occasion }) {
  const g = useRef<THREE.Group>(null), { a, b } = SPOT[place], n = 9, [c1, c2] = o.colors;
  useFrame(({ clock }) => g.current?.children.forEach((c, i) => { c.rotation.z = Math.sin(clock.elapsedTime * 0.9 + i) * 0.07; }));
  const wire = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] - Math.sin(t * Math.PI) * 0.35, a[2] + (b[2] - a[2]) * t); })), 40, 0.008, 4), [a, b]);
  return <group><mesh geometry={wire} material={toon("#3a3246")} /><group ref={g}>{Array.from({ length: n }, (_, i) => { const t = i / (n - 1), y = -Math.sin(t * Math.PI) * 0.35, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + y, a[2] + (b[2] - a[2]) * t], c = i % 2 ? c1 : c2, k = i % 2 || o.decor !== "lantern" ? o.decor : "crescent"; return <group key={i} position={p}>
    {k === "lantern" ? <><Cyl p={[0, -0.1, 0]} t={0.005} h={0.2} n={4} c="#c98b3c" /><Cyl p={[0, -0.24, 0]} t={0.02} b={0.09} h={0.09} n={6} c="#c98b3c" /><Cyl p={[0, -0.37, 0]} t={0.09} b={0.075} h={0.18} n={6} c={c} glow={1.1} /><Cyl p={[0, -0.48, 0]} t={0.08} b={0.04} h={0.05} n={6} c="#c98b3c" /><Glow p={[0, -0.36, 0]} s={0.8} c={c} o={0.5} /></>
    : k === "crescent" ? <><mesh position={[0, -0.25, 0]} rotation={[0, 0, -0.9]} material={toon("#F5C26B", 0.9)}><torusGeometry args={[0.11, 0.026, 8, 20, 4.1]} /></mesh><Glow p={[0, -0.25, 0]} s={0.6} o={0.35} /></>
    : k === "bunting" ? <mesh position={[0, -0.15, 0]} rotation={[0, 0, Math.PI]} material={toon(c, 0.15)}><coneGeometry args={[0.14, 0.26, 3]} /></mesh>
    : k === "book" ? <Box p={[0, -0.18, 0]} s={[0.15, 0.2, 0.04]} c={c} />
    : k === "snow" ? <>{[0, 1, 2].map((q) => <Box key={q} p={[0, -0.2, 0]} r={[0, 0, q * 1.047]} s={[0.24, 0.022, 0.022]} c="#eaf4ff" glow={0.5} />)}</>
    : <><Ball p={[0, -0.12, 0]} s={0.09} c={c} glow={0.25} /><Ball p={[0.07, -0.19, 0.02]} s={0.07} c={c2} glow={0.25} /><Ball p={[-0.07, -0.19, 0.02]} s={0.07} c={c1} glow={0.25} /></>}
  </group>; })}</group>{(o.decor === "blossom" || o.decor === "firework") && <Embers p={[0, 0.5, -2]} n={50} spread={3.6} h={3} c={c1} size={o.decor === "firework" ? 0.07 : 0.05} />}</group>;
}
export function PetModel({ kind, color, p = [0, 0, 0], r = 0, s = 1 }: { kind: string; color: string; p?: V3; r?: number; s?: number }) {
  const g = useRef<THREE.Group>(null), w = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (g.current && kind !== "cat") g.current.position.y = kind === "bird" || kind === "owl" ? Math.max(0, Math.sin(t * 1.3)) * 0.06 : Math.sin(t * 1.4) * 0.05 + 0.34; w.current?.children.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (0.35 + Math.sin(t * (kind === "bird" ? 2 : 4)) * 0.35); }); });
  if (kind === "cat") return <Cat p={p} r={r} c={color} s={s * 1.1} awake />;
  if (kind === "fox") return <group position={p} rotation={[0, r, 0]} scale={s}><Cat p={[0, 0, 0]} c={color} s={1.25} awake /><Ball p={[-0.3, 0.13, 0.08]} s={[0.17, 0.07, 0.07]} c={color} /><Ball p={[-0.45, 0.15, 0.08]} s={[0.06, 0.055, 0.055]} c="#fff" /></group>;
  const flying = kind === "dragon" || kind === "phoenix";
  return <group position={p} rotation={[0, r, 0]} scale={s}><group ref={g}><Ball p={[0, 0.15, 0]} s={[0.105, 0.13, 0.1]} c={color} /><Ball p={[0, 0.31, 0.03]} s={0.088} c={color} /><Ball p={[0, 0.13, 0.05]} s={[0.075, 0.095, 0.07]} c="#fff3dc" />{[-1, 1].map((k) => <group key={k}><Ball p={[k * 0.036, 0.325, 0.108]} s={kind === "owl" ? 0.03 : 0.017} c={kind === "owl" ? "#ffe7a0" : "#1d1720"} />{kind === "owl" && <Ball p={[k * 0.036, 0.325, 0.133]} s={0.014} c="#1d1720" />}{(kind === "owl" || kind === "dragon") && <Cyl p={[k * 0.05, 0.4, 0]} r={[0, 0, -k * 0.35]} t={0.002} b={0.022} h={0.08} n={5} c={kind === "dragon" ? "#F5C26B" : color} />}</group>)}<Cyl p={[0, 0.3, 0.125]} r={[1.57, 0, 0]} t={0.002} b={0.018} h={0.05} n={5} c="#f0953a" /><group ref={w}>{[-1, 1].map((k) => <group key={k} position={[k * 0.09, 0.2, -0.02]}><Ball p={[k * (flying ? 0.14 : 0.03), 0, 0]} s={flying ? [0.17, 0.02, 0.08] : [0.03, 0.09, 0.07]} c={color} glow={kind === "phoenix" ? 0.6 : 0} /></group>)}</group><Ball p={[0, 0.08, -0.12]} s={[0.04, 0.03, 0.1]} c={color} /></group>{kind === "phoenix" && <><Embers p={[0, 0.3, 0]} n={14} spread={0.2} h={0.6} /><Glow p={[0, 0.5, 0]} s={0.9} c="#ff9a4a" /></>}</group>;
}
export const ScenePet = ({ place, pet }: { place: PlaceId; pet: Pet }) => <PetModel kind={pet.kind} color={pet.color} p={SPOT[place].pet} r={0.4} s={0.9} />;
