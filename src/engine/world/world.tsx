"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sound } from "../sound/engine";
import type { CharacterSpec } from "../character/spec";
import type { Pose } from "../character/poses";
import type { Expression } from "../character/face";
import { Pixels, Pulse } from "./pixels";
import { nearest } from "./touch";
import { life } from "../pixel/life";
import { placeOf } from "./places";
import { SCENES, SEATS } from "./scenes";
import { Actor, EnvCtx, type Env } from "./kit";
import { Lightning, Sky } from "./outdoors";
import { skyAt } from "./sky";
import type { WorldState } from "./types";

export type CastMember = { spec: CharacterSpec; pose: Pose; expression?: Expression; talking?: boolean };
type Props = { state: WorldState; me?: CastMember; mates?: CastMember[]; effects?: "full" | "soft" | "simple"; pixel?: number; frozen?: boolean; canvasRef?: (c: HTMLCanvasElement) => void; onSlow?: () => void; onReady?: () => void; interactive?: boolean; drift?: number; children?: React.ReactNode };

/** المشهد الحي. لا يُحمَّل من العالم إلا المكان الحالي. */
export default function World({ state, me, mates = [], effects = "full", pixel = 3, frozen, canvasRef, onSlow, onReady, interactive = true, drift = 0, children }: Props) {
  const place = placeOf(state.place), Scene = SCENES[state.place];
  const env = useMemo<Env>(() => ({ ...state, sky: skyAt(state.place === "space" ? 0 : state.hour, state.place === "space" ? "clear" : state.weather), low: effects !== "full" }), [state, effects]);
  const s = env.sky, seats = SEATS[state.place], inside = !place.outdoor, space = state.place === "space", fog = state.weather === "fog" && !space;
  const fogC = useMemo(() => s.low.clone().lerp(s.mid, 0.5), [s]);
  return <Canvas shadows={effects === "full" ? "percentage" : false} dpr={[1, 1.5]} frameloop="demand" gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }} camera={{ fov: 38, near: 0.1, far: 220, position: place.cams[state.cam]?.p ?? place.cams[0].p }} onCreated={({ gl }) => { canvasRef?.(gl.domElement); }}>
    <EnvCtx.Provider value={env}><Suspense fallback={null}>
      <fog attach="fog" args={[fogC, fog ? 2 : 24, fog ? 17 : space ? 400 : 85]} />
      <Sky /><hemisphereLight args={[s.amb, inside ? "#8a6a5c" : "#53607a", s.ambI * (inside ? 1.12 : 1.25)]} />
      <directionalLight position={[s.sunDir.x * 14, Math.max(4, s.sunDir.y * 14), inside ? -9 : -5]} color={s.sun} intensity={s.sunI} castShadow={effects === "full"} shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-5} shadow-bias={-0.0015} />
      <directionalLight position={[-2, 3.5, 6]} color={s.night > 0.5 ? "#b8b4e8" : "#fff0dc"} intensity={inside ? 0.75 + (1 - s.night) * 0.5 : 0.5 + (1 - s.night) * 1.0} />
      <First done={onReady} /><Lightning /><Pulse sky={space ? "calm" : state.weather === "storm" ? "storm" : state.weather === "rain" ? "rain" : "calm"} /><Scene key={state.place} />
      {me && <Actor mine spec={me.spec} p={seats.me.p} r={seats.me.r} pose={me.pose} expression={me.expression} quality={effects === "simple" ? "low" : "high"} />}
      {mates.slice(0, seats.mates.length).map((m, i) => <Actor key={m.spec.id + i} spec={m.spec} p={seats.mates[i].p} r={seats.mates[i].r} pose={m.pose} expression={m.expression} talking={m.talking} quality={effects === "full" ? "high" : "low"} />)}
      {children}
    </Suspense></EnvCtx.Provider>
    <Rig cams={place.cams} cam={state.cam} interactive={interactive} drift={drift} />
    <Pixels size={pixel} beat={!frozen} onSlow={onSlow} />
  </Canvas>;
}
/** يعلن أول لقطة كاملة، فتنسحب اللوحة التي غطت التحميل. */
function First({ done }: { done?: () => void }) { const n = useRef(0); useFrame(() => { if (++n.current === 3) done?.(); }); return null; }
/** كاميرا سينمائية: انتقال ناعم بين الزوايا، وتقريب بالعجلة، وميل مع المؤشر. وهي أذن المستمع أيضًا. */
function Rig({ cams, cam, interactive, drift }: { cams: { p: number[]; t: number[] }[]; cam: number; interactive: boolean; drift: number }) {
  const { camera, gl, invalidate } = useThree(), look = useRef(new THREE.Vector3(...(cams[cam] ?? cams[0]).t)), yaw = useRef(0), pitch = useRef(0), zoom = useRef(1), v = useMemo(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], []);
  useEffect(() => { yaw.current = 0; pitch.current = 0; zoom.current = 1; }, [cam, cams]);
  useEffect(() => {
    if (!interactive) return; const el = gl.domElement; let d: { x: number; y: number } | null = null, went = 0;
    const down = (e: PointerEvent) => { d = { x: e.clientX, y: e.clientY }; went = 0; }, up = (e: PointerEvent) => { if (d && went < 8) { const a = nearest(e.clientX, e.clientY, el, camera); if (a) life.act(a); } d = null; }, move = (e: PointerEvent) => { if (!d) { if (e.target === el) el.style.cursor = nearest(e.clientX, e.clientY, el, camera) ? "pointer" : ""; return; } went += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); invalidate(); yaw.current = THREE.MathUtils.clamp(yaw.current - (e.clientX - d.x) * 0.003, -0.75, 0.75); pitch.current = THREE.MathUtils.clamp(pitch.current + (e.clientY - d.y) * 0.002, -0.15, 0.4); d = { x: e.clientX, y: e.clientY }; }, wheel = (e: WheelEvent) => { e.preventDefault(); zoom.current = THREE.MathUtils.clamp(zoom.current + e.deltaY * 0.0008, 0.5, 1.12); invalidate(); };
    el.addEventListener("pointerdown", down); window.addEventListener("pointerup", up); window.addEventListener("pointermove", move); el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointerup", up); window.removeEventListener("pointermove", move); el.removeEventListener("wheel", wheel); };
  }, [gl, camera, interactive, invalidate]);
  useFrame(({ clock, pointer, size }, dt) => {
    const c = cams[cam] ?? cams[0], k = 1 - Math.exp(-Math.min(dt, 0.1) * 2.6), t = clock.elapsedTime * drift, [T, P, F] = v;
    T.set(c.t[0], c.t[1], c.t[2]); P.set(c.p[0], c.p[1], c.p[2]).sub(T);
    const portrait = size.width / size.height < 0.9 ? 1.3 : 1;
    P.multiplyScalar(zoom.current * portrait).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw.current + Math.sin(t * 0.11) * 0.035 + pointer.x * 0.03 * drift); P.y += pitch.current * P.length() + Math.sin(t * 0.17) * 0.03 - pointer.y * 0.05 * drift; P.add(T); P.y = Math.max(0.35, P.y);
    { if (camera.position.distanceToSquared(P) + look.current.distanceToSquared(T) > 4e-6) invalidate(); else { camera.position.copy(P); look.current.copy(T); } } camera.position.lerp(P, k); look.current.lerp(T, k); camera.lookAt(look.current); camera.getWorldDirection(F); sound.setListener(camera.position, F);
  });
  return null;
}
