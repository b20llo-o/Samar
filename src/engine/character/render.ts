import * as THREE from "three";
import { AnimeCharacter } from "./character";
import { AnimeActor } from "./rig";
import { outlines, toPalette } from "../pixel/pipe";
import type { Expression } from "./face";
import type { Pose } from "./poses";
import type { CharacterSpec } from "./spec";
export type Shot = { pose?: Pose; expression?: Expression; frame?: "face" | "half" | "full"; w?: number; h?: number; bg?: string | null; quality?: "high" | "low"; yaw?: number };
let gl: THREE.WebGLRenderer | null = null, scene: THREE.Scene, cam: THREE.PerspectiveCamera;
function setup() {
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(22, 1, 0.1, 30);
  scene.add(new THREE.HemisphereLight("#fff6ee", "#a79bc4", 1.9)); const k = new THREE.DirectionalLight("#fff3e0", 1.9); k.position.set(1.5, 2.6, 3); scene.add(k); const r = new THREE.DirectionalLight("#a99cff", 0.9); r.position.set(-2.5, 2, -2); scene.add(r);
}
/** يرسم الشخصية خارج الشاشة، ويستعمل سياق WebGL واحدًا لكل الصور المصغرة. */
export async function renderCharacter(spec: CharacterSpec, o: Shot = {}): Promise<HTMLCanvasElement> {
  if (!gl) setup(); const { w = 256, h = 256, frame = "half", pose = "stand", expression = "neutral" } = o, a = spec.model === "drawn" ? new AnimeCharacter(spec, o.quality ?? "high") : new AnimeActor(spec, o.quality ?? "high"); if (a instanceof AnimeActor) await a.ready;
  a.setPose(pose, true); a.setExpression(expression); a.update(0.001, 1); a.setPose(pose, true); outlines(a.group, false); scene.add(a.group); a.group.rotation.y = o.yaw ?? 0.16; a.group.updateMatrixWorld(true);
  const H = a.headTop, y = pose === "stand" || !["floor", "sit", "write", "read", "type", "drink", "think", "sleep", "warm", "listen"].includes(pose) ? 0 : -a.seatY, [cy, span] = frame === "face" ? [H - 0.165 * (spec.style === "chibi" ? 1.45 : 1), 0.44 * (spec.style === "chibi" ? 1.5 : 1)] : frame === "half" ? [H - 0.29, 0.82] : [H / 2, H * 1.16], dist = span / 2 / Math.tan((22 * Math.PI) / 360) / Math.min(1, w / h / (frame === "full" ? 0.5 : 0.85));
  cam.aspect = w / h; cam.position.set(0, cy + y + 0.03, dist); cam.lookAt(0, cy + y, 0); cam.updateProjectionMatrix(); gl!.setSize(w, h, false); gl!.setClearColor(0, 0); gl!.render(scene, cam);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.drawImage(gl!.domElement, 0, 0); a.dispose();
  stylize(c, spec.style); if (o.bg) { g.globalCompositeOperation = "destination-over"; g.fillStyle = o.bg; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; } return c;
}
/** كل الصور بكسل بلوحة العالم نفسها؛ ونمط المانغا بالحبر والنقط، ونمط البكسل بحبات أكبر. */
function stylize(c: HTMLCanvasElement, style: string) {
  const g = c.getContext("2d")!, { width: w, height: h } = c;
  if (style !== "manga") { const k = Math.max(2, Math.round(Math.max(w, h) / (style === "pixel" ? 72 : 128))), s = document.createElement("canvas"); s.width = Math.ceil(w / k); s.height = Math.ceil(h / k); const x = s.getContext("2d", { willReadFrequently: true })!; x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, w, h, 0, 0, w / k, h / k); const d = x.getImageData(0, 0, s.width, s.height); toPalette(d); x.putImageData(d, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, s.width * k, s.height * k); }
  if (style === "manga") { const d = g.getImageData(0, 0, w, h), p = Math.max(3, Math.round(w / 130)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255; let o = v > 0.7 ? 255 : v < 0.27 ? 18 : 0; if (!o) { const u = ((x + y) % (p * 2)) / p - 1, q = ((x - y + h * 2) % (p * 2)) / p - 1; o = Math.hypot(u, q) < 1.15 * (1 - v) ? 40 : 250; } d.data[i] = d.data[i + 1] = d.data[i + 2] = o; } g.putImageData(d, 0, 0); }
}
const cache = new Map<string, string>(); let chain = Promise.resolve();
/** صورة مصغرة مع ذاكرة، تُرسم واحدة كل إطار كي لا تتجمد الصفحة. */
export function portrait(spec: CharacterSpec, o: Shot = {}): Promise<string> {
  const k = JSON.stringify([spec, o]), hit = cache.get(k); if (hit) return Promise.resolve(hit);
  const p = chain.then(() => new Promise<string>((ok) => setTimeout(async () => { let u = cache.get(k) ?? ""; if (!u) { try { u = (await renderCharacter(spec, o)).toDataURL("image/png"); } catch (e) { console.warn("portrait", e); u = ""; } if (cache.size > 300) cache.delete(cache.keys().next().value!); if (u) cache.set(k, u); } ok(u); }, 8))); chain = p.then(() => undefined); return p;
}
export const toBlob = (c: HTMLCanvasElement, type = "image/png") => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), type));
