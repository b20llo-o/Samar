import { l, type L } from "@/lib/i18n";
import type { CharacterSpec } from "./spec";
/** ألوان يغيّرها المستخدم فوق النموذج. الحقل الغائب يعني لون النموذج الأصلي. */
export type Look = { hair?: string; tip?: string; eyes?: string; skin?: string; top?: string; bottom?: string; skirt?: string; veil?: string };
export type ModelId = "nana" | "hana" | "yuki" | "kumi" | "ren";
type Zone = { m: RegExp; base: string };
export type ModelDef = { id: ModelId; name: L; by: string; height: number; own?: boolean; skin: string; top: Zone; bottom: Zone; veil?: boolean };
/** النماذج الأساسية. لون base هو اللون الغالب في القطعة، وما ابتعد عنه من نقوش يبقى كما رسمه صانعه. */
export const MODELS: ModelDef[] = [
  { id: "nana", name: l("نانا", "Nana", "Nana"), by: "Meisara", height: 1.56, own: true, skin: "#fbe8db", top: { m: /005_01_Tops|010_01_Onepiece_00_CLOTH_02/, base: "#7fd0d6" }, bottom: { m: /Onepiece_00_CLOTH_01/, base: "#33333a" } },
  { id: "hana", name: l("هَنا", "Hana", "Hana"), by: "VRoid Project", height: 1.5, skin: "#fbd9bd", top: { m: /Tops/, base: "#f3e7dc" }, bottom: { m: /Bottoms/, base: "#2c2c31" }, veil: true },
  { id: "yuki", name: l("يارا", "Yara", "Yara"), by: "pixiv", height: 1.54, skin: "#fbe6d8", top: { m: /Tops/, base: "#f6f4f4" }, bottom: { m: /Bottoms/, base: "#17171a" } },
  { id: "kumi", name: l("كَرمة", "Karma", "Karma"), by: "VRoid Project", height: 1.52, skin: "#cf9a7d", top: { m: /Tops/, base: "#211d38" }, bottom: { m: /Bottoms/, base: "#dba0b2" } },
  { id: "ren", name: l("رَيّان", "Rayan", "Rayan"), by: "VRoid Project", height: 1.71, skin: "#fbdcc4", top: { m: /Tops/, base: "#9b9b9d" }, bottom: { m: /Bottoms/, base: "#26262a" } },
];
export const modelDef = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[1];
const VEILED = /hijab|niqab|khimar|scarf|veil|shayla/;
/** يختار نموذجًا لكل مواصفات. "drawn" هي الشخصية المفصّلة يدويًا قطعةً قطعة. */
export function modelOf(s: CharacterSpec): { def: ModelDef; look: Look } | null {
  if (s.model === "drawn") return null;
  if (s.model) return { def: modelDef(s.model), look: s.look ?? {} };
  const veil = VEILED.test(s.head.id) ? s.head.color : undefined, base: Look = { hair: s.hair.color, tip: s.hair.tip || undefined, eyes: s.eyes.color, skin: s.skin.color, top: s.outer.id !== "none" ? s.outer.color : s.top.color };
  if (s.sex === "male") return { def: modelDef("ren"), look: { ...base, bottom: s.bottom.color } };
  if (veil) return { def: modelDef("hana"), look: { ...base, veil, skirt: s.bottom.color } };
  const id: ModelId = [3, 4, 5, 10, 11, 13].includes(s.hair.back) ? "yuki" : s.sex === "custom" || s.hair.back < 3 ? "nana" : "hana";
  return { def: modelDef(id), look: id === "nana" ? { ...base, bottom: s.bottom.color } : { ...base, skirt: s.bottom.color } };
}
