import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";
import { AnimeCharacter, VRM_BONES } from "./character";
import type { CharacterSpec } from "./spec";
type Writer = { json: Record<string, unknown>; extensionsUsed: Record<string, boolean>; nodeMap: Map<THREE.Object3D, number> };
/** تصدير VRM 1.0 بهيكل بشري قياسي، تفتحه برامج VRM الأخرى. */
export async function exportVRM(spec: CharacterSpec, author: string): Promise<Blob> {
  const a = new AnimeCharacter(spec, "high"); a.bones.forEach((b) => b.quaternion.identity()); a.bones[0].position.y = a.group.children.find((x) => x === a.bones[0])!.position.y; a.group.updateMatrixWorld(true);
  const swapped: THREE.Material[] = []; // المواد الكرتونية غير معرّفة في glTF، فنصدّر ما يقابلها
  a.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const conv = (x: THREE.Material) => { const t = x as THREE.MeshToonMaterial, s = new THREE.MeshStandardMaterial({ color: t.color ?? "#fff", map: t.map ?? null, vertexColors: t.vertexColors, roughness: 0.95, metalness: 0, side: t.side, transparent: t.transparent, opacity: t.opacity, alphaTest: t.alphaTest, name: t.name || "samar" }); swapped.push(s); return s; }; if ((m.material as THREE.Material & { side?: number }).side === THREE.BackSide) m.visible = false; m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material); });
  const ex = new GLTFExporter(); ex.register(((w: Writer) => ({ afterParse() { const humanBones: Record<string, { node: number }> = {}; a.bones.forEach((b) => { const n = w.nodeMap.get(b), v = VRM_BONES[b.name as keyof typeof VRM_BONES]; if (n !== undefined && v) humanBones[v] = { node: n }; }); w.extensionsUsed.VRMC_vrm = true; (w.json.extensions as Record<string, unknown> | undefined) ??= {}; (w.json.extensions as Record<string, unknown>).VRMC_vrm = { specVersion: "1.0", meta: { name: spec.name || "Samar", version: "1", authors: [author || "Samar"], licenseUrl: "https://vrm.dev/licenses/1.0/", avatarPermission: "onlyAuthor", commercialUsage: "personalNonProfit", creditNotation: "required", modification: "prohibited" }, humanoid: { humanBones } }; } })) as never);
  const out = (await ex.parseAsync(a.group, { binary: true })) as ArrayBuffer; swapped.forEach((m) => m.dispose()); a.dispose(); return new Blob([out], { type: "model/gltf-binary" });
}
/** ملف النموذج الجاهز كما نشره صانعه. */
export const modelFile = async (id: string) => new Response((await fetch(`/models/${id}.bin`)).body!.pipeThrough(new DecompressionStream("gzip"))).blob();
/** يقرأ VRM أو GLB من ملف المستخدم، ويعيد المشهد ومعلومات الترخيص. */
export async function loadModel(data: ArrayBuffer): Promise<{ scene: THREE.Object3D; vrm?: VRM; meta?: { name?: string; authors?: string[]; license?: string } }> {
  const l = new GLTFLoader(); l.register((p) => new VRMLoaderPlugin(p)); const g = await l.parseAsync(data, ""), vrm = g.userData.vrm as VRM | undefined;
  if (vrm) { VRMUtils.rotateVRM0(vrm); const m = vrm.meta as unknown as Record<string, unknown>; return { scene: vrm.scene, vrm, meta: { name: (m.name ?? m.title) as string, authors: (m.authors ?? (m.author ? [m.author] : [])) as string[], license: (m.licenseUrl ?? m.licenseName ?? "") as string } }; } return { scene: g.scene };
}
