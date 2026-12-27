import { describe, expect, it } from "vitest";
import { safeSpec } from "@/engine/character/safe";
import { cleanItems, PRESETS, roomFromWords, safeRoom } from "@/engine/room/presets";
import { VISION } from "@/content/vision";
import { contrast, mixFromWords, safeArt, safeMix, safeRecipe, safeScene, safeSteps, safeTheme, sceneFromWords } from "@/lib/creations";
import { initial, pickData } from "@/lib/store";
const BAD: unknown[] = [null, undefined, 5, "x", [], {}, { items: "no" }, { world: { hour: NaN, place: "../x" } }, { frames: ["javascript:alert(1)", "https://evil.example/x.png"] }];
const px = "data:image/png;base64,iVBORw0KGgo=";
describe("ما يأتي من الآخرين يُنقّى", () => {
  it("لا يسقط أي فاحص أمام بيانات تالفة", () => { for (const b of BAD) for (const f of [safeArt, safeTheme, safeSteps, safeRecipe, safeMix, safeScene, safeRoom, (x: unknown) => safeSpec(x, "id")]) expect(() => f(b)).not.toThrow(); });
  it("الصور بيانات مضمّنة فقط، وعددها محدود", () => { expect(safeArt({ frames: ["https://evil.example/x.png"] })).toBeNull(); expect(safeArt({ frames: Array(40).fill(px), fps: 900 })!.frames).toHaveLength(12); });
  it("الألوان والقيم تعود إلى الحدود", () => { expect(safeTheme({ amber: "red;}body{" }).amber).toBe("#f5c26b"); expect(safeScene({ world: { hour: 99 } }).world.hour).toBeLessThanOrEqual(24); expect(safeMix({ rain: 900 }).rain).toBe(100); });
  it("المعرّف من عندنا لا من الناشر", () => expect(safeSpec({ id: "theirs" }, "mine").id).toBe("mine"));
  it("الغرفة تحفظ اللوحة المرسومة وتُسقط مرجع ملف الآخرين", () => { const r = safeRoom({ size: 6, items: [{ kind: "my-art", x: 0, z: -3, rot: 0, floor: 0, art: [px], fps: 4, ref: "secret" }, { kind: "nope", x: 0, z: 0 }] }); expect(r.items).toHaveLength(1); const it = r.items[0] as unknown as Record<string, unknown>; expect(JSON.stringify(it)).toContain(px); expect(it.ref).toBeUndefined(); });
});
describe("الفهم المحلي للكلمات", () => {
  it("مشهد من وصف بثلاث لغات", () => { expect(sceneFromWords("مساء ماطر وهادئ في مقهى طوكيو")).toMatchObject({ place: "tokyo", weather: "rain", hour: 19.5, people: 0 }); expect(sceneFromWords("snowy night in the cabin")).toMatchObject({ place: "cabin", weather: "snow", season: "winter", hour: 22 }); expect(sceneFromWords("Tokyo kafesinde yağmurlu akşam")).toMatchObject({ place: "tokyo", weather: "rain" }); });
  it("خلطة من وصف", () => expect(mixFromWords("ليلة شتاء مع مطر").rain).toBeGreaterThan(0));
  it("غرفة من وصف بلا قطع متداخلة", () => { const r = roomFromWords("غرفة يابانية فيها نباتات ومكتبة كبيرة"); expect(r.items.length).toBeGreaterThan(3); expect(cleanItems(r.items, r.size)).toHaveLength(r.items.length); expect(PRESETS.length).toBeGreaterThan(0); });
});
describe("الواجهة والبيانات", () => {
  it("ألوان الهوية مقروءة", () => { expect(contrast("#f7f7ff", "#0d111c")).toBeGreaterThan(7); expect(contrast("#2a1a05", "#f5c26b")).toBeGreaterThan(4.5); });
  it("النسخة تحفظ الاختيارات الإضافية ولا تحفظ الفارغ", () => { const d = pickData({ ...initial, faculty: "math", theme: undefined } as never) as unknown as Record<string, unknown>; expect(d.faculty).toBe("math"); expect("theme" in d).toBe(false); });
  it("الرؤية: تسعة عشر قسمًا وخاتمة، بثلاث لغات كاملة", () => { expect(VISION.filter((s) => s.n)).toHaveLength(19); const miss: string[] = []; const walk = (x: unknown, p: string) => { if (!x || typeof x !== "object") return; const o = x as Record<string, unknown>; if ("ar" in o) { for (const k of ["ar", "en", "tr"]) if (!o[k]) miss.push(p + k); return; } for (const k in o) walk(o[k], `${p}${k}.`); }; walk(VISION, ""); expect(miss).toEqual([]); });
});
