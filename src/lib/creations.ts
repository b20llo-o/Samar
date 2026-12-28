import { PRESETS, SOUNDS, type Mix } from "@/engine/sound/catalog";
import { EXPRESSIONS, type Expression } from "@/engine/character/expressions";
import { POSES, type Pose } from "@/engine/character/poses";
import { PLACES, SEASONS, WEATHERS } from "@/engine/world/places";
import type { WorldState } from "@/engine/world/types";
/** ما يصنعه المبدعون، ومعه فاحص لكل نوع: الآتي من الآخرين لا يُستعمل إلا بعد تنقيته. */
export type Theme = { midnight: string; night: string; lavender: string; amber: string; moon: string };
export type Step = { pose: Pose; ex: Expression; s: number };
export type Art = { frames: string[]; fps: number };
export type Recipe = { noise: "white" | "pink" | "brown"; cut: number; q: number; noiseLevel: number; sway: number; rate: number; wave: "sine" | "triangle" | "sawtooth"; tone: number; toneLevel: number; drops: number; dropTone: number };
export type Scene = { world: Partial<WorldState>; mix: Mix };
export const DEFAULT_THEME: Theme = { midnight: "#0d111c", night: "#1b2235", lavender: "#8b80d6", amber: "#f5c26b", moon: "#f7f7ff" };
export const DEFAULT_RECIPE: Recipe = { noise: "pink", cut: 700, q: 0.8, noiseLevel: 0.5, sway: 0.5, rate: 0.15, wave: "sine", tone: 110, toneLevel: 0.2, drops: 0.4, dropTone: 880 };
const obj = (x: unknown) => (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
const num = (v: unknown, a: number, b: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const one = <T,>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const IMG = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
export const safeArt = (x: unknown): Art | null => { const o = obj(x), f = Array.isArray(o.frames) ? o.frames.filter((s): s is string => typeof s === "string" && s.length < 200000 && IMG.test(s)).slice(0, 12) : []; return f.length ? { frames: f, fps: num(o.fps, 1, 24, 6) } : null; };
export const safeTheme = (x: unknown): Theme => { const o = obj(x); return Object.fromEntries(Object.entries(DEFAULT_THEME).map(([k, d]) => [k, hex(o[k], d)])) as Theme; };
export const safeSteps = (x: unknown): Step[] => (Array.isArray(x) ? x : []).slice(0, 16).map((s) => { const o = obj(s); return { pose: one(o.pose, POSES, "stand"), ex: one(o.ex, EXPRESSIONS, "neutral"), s: num(o.s, 0.4, 8, 1.5) }; });
export const safeRecipe = (x: unknown): Recipe => { const o = obj(x), d = DEFAULT_RECIPE; return { noise: one(o.noise, ["white", "pink", "brown"] as const, d.noise), cut: num(o.cut, 60, 8000, d.cut), q: num(o.q, 0.2, 12, d.q), noiseLevel: num(o.noiseLevel, 0, 1, d.noiseLevel), sway: num(o.sway, 0, 1, d.sway), rate: num(o.rate, 0.02, 8, d.rate), wave: one(o.wave, ["sine", "triangle", "sawtooth"] as const, d.wave), tone: num(o.tone, 30, 1200, d.tone), toneLevel: num(o.toneLevel, 0, 1, d.toneLevel), drops: num(o.drops, 0, 4, d.drops), dropTone: num(o.dropTone, 200, 3000, d.dropTone) }; };
export const safeMix = (x: unknown): Mix => { const o = obj(x), m: Mix = {}; for (const s of SOUNDS) { const v = num(o[s.id], 0, 100, 0); if (v) m[s.id] = Math.round(v); } return m; };
export const safeScene = (x: unknown): Scene => { const o = obj(x), w = obj(o.world); return { world: { place: one(w.place, PLACES.map((p) => p.id), "camp"), hour: num(w.hour, 0, 24, 21), season: one(w.season, SEASONS.map((s) => s.id), "summer") as WorldState["season"], weather: one(w.weather, WEATHERS.map((s) => s.id), "clear") as WorldState["weather"], lamps: num(w.lamps, 0, 1, 0.8), people: num(w.people, 0, 1, 0.5), fire: w.fire !== false, windowOpen: w.windowOpen === true }, mix: safeMix(o.mix) }; };
/** نسبة التباين بين لونين وفق WCAG. */
export const contrast = (a: string, b: string) => { const L = (h: string) => { const c = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** بدائل محلية تفهم الكلمات المذكورة وحدها، بلا نموذج لغوي. */
export function mixFromWords(wish: string): Mix {
  const m: Mix = {}, q = wish.toLowerCase(); SOUNDS.forEach((s) => { if ([s.name.ar.replace(/^ال/, ""), s.name.en, s.name.tr].some((n) => q.includes(n.toLowerCase()))) m[s.id] = 50; });
  if (/ليل|night|gece/.test(q)) m.crickets = 35; if (/شتا|برد|winter|kış/.test(q)) { m.fire = 55; m.wind = 30; } if (/بحر|شاط|sea|beach|deniz/.test(q)) m.waves = 60;
  return Object.keys(m).length ? m : PRESETS[0].mix;
}
export function sceneFromWords(wish: string): Partial<WorldState> {
  const q = wish.toLowerCase(), pick = <T,>(r: [RegExp, T][]): T | undefined => r.find(([x]) => x.test(q))?.[1], o: Partial<WorldState> = {};
  const place = pick<WorldState["place"]>([[/كوخ|cabin|kulübe/, "cabin"], [/طوكيو|مقهى|tokyo|caf|kafe/, "tokyo"], [/مكتبة|library|kütüphane/, "library"], [/قطار|train|tren/, "train"], [/فضاء|محطة|space|uzay/, "space"], [/دمشق|شام|ياسمين|damas|şam/, "damascus"], [/بحر|ساحل|شاطئ|sea|coast|sahil|deniz/, "coast"], [/مخيم|غابة|camp|forest|orman|kamp/, "camp"]]); if (place) o.place = place;
  const hour = pick<number>([[/فجر|شروق|sunrise|dawn|şafak|gün doğ/, 6.2], [/صباح|morning|sabah/, 9], [/ظهر|noon|öğle/, 12.5], [/غروب|sunset|gün bat/, 18.4], [/مساء|evening|akşam/, 19.5], [/ليل|night|gece/, 22]]); if (hour !== undefined) o.hour = hour;
  const weather = pick<WorldState["weather"]>([[/عاصف|رعد|storm|thunder|fırtına/, "storm"], [/مطر|ماطر|rain|yağmur/, "rain"], [/ثلج|snow|kar(?!a)/, "snow"], [/ضباب|fog|sis/, "fog"], [/غيوم|غائم|cloud|bulut/, "cloudy"], [/صاف|مشمس|clear|sunny|açık|güneş/, "clear"]]); if (weather) o.weather = weather;
  const season = pick<WorldState["season"]>([[/شتا|winter|kış|ثلج|snow/, "winter"], [/ربيع|spring|ilkbahar/, "spring"], [/صيف|summer|yaz/, "summer"], [/خريف|autumn|fall|sonbahar/, "autumn"]]); if (season) o.season = season;
  if (/نار|مدفأة|fire|ateş|şömine/.test(q)) o.fire = true; if (/هادئ|وحد|quiet|alone|sessiz/.test(q)) o.people = 0; if (/زحام|مزدحم|busy|kalabalık/.test(q)) o.people = 1;
  return o;
}
