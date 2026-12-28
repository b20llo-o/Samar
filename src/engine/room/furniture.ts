import { l, type L } from "@/lib/i18n";
import type { PlacedItem } from "./types";
/** قائمة الأثاث بيانات فقط، بلا محرك رسم: تقرؤها صفحات لا تعرض الغرفة. رسم كل قطعة في catalog.tsx بالمعرّف نفسه. */
export type Cat = "desk" | "seat" | "storage" | "rest" | "light" | "plant" | "tech" | "art" | "textile" | "window" | "cafe" | "live";
export const CATS: { id: Cat; name: L }[] = [{ id: "desk", name: l("مكاتب", "Desks", "Masalar") }, { id: "seat", name: l("كراسي", "Seating", "Oturma") }, { id: "storage", name: l("مكتبات وخزائن", "Storage", "Dolaplar") }, { id: "rest", name: l("راحة", "Rest", "Dinlenme") }, { id: "live", name: l("قطع حية", "Living pieces", "Canlı parçalar") }, { id: "window", name: l("نوافذ وأبواب", "Windows and doors", "Pencere ve kapı") }, { id: "textile", name: l("سجاد وستائر", "Rugs and curtains", "Halı ve perde") }, { id: "light", name: l("إضاءة", "Lighting", "Aydınlatma") }, { id: "plant", name: l("نباتات", "Plants", "Bitkiler") }, { id: "tech", name: l("أجهزة", "Electronics", "Cihazlar") }, { id: "art", name: l("لوحات وزينة", "Art", "Sanat") }, { id: "cafe", name: l("مقهى", "Café", "Kafe") }];
/** ما تعرضه القطع من حياة الطالب. */
export type Live = { books: { title: string; color: string }[]; goals: { text: string; done: boolean }[]; exams: { title: string; date: string }[]; locale: string; night: boolean; off: Set<string>; labels: { goals: string; exams: string; empty: string } };
export type Furn = { id: string; name: L; cat: Cat; w: number; d: number; wall?: boolean; y?: number; flat?: boolean; c?: string; act?: "light" | "goals" | "calendar" | "books" | "sound" | "computer" | "window" | "piano" | "rest" | "coffee" | "clock" | "whiteboard" | "telescope" | "globe"; seat?: number };
const f = (id: string, ar: string, en: string, tr: string, cat: Cat, w: number, d: number, o: Partial<Furn> = {}): Furn => ({ id, name: l(ar, en, tr), cat, w, d, ...o });
export const FURN: Furn[] = [
  f("desk", "مكتب خشبي", "Wooden desk", "Ahşap masa", "desk", 1.5, 0.7, { c: "#8a5a3c" }),
  f("desk-pc", "مكتب بحاسوب", "Computer desk", "Bilgisayar masası", "desk", 1.6, 0.7, { c: "#6b4a36", act: "computer" }),
  f("desk-corner", "مكتب زاوية", "Corner desk", "Köşe masası", "desk", 1.8, 1.4, { c: "#a8733f" }),
  f("low-table", "طاولة أرضية", "Low table", "Yer masası", "desk", 1.1, 0.75, { c: "#6b4a36" }),
  f("round-table", "طاولة مستديرة", "Round table", "Yuvarlak masa", "desk", 1, 1, { c: "#a8733f" }),
  f("dining", "طاولة كبيرة", "Large table", "Büyük masa", "desk", 2.2, 0.9, { c: "#7d5236" }),
  f("chair", "كرسي خشبي", "Wooden chair", "Ahşap sandalye", "seat", 0.5, 0.5, { c: "#7d5236", seat: 0.45 }),
  f("office-chair", "كرسي مكتب", "Office chair", "Ofis koltuğu", "seat", 0.6, 0.6, { c: "#39456b", seat: 0.49 }),
  f("armchair", "كرسي مريح", "Armchair", "Berjer", "seat", 0.9, 0.8, { c: "#4d6a5a", seat: 0.43 }),
  f("sofa", "أريكة", "Sofa", "Kanepe", "seat", 1.9, 0.8, { c: "#5a4f9e", seat: 0.43 }),
  f("stool", "مقعد صغير", "Stool", "Tabure", "seat", 0.4, 0.4, { c: "#d98a4e", seat: 0.47 }),
  f("cushion", "وسادة أرضية", "Floor cushion", "Yer minderi", "seat", 0.6, 0.6, { c: "#b5483f", seat: 0.13 }),
  f("majlis", "جلسة عربية", "Majlis seating", "Şark köşesi", "seat", 2.4, 0.75, { c: "#7c2f3e", seat: 0.23 }),
  f("bookshelf", "رف كتبي", "My bookshelf", "Kitaplığım", "live", 1.2, 0.35, { c: "#6b4a36", act: "books" }),
  f("bookshelf-wide", "مكتبة جدارية", "Library wall", "Duvar kitaplığı", "live", 2.4, 0.35, { c: "#5a3b2e", act: "books" }),
  f("wallclock", "ساعة حائط حقيقية", "Working wall clock", "Çalışan duvar saati", "live", 0.5, 0.1, { wall: true, y: 2.05, act: "clock" }),
  f("calendar", "تقويم الامتحانات", "Exam calendar", "Sınav takvimi", "live", 0.8, 0.1, { wall: true, y: 1.6, act: "calendar" }),
  f("board", "لوحة أهدافي", "Goals board", "Hedef panom", "live", 1.3, 0.1, { wall: true, y: 1.6, act: "goals" }),
  f("whiteboard", "سبورة بيضاء", "Whiteboard", "Beyaz tahta", "live", 1.6, 0.1, { wall: true, y: 1.55, act: "whiteboard" }),
  f("cabinet", "خزانة", "Cabinet", "Dolap", "storage", 1, 0.45, { c: "#8a5a3c" }),
  f("drawers", "أدراج", "Drawers", "Çekmece", "storage", 0.8, 0.45, { c: "#a8733f" }),
  f("trunk", "صندوق خشبي", "Wooden trunk", "Sandık", "storage", 0.9, 0.5, { c: "#7d5236" }),
  f("cubes", "رفوف مكعبة", "Cube shelf", "Küp raf", "storage", 1.2, 0.35, { c: "#f2ead9" }),
  f("bed", "سرير", "Bed", "Yatak", "rest", 1.4, 2, { c: "#8B80D6", act: "rest" }),
  f("bed-single", "سرير مفرد", "Single bed", "Tek kişilik yatak", "rest", 1, 2, { c: "#4a7fa8", act: "rest" }),
  f("futon", "فوتون ياباني", "Futon", "Futon", "rest", 1, 2, { c: "#e7a5b8", act: "rest" }),
  f("hammock", "أرجوحة", "Hammock", "Hamak", "rest", 2, 0.8, { c: "#d98a4e", act: "rest" }),
  f("fireplace", "مدفأة", "Fireplace", "Şömine", "rest", 1.5, 0.5, { act: "light" }),
  f("window", "نافذة عريضة", "Wide window", "Geniş pencere", "window", 1.8, 0.12, { wall: true, y: 1.55, act: "window" }),
  f("window-arch", "نافذة مقوسة", "Arched window", "Kemerli pencere", "window", 1, 0.12, { wall: true, y: 1.35, act: "window" }),
  f("window-tall", "نافذة طويلة", "Tall window", "Uzun pencere", "window", 0.8, 0.12, { wall: true, y: 1.35, act: "window" }),
  f("door", "باب خشبي", "Wooden door", "Ahşap kapı", "window", 1, 0.1, { wall: true, y: 1.05, c: "#8a5a3c" }),
  f("door-arch", "باب مقوس", "Arched door", "Kemerli kapı", "window", 1, 0.1, { wall: true, y: 1.05, c: "#4d6a5a" }),
  f("rug", "سجادة مخططة", "Striped rug", "Çizgili halı", "textile", 2, 1.5, { flat: true, c: "#5a4f9e" }),
  f("rug-persian", "سجادة شرقية", "Eastern rug", "Doğu halısı", "textile", 2.6, 1.9, { flat: true, c: "#7c2f3e" }),
  f("rug-round", "سجادة دائرية", "Round rug", "Yuvarlak halı", "textile", 1.8, 1.8, { flat: true, c: "#4d6a5a" }),
  f("curtain", "ستارة", "Curtains", "Perde", "textile", 2, 0.2, { wall: true, y: 1.6, c: "#7c2f3e" }),
  f("tapestry", "نسيج معلق", "Tapestry", "Duvar halısı", "textile", 1.2, 0.1, { wall: true, y: 1.65, c: "#39456b" }),
  f("lamp", "مصباح مكتب", "Desk lamp", "Masa lambası", "light", 0.25, 0.25, { act: "light" }),
  f("floor-lamp", "مصباح أرضي", "Floor lamp", "Lambader", "light", 0.4, 0.4, { act: "light", c: "#f3dcb0" }),
  f("lantern", "فانوس", "Lantern", "Fener", "light", 0.3, 0.3, { act: "light", c: "#ffb35a" }),
  f("string-lights", "حبل أضواء", "String lights", "Işık dizisi", "light", 2.4, 0.1, { wall: true, y: 2.35, act: "light" }),
  f("candles", "شموع", "Candles", "Mumlar", "light", 0.35, 0.3, { act: "light" }),
  f("plant", "نبتة منزلية", "House plant", "Ev bitkisi", "plant", 0.5, 0.5, { c: "#4f7d55" }),
  f("plant-small", "نبتة صغيرة", "Small plant", "Küçük bitki", "plant", 0.3, 0.3, { c: "#76a765" }),
  f("cactus", "صبار", "Cactus", "Kaktüs", "plant", 0.3, 0.3),
  f("jasmine", "ياسمين دمشقي", "Jasmine", "Yasemin", "plant", 0.6, 0.5),
  f("bonsai", "بونساي", "Bonsai", "Bonsai", "plant", 0.5, 0.4),
  f("record", "مشغل أسطوانات", "Record player", "Pikap", "tech", 0.6, 0.45, { act: "sound" }),
  f("speaker", "مكبر صوت", "Speaker", "Hoparlör", "tech", 0.35, 0.35, { act: "sound" }),
  f("tv", "شاشة", "Screen", "Ekran", "tech", 1.4, 0.4, { act: "computer" }),
  f("retro-pc", "حاسوب قديم", "Retro computer", "Retro bilgisayar", "tech", 0.5, 0.5, { act: "computer" }),
  f("piano", "بيانو", "Piano", "Piyano", "tech", 1.5, 0.6, { c: "#22232b", act: "piano" }),
  f("aquarium", "حوض أسماك", "Aquarium", "Akvaryum", "tech", 0.9, 0.4),
  f("telescope", "منظار فلكي", "Telescope", "Teleskop", "tech", 0.8, 0.8, { act: "telescope" }),
  f("picture", "لوحة منظر", "Landscape", "Manzara tablosu", "art", 0.9, 0.08, { wall: true, y: 1.75 }),
  f("picture-2", "لوحة ليلية", "Night painting", "Gece tablosu", "art", 0.7, 0.08, { wall: true, y: 1.75 }),
  f("calligraphy", "لوحة خط عربي", "Arabic calligraphy", "Hat levhası", "art", 0.8, 0.08, { wall: true, y: 1.75 }),
  f("globe", "كرة أرضية", "Globe", "Küre", "art", 0.35, 0.35, { act: "globe" }),
  f("vase", "مزهرية", "Vase", "Vazo", "art", 0.3, 0.3, { c: "#4a7fa8" }),
  f("cat-bed", "قط نائم", "Sleeping cat", "Uyuyan kedi", "art", 0.6, 0.5, { c: "#d98a4e" }),
  f("fountain", "بحرة دمشقية", "Damascene fountain", "Şam havuzu", "art", 1.4, 1.4),
  f("counter", "منضدة مقهى", "Café counter", "Kafe tezgâhı", "cafe", 2, 0.6, { c: "#6b4a36" }),
  f("espresso", "آلة قهوة", "Coffee machine", "Kahve makinesi", "cafe", 0.6, 0.4, { act: "coffee" }),
  f("teaset", "طقم شاي", "Tea set", "Çay takımı", "cafe", 0.5, 0.4, { act: "coffee" }),
  f("menu", "لوح القائمة", "Menu board", "Menü tahtası", "cafe", 0.6, 0.4),
  f("pastry", "ركن الحلويات", "Pastry case", "Pasta vitrini", "cafe", 1, 0.5),
  f("my-art", "لوحة رسمتها", "A picture I drew", "Çizdiğim tablo", "art", 1, 0.08, { wall: true, y: 1.75 }),
  f("my-model", "نموذج استوردته", "A model I imported", "İçe aktardığım model", "art", 0.9, 0.9),
  f("partition", "حاجز خشبي", "Folding screen", "Paravan", "storage", 1.5, 0.3, { c: "#6b4a36" }),
  f("column", "عمود رخامي", "Marble column", "Mermer sütun", "storage", 0.5, 0.5),
  f("stairs", "درج إلى الطابق التالي", "Stairs to the next floor", "Üst kata merdiven", "storage", 1, 2.4, { c: "#8a5a3c" }),
];
export const furn = (id: string) => FURN.find((x) => x.id === id);
export const FLOORS: { id: string; name: L; c: string }[] = [
  { id: "oak", name: l("بلوط", "Oak", "Meşe"), c: "#a8733f" },
  { id: "walnut", name: l("جوز", "Walnut", "Ceviz"), c: "#6b4630" },
  { id: "tatami", name: l("تاتامي", "Tatami", "Tatami"), c: "#b5b57a" },
  { id: "marble", name: l("رخام", "Marble", "Mermer"), c: "#e9e4da" },
  { id: "damascus", name: l("بلاط دمشقي", "Damascene tile", "Şam karosu"), c: "#4a7fa8" },
  { id: "stone", name: l("حجر", "Stone", "Taş"), c: "#8f8f96" },
  { id: "carpet", name: l("موكيت", "Carpet", "Halıfleks"), c: "#5a4f7e" },
];
export const WALLS: { id: string; name: L; c: string }[] = [
  { id: "plaster", name: l("جص دافئ", "Warm plaster", "Sıcak sıva"), c: "#eadcc4" },
  { id: "lavender", name: l("خزامى", "Lavender", "Lavanta"), c: "#a9a0dc" },
  { id: "night", name: l("أزرق ليلي", "Night blue", "Gece mavisi"), c: "#39456b" },
  { id: "sage", name: l("أخضر هادئ", "Sage", "Adaçayı"), c: "#a5b99a" },
  { id: "rose", name: l("وردي", "Rose", "Gül kurusu"), c: "#dcaeb0" },
  { id: "wood", name: l("خشب", "Wood panels", "Ahşap"), c: "#8a5a3c" },
  { id: "brick", name: l("طوب", "Brick", "Tuğla"), c: "#a85a46" },
  { id: "paper", name: l("ورق زهور", "Floral paper", "Çiçekli kâğıt"), c: "#efe2cf" },
  { id: "ablaq", name: l("أبلق دمشقي", "Ablaq stripes", "Ablak"), c: "#d9b98a" },
];
/** هل تتداخل القطعة مع غيرها؟ السجاد وما على الجدار لا يمنع. */
export function collides(it: PlacedItem, items: PlacedItem[]) {
  const a = furn(it.kind); if (!a || a.flat || a.wall) return false; const box = (i: PlacedItem, d: Furn) => (i.rot % 2 ? [d.d, d.w] : [d.w, d.d]), [aw, ad] = box(it, a), small = (d: Furn) => Math.max(d.w, d.d) <= 0.5;
  return items.some((o) => { const b = furn(o.kind); if (!b || o.id === it.id || o.floor !== it.floor || b.flat || b.wall || small(a) || small(b) || a.seat || b.seat) return false; const [bw, bd] = box(o, b); return Math.abs(it.x - o.x) < (aw + bw) / 2 - 0.06 && Math.abs(it.z - o.z) < (ad + bd) / 2 - 0.06; });
}
