"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { blobs } from "@/lib/store";
/** لوحة رسمها المستخدم، وتتحرك إن كانت من عدة إطارات. */
export function MyArt({ frames, fps }: { frames: string[]; fps: number }) {
  const m = useRef<THREE.MeshBasicMaterial>(null), key = frames.join("|"), [tx, setTx] = useState<THREE.Texture[]>([]);
  useEffect(() => { const l = new THREE.TextureLoader(), a = key ? key.split("|").map((f) => { const t = l.load(f); t.colorSpace = THREE.SRGBColorSpace; return t; }) : []; setTx(a); return () => a.forEach((t) => t.dispose()); }, [key]);
  useFrame(({ clock }) => { if (m.current && tx.length) { const t = tx[Math.floor(clock.elapsedTime * fps) % tx.length]; if (m.current.map !== t) { const first = !m.current.map; m.current.map = t; if (first) m.current.needsUpdate = true; } } });
  return <mesh position={[0, 0, 0.024]}><planeGeometry args={[0.94, 0.705]} /><meshBasicMaterial ref={m} color={tx.length ? "#e9e4da" : "#fbf6ea"} toneMapped={false} /></mesh>;
}
const cache = new Map<string, Promise<THREE.Object3D>>();
const load = (id: string) => { let p = cache.get(id); if (!p) { p = (async () => { const b = await blobs.get(id); if (!b) throw new Error("missing"); const { loadModel } = await import("../character/vrm"), { scene, vrm } = await loadModel(await b.arrayBuffer()); if (vrm) { const z = vrm.meta.metaVersion === "0" ? 1.2 : -1.2; vrm.humanoid.getNormalizedBoneNode("leftUpperArm")?.rotation.set(0, 0, z); vrm.humanoid.getNormalizedBoneNode("rightUpperArm")?.rotation.set(0, 0, -z); vrm.update(0); vrm.springBoneManager?.colliders.forEach((c) => c.removeFromParent()); /* مصادمات الشعر واللباس لا تُنسخ سليمة، والنموذج هنا ثابت */ } return scene; })(); p.catch(() => cache.delete(id)); cache.set(id, p); } return p; };
/** نموذج مستورد، يُصغَّر حتى يتسع له مكانه ويقف على الأرض. */
export function MyModel({ id, max = 1.55 }: { id?: string; max?: number }) {
  const [o, set] = useState<THREE.Object3D | null>(null); useEffect(() => { let on = true; if (id) void load(id).then(async (x) => { const { clone } = await import("three/examples/jsm/utils/SkeletonUtils.js"); if (on) set(clone(x)); }).catch(() => undefined); return () => { on = false; }; }, [id]);
  const f = useMemo(() => { if (!o) return null; const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min(max / Math.max(s.y, 1e-3), 1.3 / Math.max(s.x, s.z, 1e-3)); return { k, p: [-c.x * k, -b.min.y * k, -c.z * k] as [number, number, number] }; }, [o, max]);
  return o && f ? <group position={f.p} scale={f.k}><primitive object={o} /></group> : <mesh position={[0, 0.4, 0]}><boxGeometry args={[0.6, 0.8, 0.6]} /><meshToonMaterial color="#8b80d6" wireframe /></mesh>;
}
