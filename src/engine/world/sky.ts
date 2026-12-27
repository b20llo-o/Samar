import * as THREE from "three";
import type { Weather } from "./types";
type Key = [h: number, top: string, mid: string, low: string, sun: string, sunI: number, amb: string, ambI: number];
const KEYS: Key[] = [
  [0, "#0a1030", "#1a2553", "#34407a", "#9fb4ff", 0.55, "#5a68a8", 0.85], [4.5, "#101843", "#2c3672", "#6a5f95", "#a8b4ff", 0.5, "#6670b0", 0.85], [6, "#38488f", "#a77fae", "#ffb48a", "#ffb27a", 1.5, "#a99ac8", 1.15],
  [8, "#4d8fd6", "#93c4ec", "#ffe6c4", "#ffe2b5", 2.4, "#c9d6f0", 1.5], [12, "#3f8fe0", "#86c3f2", "#d9f0fb", "#fff6e2", 2.8, "#d4e2f5", 1.7], [16, "#4a86cf", "#a5c4e4", "#ffe0b0", "#ffdca0", 2.5, "#d8d0dc", 1.5],
  [18, "#3d4f9c", "#c97f9e", "#ffa765", "#ff9a55", 2.1, "#b592b4", 1.25], [19.3, "#252c6b", "#74508f", "#ee8268", "#f08a78", 1.0, "#8478b4", 1.0], [20.6, "#111843", "#29306a", "#5b5290", "#93a2f0", 0.6, "#6470b0", 0.88], [24, "#0a1030", "#1a2553", "#34407a", "#9fb4ff", 0.55, "#5a68a8", 0.85],
];
export type SkyColors = { top: THREE.Color; mid: THREE.Color; low: THREE.Color; sun: THREE.Color; sunI: number; amb: THREE.Color; ambI: number; night: number; sunDir: THREE.Vector3; moon: boolean };
export function skyAt(hour: number, w: Weather): SkyColors {
  const h = ((hour % 24) + 24) % 24; let i = 0; while (h > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0]), C = (k: 1 | 2 | 3 | 4 | 6) => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), t), N = (k: 5 | 7) => a[k] + (b[k] - a[k]) * t;
  const night = h < 5 || h > 20.4 ? 1 : h < 6.5 ? (6.5 - h) / 1.5 : h > 18.6 ? (h - 18.6) / 1.8 : 0;
  const dull = { clear: 0, cloudy: 0.55, rain: 0.7, storm: 0.88, snow: 0.5, fog: 0.65 }[w], g = new THREE.Color("#8590a8").multiplyScalar(0.2 + (1 - night) * 0.72);
  const moon = h < 5.6 || h > 18.9, ang = moon ? 1.15 : ((h - 6) / 12.6) * Math.PI;
  return { top: C(1).lerp(g, dull * 0.85), mid: C(2).lerp(g, dull * 0.8), low: C(3).lerp(g, dull * 0.65), sun: C(4).lerp(new THREE.Color("#c5cede"), dull * 0.5), sunI: N(5) * (1 - dull * 0.72), amb: C(6), ambI: N(7) * (1 - dull * 0.12), night, moon, sunDir: new THREE.Vector3(moon ? -0.45 : Math.cos(ang) * 0.75, Math.max(0.05, Math.sin(ang) * 0.8), -0.75).normalize() };
}
