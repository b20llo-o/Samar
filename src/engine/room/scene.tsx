"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { CharacterSpec } from "../character/spec";
import type { Expression } from "../character/face";
import type { Pose } from "../character/poses";
import { Actor, Box, EnvCtx, type Env, type V3 } from "../world/kit";
import { PetModel } from "../world/decor";
import { skyAt } from "../world/sky";
import type { WorldState } from "../world/types";
import type { Pet } from "@/lib/store";
import { collides, FLOORS, furn, WALLS, type Live } from "./catalog";
import type { PlacedItem, RoomState } from "./types";
export type Guest = { id: string; spec: CharacterSpec; pose: Pose; expression: Expression };
type Props = { room: RoomState; floor: number; all: boolean; world: WorldState; live: Live; edit: boolean; sel: string | null; onSel: (id: string | null) => void; onMove: (id: string, p: Partial<PlacedItem>, done: boolean) => void; onAct: (i: PlacedItem) => void; guests: Guest[]; pet?: Pet; effects: "full" | "soft" | "simple"; canvasRef?: (c: HTMLCanvasElement) => void };
const H = 3;
export default function RoomScene(p: Props) {
  const { room, floor, all, world, effects } = p, env = useMemo<Env>(() => ({ ...world, sky: skyAt(world.hour, world.weather), low: effects !== "full" }), [world, effects]), s = env.sky, drag = useRef<string | null>(null), h = room.size / 2;
  return <Canvas shadows={effects === "full" ? "percentage" : false} dpr={effects === "simple" ? 0.85 : [1, 1.75]} gl={{ antialias: effects !== "simple", preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping }} camera={{ fov: 32, position: [room.size * 1.05, room.size * 0.85 + 1, room.size * 1.35], near: 0.1, far: 150 }} onCreated={({ gl }) => p.canvasRef?.(gl.domElement)} onPointerMissed={() => p.onSel(null)}>
    <EnvCtx.Provider value={env}><hemisphereLight args={[s.amb, "#8a6a5c", s.ambI * 1.15]} /><directionalLight position={[h + 3, 8, h + 4]} color={s.night > 0.5 ? "#c4b8ea" : s.sun} intensity={0.9 + (1 - s.night) * 0.9} castShadow={effects === "full"} shadow-mapSize={[2048, 2048]} shadow-camera-left={-h * 1.7} shadow-camera-right={h * 1.7} shadow-camera-top={h * 1.9} shadow-camera-bottom={-h * 1.7} shadow-bias={-0.0015} />
      <pointLight position={[0, (all ? 0 : 0) + 2.6, 0]} color="#ffcf8a" intensity={world.lamps * (0.6 + s.night * 1.6) * (room.size / 3)} distance={room.size * 1.9} decay={1.2} />
      {Array.from({ length: room.floors }, (_, f) => (all || f === floor) && <group key={f} position={[0, all ? f * (H + 0.16) : 0, 0]}><Storey {...p} f={f} drag={drag} active={!all && p.edit} /></group>)}
      {!all && <Drag {...p} drag={drag} />}</EnvCtx.Provider>
    <View size={room.size} all={all} floors={room.floors} drag={drag} />
    {effects === "full" && <EffectComposer multisampling={4}><Bloom mipmapBlur intensity={0.45} luminanceThreshold={0.86} luminanceSmoothing={0.2} /><Vignette offset={0.3} darkness={0.45} /></EffectComposer>}
  </Canvas>;
}
function View({ size, all, floors, drag }: { size: number; all: boolean; floors: number; drag: React.RefObject<string | null> }) {
  const c = useRef<React.ComponentRef<typeof OrbitControls>>(null), { camera, size: vp } = useThree(), key = `${size}${all}${floors}${vp.width > vp.height}`;
  useEffect(() => { const k = (all ? 1 + floors * 0.2 : 1) * (vp.width / vp.height < 0.9 ? 1.65 : 1), y = all ? (floors * H) / 2 : 0.9; camera.position.set(size * 1.0 * k, y + size * 0.78 * k + 0.6, size * 1.32 * k); c.current?.target.set(0, y, 0); c.current?.update(); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(() => { if (c.current) c.current.enabled = !drag.current; });
  return <OrbitControls ref={c} enablePan={false} minDistance={3} maxDistance={size * 4} maxPolarAngle={1.5} minAzimuthAngle={-0.15} maxAzimuthAngle={Math.PI / 2 + 0.15} />;
}
function Storey({ room, f, live, edit, sel, onSel, onAct, guests, pet, drag, active }: Props & { f: number; drag: React.RefObject<string | null>; active: boolean }) {
  const h = room.size / 2, fm = useMemo(() => (FLOORS.find((x) => x.id === room.floorMat) ?? FLOORS[0]).m(), [room.floorMat]), wm = useMemo(() => (WALLS.find((x) => x.id === room.wallMat) ?? WALLS[0]).m(), [room.wallMat]), items = room.items.filter((i) => i.floor === f), seats = items.filter((i) => furn(i.kind)?.seat), desks = items.filter((i) => furn(i.kind)?.cat === "desk");
  // أقرب كرسي إلى مكتب هو مكان المستخدم
  const order = [...seats].sort((a, b) => Math.min(9, ...desks.map((d) => Math.hypot(d.x - a.x, d.z - a.z))) - Math.min(9, ...desks.map((d) => Math.hypot(d.x - b.x, d.z - b.z))));
  return <group><mesh rotation={[-Math.PI / 2, 0, 0]} material={fm} receiveShadow><planeGeometry args={[room.size, room.size]} /></mesh><Box p={[0, -0.09, 0]} s={[room.size + 0.24, 0.16, room.size + 0.24]} c="#3c2b26" />
    <mesh position={[0, H / 2, -h]} material={wm} receiveShadow><planeGeometry args={[room.size, H]} /></mesh><mesh position={[-h, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={wm} receiveShadow><planeGeometry args={[room.size, H]} /></mesh>
    <Box p={[0, H / 2, -h - 0.07]} s={[room.size + 0.24, H, 0.12]} c="#4a372f" /><Box p={[-h - 0.07, H / 2, 0]} s={[0.12, H, room.size + 0.24]} c="#4a372f" /><Box p={[0, 0.06, -h + 0.02]} s={[room.size, 0.12, 0.04]} c="#fbf6ea" /><Box p={[-h + 0.02, 0.06, 0]} s={[0.04, 0.12, room.size]} c="#fbf6ea" />
    {active && <gridHelper args={[room.size, room.size * 2, "#F5C26B", "#8B80D6"]} position={[0, 0.015, 0]} material-transparent material-opacity={0.28} />}
    {items.map((i) => <Piece key={i.id} it={i} live={live} on={!live.off.has(i.id)} sel={sel === i.id} bad={edit && sel === i.id && collides(i, items)} edit={active} down={() => { onSel(i.id); drag.current = i.id; }} act={() => onAct(i)} />)}
    {f === 0 && guests.map((g, k) => { const st = order[k], d = st && furn(st.kind)!; const low = d && d.seat! < 0.3, p: V3 = st ? [st.x, low ? d.seat! - 0.02 : d.seat!, st.z] : [-h * 0.3 + (k % 5) * 0.7, 0, h * 0.55 - Math.floor(k / 5) * 0.8], pose: Pose = !st ? "stand" : low ? "floor" : g.pose; return <Actor key={g.id} spec={g.spec} p={p} r={st ? (st.rot * Math.PI) / 2 : 0.6} pose={pose} expression={g.expression} quality={k ? "low" : "high"} />; })}
    {f === 0 && pet && <PetModel kind={pet.kind} color={pet.color} p={[h * 0.42, 0, h * 0.62]} r={0.7} />}</group>;
}
function Piece({ it, live, on, sel, bad, edit, down, act }: { it: PlacedItem; live: Live; on: boolean; sel: boolean; bad: boolean; edit: boolean; down: () => void; act: () => void }) {
  const d = furn(it.kind)!, [hov, setHov] = useState(false), can = edit || !!d.act; useEffect(() => { if (!hov || !can) return; document.body.style.cursor = edit ? "grab" : "pointer"; return () => { document.body.style.cursor = ""; }; }, [hov, can, edit]);
  return <group position={[it.x, d.wall ? d.y! : 0, it.z]} rotation={[0, (it.rot * Math.PI) / 2, 0]} onPointerDown={(e) => { if (!edit) return; e.stopPropagation(); down(); }} onClick={(e) => { if (edit || !d.act) return; if (e.delta > 6) return; e.stopPropagation(); act(); }} onPointerOver={(e) => { if (can) { e.stopPropagation(); setHov(true); } }} onPointerOut={() => setHov(false)}>
    {d.r({ c: it.color ?? d.c ?? "#8a5a3c", live, id: it.id, on, it })}{(sel || (hov && can && !edit)) && (d.wall ? <mesh position={[0, 0, 0.012]}><planeGeometry args={[d.w + 0.24, 0.05]} /><meshBasicMaterial color={bad ? "#ee6f6f" : "#F5C26B"} /></mesh> : <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><planeGeometry args={[d.w + 0.12, d.d + 0.12]} /><meshBasicMaterial color={bad ? "#ee6f6f" : "#F5C26B"} transparent opacity={0.45} depthWrite={false} /></mesh>)}</group>;
}
function Drag({ room, onMove, drag }: Props & { drag: React.RefObject<string | null> }) {
  const { gl, camera } = useThree();
  useEffect(() => {
    const rc = new THREE.Raycaster(), v = new THREE.Vector2(), hit = new THREE.Vector3(), h = room.size / 2, flo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), back = new THREE.Plane(new THREE.Vector3(0, 0, 1), h), left = new THREE.Plane(new THREE.Vector3(1, 0, 0), h), snap = (x: number) => Math.round(x * 8) / 8, cl = (x: number, m: number) => Math.min(Math.max(0, h - m), Math.max(-Math.max(0, h - m), x)); let last: Partial<PlacedItem> | null = null;
    const move = (e: PointerEvent) => { const it = room.items.find((i) => i.id === drag.current); if (!it) return; const d = furn(it.kind)!, r = gl.domElement.getBoundingClientRect(); v.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); rc.setFromCamera(v, camera);
      if (d.wall) { const b = rc.ray.intersectPlane(back, hit) ? hit.clone() : null, l = rc.ray.intersectPlane(left, hit) ? hit.clone() : null; if (b && b.x > -h - 0.1) last = { rot: 0, x: snap(cl(b.x, d.w / 2)), z: -h }; else if (l) last = { rot: 1, x: -h, z: snap(cl(l.z, d.w / 2)) }; }
      else if (rc.ray.intersectPlane(flo, hit)) { const [w, dp] = it.rot % 2 ? [d.d, d.w] : [d.w, d.d]; last = { x: snap(cl(hit.x, w / 2)), z: snap(cl(hit.z, dp / 2)) }; } if (last) onMove(it.id, last, false); };
    const up = () => { if (drag.current && last) onMove(drag.current, last, true); drag.current = null; last = null; };
    addEventListener("pointermove", move); addEventListener("pointerup", up); return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
  }, [gl, camera, room, onMove, drag]);
  return null;
}
