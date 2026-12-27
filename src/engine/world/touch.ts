"use client";
import { useEffect } from "react";
import * as THREE from "three";
import type { Act } from "../pixel/life";
/** ما يستجيب للمس في المشهد المفتوح. يُختار الأقرب إلى الإصبع، مع هامش يناسب الهاتف. */
type Spot = { o: React.RefObject<THREE.Object3D | null>; act: Act; r: number; up: number };
const spots = new Set<Spot>(), v = new THREE.Vector3(), q = new THREE.Vector3();
export function useTouch(o: React.RefObject<THREE.Object3D | null>, act: Act, r: number, on = true, up = 0.25) { useEffect(() => { if (!on) return; const s = { o, act, r, up }; spots.add(s); return () => { spots.delete(s); }; }, [o, act, r, on, up]); }
export function nearest(x: number, y: number, el: HTMLElement, cam: THREE.Camera): Act | null {
  const b = el.getBoundingClientRect(); let best: Act | null = null, near = 1; const f = cam.projectionMatrix.elements[5] * b.height * 0.5;
  for (const s of spots) { if (!s.o.current) continue; s.o.current.getWorldPosition(v); v.y += s.up; const d = q.copy(v).applyMatrix4(cam.matrixWorldInverse).z; v.project(cam); if (d > 0 || Math.abs(v.x) > 1) continue; const k = Math.hypot(((v.x + 1) / 2) * b.width + b.left - x, ((1 - v.y) / 2) * b.height + b.top - y) / Math.max(24, (s.r * f) / -d); if (k < near) { near = k; best = s.act; } }
  return best;
}
export const has = (a: Act) => [...spots].some((s) => s.act === a);
