"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { useWorld } from "@/lib/scene";
import { EnvCtx, type Env, type V3 } from "./kit";
import { Pixels, Pulse } from "./pixels";
import { skyAt } from "./sky";
export type Tag = { id: string; p: V3; el: React.ReactNode };
/** تُحرَّك الأسماء فوق اللوحة من هنا، وتبقى عناصرها في شجرة React العادية. */
function Pin({ tags, box }: { tags: Tag[]; box: React.RefObject<HTMLDivElement | null> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => { const k = box.current?.children; if (!k) return; tags.forEach((t, i) => { const e = k[i] as HTMLElement | undefined; if (!e) return; v.set(...t.p).project(camera); e.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`; e.style.visibility = v.z < 1 && Math.abs(v.x) < 1.05 ? "visible" : "hidden"; e.style.zIndex = String(Math.round((1 - v.z) * 1e4)); }); });
  return null;
}
/** لوحة ثلاثية الأبعاد صغيرة تشترك مع العالم في ساعته وإضاءته. */
export function Mini({ cam, fov = 34, className, label, children, inside, canvasRef, tags = [] }: { tags?: Tag[]; cam: V3; fov?: number; className?: string; label: string; children: React.ReactNode; inside?: boolean; canvasRef?: (c: HTMLCanvasElement) => void }) {
  const w = useWorld(), fx = useStore((s) => s.settings.effects), px = useStore((s) => s.settings.pixelSize), env = useMemo<Env>(() => ({ ...w, sky: skyAt(w.hour, "clear"), low: fx !== "full" }), [w, fx]), s = env.sky, box = useRef<HTMLDivElement>(null);
  return <div className={`relative ${className ?? ""}`} dir="ltr" role="group" aria-label={label}><Canvas shadows={fx === "full" ? "percentage" : false} dpr={[1, 2]} gl={{ antialias: false, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping }} camera={{ position: cam, fov, near: 0.1, far: 200 }} onCreated={({ gl }) => canvasRef?.(gl.domElement)}><EnvCtx.Provider value={env}><color attach="background" args={[inside ? "#1a1420" : s.mid]} /><hemisphereLight args={[s.amb, inside ? "#a07a60" : "#53607a", s.ambI * 1.3]} /><directionalLight position={[7, 12, 8]} color={s.night > 0.5 ? "#c4b8ea" : s.sun} intensity={0.8 + (1 - s.night) * 1.3} castShadow={fx === "full"} shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0015} /><Pulse sky="calm" /><Pixels size={px} />{children}<Pin tags={tags} box={box} /></EnvCtx.Provider></Canvas><div ref={box} className="pointer-events-none absolute inset-0 overflow-hidden">{tags.map((t) => <div key={t.id} className="absolute top-0 left-0" style={{ visibility: "hidden" }}>{t.el}</div>)}</div></div>;
}
