"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Actor, Box, Chair, DeskLamp, Instances, Lamp, npc, OpenBook, Plane, Shelf, toonTex, useEnv, Walker, wood, type Inst, type V3 } from "./kit";
import { Mini } from "./mini";
export type WalkBook = { id: string; title: string; color: string };
export type Section = { id: string; name: string; color: string };
export type Move = { f: number; s: number; turn: number };
const Z0 = 4, STEP = 4.6;
/** رواق المكتبة: كل قسم خزانتان متقابلتان، وفي صدره كتب المستخدم الفعلية. */
export default function Walk({ sections, books, onSection, onBook, move, label, mine }: { sections: Section[]; books: WalkBook[]; onSection: (id: string) => void; onBook: (id: string) => void; move: React.RefObject<Move>; label: string; mine: string }) {
  const L = Math.ceil(sections.length / 2) * STEP + 7, end = Z0 - L;
  return <Mini cam={[0, 1.62, Z0 + 1.6]} fov={62} label={label} inside className="h-full w-full" tags={[...sections.map((s, i) => ({ id: s.id, p: [(i % 2 ? 1 : -1) * 3.0, 3.35, Z0 - 2.4 - Math.floor(i / 2) * STEP] as V3, el: <button type="button" onClick={() => onSection(s.id)} className="pointer-events-auto rounded-xl bg-midnight/85 px-3 py-1.5 text-sm whitespace-nowrap text-moon hover:bg-amber hover:text-[#2a1a05]">{s.name}</button> })), { id: "mine", p: [0, 3.5, end + 0.5] as V3, el: <span className="rounded-xl bg-amber px-3 py-1.5 text-sm whitespace-nowrap text-[#2a1a05]">{mine}</span> }]}>
    <fog attach="fog" args={["#1a1420", 7, 26]} /><Hall L={L} sections={sections} /><Mine books={books} z={end + 0.35} onBook={onBook} /><Legs move={move} zMin={end + 1.7} zMax={Z0 + 1.6} tables={sections.filter((_, i) => i % 2 === 0).map((_, i) => Z0 - 4.7 - i * STEP)} />
  </Mini>;
}
function Hall({ L, sections }: { L: number; sections: Section[] }) {
  const { sky } = useEnv(), oak = wood("#8a5a3c", "#3c2720", [2, 1]), mid = Z0 - L / 2 + 1, rows = Math.ceil(sections.length / 2), up = useMemo<Inst[]>(() => Array.from({ length: Math.floor(L * 5) }, (_, i) => [-1, 1].map((x): Inst => ({ p: [x * 3.9, 4.35, Z0 + 2 - i * 0.2], s: [0.22, 0.24 + (i % 4) * 0.03, 0.17], c: ["#7c2f3e", "#39456b", "#4d6a5a", "#c98b3c", "#6b4a63"][(i * 7 + (x > 0 ? 2 : 0)) % 5] }))).flat(), [L]);
  return <><Plane p={[0, 0, mid]} r={[-Math.PI / 2, 0, 0]} s={[9, L + 6]} m={wood("#6b4634", "#3a251f", [5, 14])} /><Plane p={[0, 0.012, mid]} r={[-Math.PI / 2, 0, 0]} s={[1.7, L + 4]} c="#7c2f3e" /><Box p={[0, 5.4, mid]} s={[9, 0.2, L + 6]} c="#3b2c33" />{Array.from({ length: rows + 2 }, (_, i) => <Box key={i} p={[0, 5.15, Z0 + 2 - i * STEP]} s={[9, 0.35, 0.3]} c="#5a3b2e" />)}{[-1, 1].map((x) => <group key={x}><Box p={[x * 4.4, 2.7, mid]} s={[0.2, 5.4, L + 6]} c="#4d4460" /><Box p={[x * 3.75, 3.72, mid]} s={[1.1, 0.12, L + 5]} c="#8a5a3c" /><Box p={[x * 3.25, 4.55, mid]} s={[0.06, 0.06, L + 5]} c="#c98b3c" /></group>)}<Instances items={up} />
    {sections.map((s, i) => { const x = i % 2 ? 1 : -1, z = Z0 - 2.4 - Math.floor(i / 2) * STEP; return <group key={s.id}>{[-0.95, 0.95].map((d) => <Shelf key={d} p={[x * 3.85, 0, z + d]} r={[0, -x * Math.PI / 2, 0]} w={1.8} h={3} n={7} seed={i * 5 + (d > 0 ? 3 : 1)} />)}<Box p={[x * 3.6, 3.15, z]} s={[0.1, 0.24, 3.5]} c={s.color} /></group>; })}
    {Array.from({ length: rows }, (_, i) => { const z = Z0 - 4.7 - i * STEP; return <group key={i} position={[0, 0, z]}><Box p={[0, 0.72, 0]} s={[0.95, 0.06, 1.7]} m={oak} />{[-1, 1].map((k) => <Box key={k} p={[0, 0.36, k * 0.7]} s={[0.7, 0.72, 0.1]} c="#5a3b2e" />)}<DeskLamp p={[0, 0.75, 0]} /><Chair p={[-0.75, 0, 0]} r={Math.PI / 2} /><Chair p={[0.75, 0, 0.2]} r={-Math.PI / 2} /><OpenBook p={[-0.25, 0.755, 0]} r={-Math.PI / 2} />{i % 2 === 0 && <Actor spec={npc(20 + i)} p={[-0.72, 0.46, 0]} r={Math.PI / 2} pose="read" expression="focus" quality="low" />}<Lamp p={[0, 4.2, -1.8]} hang={0.9} d={7} i={2.8} /></group>; })}
    <Walker i={7} a={[-1.9, 0, 1]} b={[-1.9, 0, Z0 - L + 4]} speed={0.45} /><Walker i={11} a={[1.9, 0, Z0 - L + 5]} b={[1.9, 0, 2]} speed={0.38} /><Plane p={[0, 3.9, Z0 - L + 0.06]} s={[5, 1.6]} c={`#${sky.mid.getHexString()}`} glow={0.6} /></>;
}
/** كعب كل كتاب يحمل عنوانه الحقيقي، والضغط عليه يفتحه. */
function Mine({ books, z, onBook }: { books: WalkBook[]; z: number; onBook: (id: string) => void }) {
  const list = books.slice(0, 60); return <group position={[0, 0, z]}><Box p={[0, 1.6, -0.25]} s={[6.4, 3.2, 0.08]} c="#3c2720" />{[0.35, 1.1, 1.85, 2.6].map((y) => <Box key={y} p={[0, y - 0.03, -0.05]} s={[6.4, 0.05, 0.36]} c="#c98b3c" />)}{list.map((b, i) => { const row = Math.floor(i / 15), x = -2.95 + (i % 15) * 0.42, y = [1.1, 1.85, 0.35, 2.6][row]; return <mesh key={b.id} position={[x, y + 0.27, 0]} scale={[0.32, 0.54, 0.24]} onClick={(e) => { e.stopPropagation(); onBook(b.id); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} material={toonTex(`spine${b.id}${b.title}`, 128, 216, (g) => { g.fillStyle = b.color; g.fillRect(0, 0, 128, 216); g.strokeStyle = "#f5c26b"; g.lineWidth = 4; g.strokeRect(9, 9, 110, 198); g.fillStyle = "#fff"; g.font = "20px 'Readex Pro Variable', sans-serif"; g.textAlign = "center"; g.direction = /[\u0600-\u06ff]/.test(b.title) ? "rtl" : "ltr"; let line = "", yy = 52; for (const w of b.title.split(/\s+/)) { if (g.measureText(`${line} ${w}`).width > 98 && line) { g.fillText(line, 64, yy, 102); yy += 28; line = w; } else line = line ? `${line} ${w}` : w; if (yy > 186) break; } if (yy <= 186) g.fillText(line, 64, yy, 102); })}><boxGeometry /></mesh>; })}<Lamp p={[-1.6, 3.6, 1.2]} hang={0.5} d={5} i={3} /><Lamp p={[1.6, 3.6, 1.2]} hang={0.5} d={5} i={3} /></group>;
}
function Legs({ move, zMin, zMax, tables }: { move: React.RefObject<Move>; zMin: number; zMax: number; tables: number[] }) {
  const { camera, gl } = useThree(), yaw = useRef(0), pitch = useRef(-0.02), keys = useRef(new Set<string>()), bob = useRef(0);
  useEffect(() => {
    const el = gl.domElement, k = keys.current; el.style.touchAction = "none"; let d: { x: number; y: number } | null = null;
    const dn = (e: KeyboardEvent) => { if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return; if (/^(Arrow|Key[WASD])/.test(e.code)) { k.add(e.code); e.preventDefault(); } }, up = (e: KeyboardEvent) => k.delete(e.code), clear = () => k.clear();
    const pd = (e: PointerEvent) => { d = { x: e.clientX, y: e.clientY }; }, pm = (e: PointerEvent) => { if (!d) return; yaw.current += (e.clientX - d.x) * 0.0045; pitch.current = THREE.MathUtils.clamp(pitch.current + (e.clientY - d.y) * 0.003, -0.6, 0.6); d = { x: e.clientX, y: e.clientY }; }, pu = () => { d = null; };
    addEventListener("keydown", dn); addEventListener("keyup", up); addEventListener("blur", clear); el.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu);
    return () => { removeEventListener("keydown", dn); removeEventListener("keyup", up); removeEventListener("blur", clear); el.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); document.body.style.cursor = ""; };
  }, [gl]);
  useFrame((_, dt) => {
    const k = keys.current, h = (...c: string[]) => (c.some((x) => k.has(x)) ? 1 : 0), m = move.current, f = h("KeyW", "ArrowUp") - h("KeyS", "ArrowDown") + m.f, s = h("KeyD") - h("KeyA") + m.s, v = Math.min(dt, 0.1) * 2.6; yaw.current += (h("ArrowLeft") - h("ArrowRight") + m.turn) * Math.min(dt, 0.1) * 1.6;
    const sin = Math.sin(yaw.current), cos = Math.cos(yaw.current); let x = camera.position.x + (-sin * f + cos * s) * v, z = camera.position.z + (-cos * f - sin * s) * v; x = THREE.MathUtils.clamp(x, -2.9, 2.9); z = THREE.MathUtils.clamp(z, zMin, zMax);
    for (const t of tables) if (Math.abs(z - t) < 1.2 && Math.abs(x) < 1.25) { if (Math.abs(camera.position.x) >= 1.24) x = Math.sign(x || 1) * 1.25; else z = t + Math.sign(camera.position.z - t || 1) * 1.2; }
    if (f || s) bob.current += dt * 8; camera.position.set(x, 1.62 + Math.sin(bob.current) * 0.022, z); camera.rotation.set(pitch.current, yaw.current, 0, "YXZ");
  });
  return null;
}
