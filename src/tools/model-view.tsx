"use client";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MyModel } from "@/engine/room/mine";
import { Pixels } from "@/engine/world/pixels";
import { useStore } from "@/lib/store";
export default function ModelView({ id }: { id: string }) { const px = useStore((s) => s.settings.pixelSize); return <div className="h-full min-h-[420px]"><Canvas key={id} dpr={[1, 2]} camera={{ fov: 30, position: [1.2, 1.4, 3.8] }}><hemisphereLight args={["#fff6ee", "#8f84b8", 2]} /><directionalLight position={[2, 3, 3]} intensity={2} /><Pixels size={px} dark={0} /><MyModel id={id} max={1.7} /><mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.1, 48]} /><meshStandardMaterial color="#2a3150" /></mesh><OrbitControls target={[0, 0.8, 0]} enablePan={false} /></Canvas></div>; }
