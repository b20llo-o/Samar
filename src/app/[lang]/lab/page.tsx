"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { AnimeCharacter } from "@/engine/character/character";
import { DEFAULT_CHARACTER, randomCharacter, type CharacterSpec } from "@/engine/character/spec";
import type { Pose } from "@/engine/character/poses";
export default function Lab() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search), n = +(q.get("n") ?? 6), poses = (q.get("poses") ?? "stand").split(","), zoom = +(q.get("z") ?? 0);
    const r = new THREE.WebGLRenderer({ canvas: ref.current!, antialias: true, preserveDrawingBuffer: true }); r.setSize(1400, 800, false);
    const sc = new THREE.Scene(); sc.background = new THREE.Color("#39415f");
    const cam = new THREE.PerspectiveCamera(28, 1.75, 0.1, 50); cam.position.set(+(q.get("x") ?? 0), zoom ? 1.45 : 1.1, zoom || 4.6); cam.lookAt(0, zoom ? 1.42 : 0.85, 0);
    sc.add(new THREE.HemisphereLight("#dfe3ff", "#8a7a98", 1.5)); const d = new THREE.DirectionalLight("#fff1dc", 2.2); d.position.set(2, 3, 4); sc.add(d);
    let seed = +(q.get("seed") ?? 5); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const step = zoom ? 0.42 : 0.62;
    const cs = Array.from({ length: n }, (_, i) => { const s: CharacterSpec = i === 0 && !q.get("rand") ? DEFAULT_CHARACTER : randomCharacter(`${i}`, rnd); if (q.get("style")) s.style = q.get("style") as never; if (q.get("over")) Object.assign(s, JSON.parse(q.get("over")!)); const c = new AnimeCharacter(s); c.group.position.x = (i - (n - 1) / 2) * step; c.group.rotation.y = +(q.get("ry") ?? 0); c.setPose(poses[i % poses.length] as Pose, true); if (q.get("ex")) c.setExpression(q.get("ex")!.split(",")[i % q.get("ex")!.split(",").length] as never); if (q.get("seat")) c.group.position.y = 0.45; sc.add(c.group); return c; });
    for (let i = 0; i < 40; i++) cs.forEach((c) => c.update(0.05, 1 + i * 0.05)); r.render(sc, cam); (window as unknown as {ready:boolean}).ready = true;
  }, []);
  return <canvas ref={ref} style={{ width: 1400, height: 800 }} />;
}
