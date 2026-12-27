"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Actor } from "../world/kit";
import type { Expression } from "./face";
import type { Pose } from "./poses";
import type { CharacterSpec } from "./spec";
import { SEATED } from "./poses";
/** منصة عرض الشخصية: دوران حر، والكاميرا تقترب من الجزء الذي يُحرَّر. */
export default function CharacterView({ spec, pose, expression, focus, simple }: { spec: CharacterSpec; pose: Pose; expression: Expression; focus: "face" | "half" | "full"; simple?: boolean }) {
  const px = spec.style === "pixel", manga = spec.style === "manga";
  return <div className="absolute inset-0"><Canvas key={px ? "p" : "n"} dpr={px ? 0.2 : simple ? 1 : [1, 2]} shadows={simple ? false : "percentage"} gl={{ antialias: !px, alpha: true, toneMapping: THREE.NoToneMapping }} camera={{ fov: 24, position: [0.6, 1.2, 4.4] }} style={{ filter: manga ? "grayscale(1) contrast(1.75) brightness(1.08)" : px ? "contrast(1.1) saturate(1.2)" : undefined, imageRendering: px ? "pixelated" : undefined }} className={px ? "[&_canvas]:[image-rendering:pixelated]" : ""}>
    <hemisphereLight args={["#fff6ee", "#8f84b8", 1.25]} /><directionalLight position={[1.6, 3, 3]} intensity={1.55} color="#fff1dc" castShadow={!simple} shadow-mapSize={[1024, 1024]} shadow-camera-left={-1.5} shadow-camera-right={1.5} shadow-camera-top={2.2} shadow-camera-bottom={-0.5} shadow-bias={-0.002} /><directionalLight position={[-2.6, 2, -2.4]} intensity={1.3} color="#8B80D6" />
    <group position={[0, SEATED.has(pose) && pose !== "floor" ? 0.44 : 0, 0]}><Actor spec={spec} p={[0, 0, 0]} pose={pose} expression={expression} look={false} /></group>
    {SEATED.has(pose) && pose !== "floor" && <mesh position={[0, 0.21, -0.02]} castShadow receiveShadow><cylinderGeometry args={[0.25, 0.22, 0.42, 32]} /><meshToonMaterial color="#5a3b2e" /></mesh>}
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.05, 64]} /><meshToonMaterial color="#2a3150" /></mesh><mesh position={[0, -0.05, 0]}><cylinderGeometry args={[1.06, 1.14, 0.1, 64]} /><meshToonMaterial color="#1b2235" /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}><ringGeometry args={[0.99, 1.015, 80]} /><meshBasicMaterial color="#F5C26B" /></mesh>
    <Focus f={focus} chibi={spec.style === "chibi"} h={spec.body.height} seated={SEATED.has(pose)} /></Canvas>{manga && <div className="pointer-events-none absolute inset-0 mix-blend-multiply opacity-35 [background:radial-gradient(#000_32%,transparent_34%)_0_0/5px_5px]" />}</div>;
}
function Focus({ f, chibi, h, seated }: { f: string; chibi: boolean; h: number; seated: boolean }) {
  const ref = useRef<React.ComponentRef<typeof OrbitControls>>(null), { camera, size } = useThree(), go = useRef(1), v = useMemo(() => new THREE.Vector3(), []), last = useRef("");
  useFrame((_, dt) => {
    const c = ref.current; if (!c) return; const top = (0.93 + h * 0.14) * 1.58 * (chibi ? 0.68 : 1) - (seated ? 0.4 : 0), key = f + top + seated + (size.width > size.height); if (key !== last.current) { last.current = key; go.current = 0; }
    if (go.current > 1.4) return; go.current += dt; const y = f === "face" ? top - 0.16 : f === "half" ? top - 0.34 : top / 2 + 0.02, d = (f === "face" ? 1.5 : f === "half" ? 2.5 : 4.9 * (chibi ? 0.8 : 1)) * (size.width / size.height < 0.62 ? 1.3 : 1), k = 1 - Math.exp(-dt * 5);
    v.copy(camera.position).sub(c.target); const l = THREE.MathUtils.lerp(v.length(), d, k); c.target.y = THREE.MathUtils.lerp(c.target.y, y, k); v.y = THREE.MathUtils.lerp(v.y, 0.12 * d, k); camera.position.copy(c.target).add(v.setLength(l)); c.update();
  });
  return <OrbitControls ref={ref} enablePan={false} minDistance={0.8} maxDistance={7} maxPolarAngle={1.75} minPolarAngle={0.5} target={[0, 0.9, 0]} onStart={() => { go.current = 2; }} />;
}
