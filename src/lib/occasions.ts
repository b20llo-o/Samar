import { l, type L } from "./i18n";
export type Occasion = { id: string; name: L; icon: string; colors: [string, string]; decor: "lantern" | "crescent" | "blossom" | "snow" | "firework" | "bunting" | "book"; on: (d: Date) => boolean };
const hijri = (d: Date) => {
  const p = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" }).formatToParts(d);
  return { m: +p.find((x) => x.type === "month")!.value, d: +p.find((x) => x.type === "day")!.value };
};
const between = (d: Date, m1: number, d1: number, m2: number, d2: number) => {
  const v = (d.getMonth() + 1) * 100 + d.getDate(), a = m1 * 100 + d1, b = m2 * 100 + d2;
  return a <= b ? v >= a && v <= b : v >= a || v <= b;
};
export const OCCASIONS: Occasion[] = [
  { id: "ramadan", name: l("رمضان", "Ramadan", "Ramazan"), icon: "🏮", colors: ["#F5C26B", "#8B80D6"], decor: "lantern", on: (d) => hijri(d).m === 9 },
  { id: "fitr", name: l("عيد الفطر", "Eid al-Fitr", "Ramazan Bayramı"), icon: "🌙", colors: ["#F5C26B", "#F7F7FF"], decor: "crescent", on: (d) => { const h = hijri(d); return h.m === 10 && h.d <= 3; } },
  { id: "adha", name: l("عيد الأضحى", "Eid al-Adha", "Kurban Bayramı"), icon: "🌙", colors: ["#F5C26B", "#7fb59a"], decor: "crescent", on: (d) => { const h = hijri(d); return h.m === 12 && h.d >= 10 && h.d <= 13; } },
  { id: "hijri", name: l("رأس السنة الهجرية", "Islamic New Year", "Hicri Yılbaşı"), icon: "✨", colors: ["#8B80D6", "#F7F7FF"], decor: "crescent", on: (d) => { const h = hijri(d); return h.m === 1 && h.d === 1; } },
  { id: "winter", name: l("مهرجان الشتاء", "Winter festival", "Kış şenliği"), icon: "❄️", colors: ["#bcd4f5", "#F7F7FF"], decor: "snow", on: (d) => between(d, 12, 20, 2, 10) },
  { id: "newyear", name: l("رأس السنة الميلادية", "New Year", "Yılbaşı"), icon: "🎆", colors: ["#F5C26B", "#8B80D6"], decor: "firework", on: (d) => between(d, 12, 31, 1, 1) },
  { id: "spring", name: l("مهرجان الربيع", "Spring festival", "Bahar şenliği"), icon: "🌸", colors: ["#f3b6cd", "#F7F7FF"], decor: "blossom", on: (d) => between(d, 3, 21, 4, 25) },
  { id: "nowruz", name: l("النوروز", "Nowruz", "Nevruz"), icon: "🌱", colors: ["#8fce9b", "#F5C26B"], decor: "bunting", on: (d) => between(d, 3, 20, 3, 24) },
  { id: "arabic", name: l("اليوم العالمي للغة العربية", "World Arabic Language Day", "Dünya Arapça Günü"), icon: "🖋️", colors: ["#F5C26B", "#1B2235"], decor: "book", on: (d) => between(d, 12, 18, 12, 18) },
  { id: "book", name: l("اليوم العالمي للكتاب", "World Book Day", "Dünya Kitap Günü"), icon: "📚", colors: ["#e2a56b", "#F7F7FF"], decor: "book", on: (d) => between(d, 4, 23, 4, 23) },
  { id: "children", name: l("عيد السيادة الوطنية والطفولة", "National Sovereignty and Children's Day", "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı"), icon: "🎈", colors: ["#e36b6b", "#F7F7FF"], decor: "bunting", on: (d) => between(d, 4, 23, 4, 23) },
];
export const activeOccasions = (enabled: string[], d = new Date()) => OCCASIONS.filter((o) => enabled.includes(o.id) && o.on(d));
