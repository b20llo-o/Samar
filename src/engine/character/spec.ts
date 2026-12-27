import { l, type L } from "@/lib/i18n";
import type { Look } from "./models";

export type ArtStyle = "retro" | "modern" | "chibi" | "manga" | "pixel" | "3d";
export type Garment = { id: string; color: string; color2: string; pattern: string };
export type CharacterSpec = {
  id: string; name: string; style: ArtStyle;
  sex: "male" | "female" | "custom"; age: number;
  body: { height: number; build: number; shoulders: number; limbs: number };
  skin: { color: string; freckles: number; moles: number };
  face: { jaw: number; cheeks: number; chin: number; forehead: number };
  eyes: { shape: number; size: number; color: string; color2: string; iris: number; lashes: number; tilt: number };
  nose: { shape: number; size: number };
  mouth: { width: number; full: number; smile: number };
  brows: { thick: number; arch: number; color: string };
  hair: { fringe: number; back: number; side: number; extra: number; length: number; density: number; color: string; tip: string };
  beard: { shape: number; density: number };
  voice: { pitch: number; rate: number; lang: string };
  motion: { walk: number; sit: number; gesture: number };
  top: Garment; bottom: Garment; outer: Garment; head: Garment; shoes: Garment;
  accessories: string[]; accent: string;
  /** نموذج أنمي جاهز. يُختار تلقائيًا إن غاب، و"drawn" للشخصية المفصّلة يدويًا. */
  model?: string; look?: Look;
};
const g = (id: string, color = "#ffffff", color2 = "#8B80D6", pattern = "plain"): Garment => ({ id, color, color2, pattern });

export const DEFAULT_CHARACTER: CharacterSpec = {
  id: "samar", name: "سَمَر", style: "modern", sex: "female", age: 0.35,
  body: { height: 0.5, build: 0.4, shoulders: 0.4, limbs: 0.5 },
  skin: { color: "#f3cdb0", freckles: 0, moles: 0 },
  face: { jaw: 0.4, cheeks: 0.5, chin: 0.45, forehead: 0.5 },
  eyes: { shape: 0, size: 0.6, color: "#8a5a2b", color2: "#8a5a2b", iris: 0, lashes: 0.6, tilt: 0.5 },
  nose: { shape: 0, size: 0.4 }, mouth: { width: 0.45, full: 0.4, smile: 0.6 },
  brows: { thick: 0.4, arch: 0.5, color: "#3a2a2a" },
  hair: { fringe: 2, back: 3, side: 1, extra: 0, length: 0.45, density: 0.6, color: "#3b2a33", tip: "#6a4350" },
  beard: { shape: 0, density: 0.6 }, voice: { pitch: 1.1, rate: 1, lang: "ar" }, motion: { walk: 0, sit: 0, gesture: 0 },
  top: g("shirt", "#f2ead9", "#c9b48c"), bottom: g("pleated-long", "#39456b", "#8B80D6"), outer: g("cardigan", "#4d6a5a", "#F5C26B"), head: g("none"), shoes: g("loafers", "#5a3a2c"),
  accessories: [], accent: "#F5C26B", model: "hana", look: { skirt: "#39456b" },
};

export const FRINGES: L[] = [l("بلا غرة", "None", "Kâkülsüz"), l("مستقيمة", "Straight", "Düz"), l("مائلة", "Swept", "Yana taralı"), l("مفروقة", "Curtain", "Ortadan ayrık"), l("شائكة", "Spiky", "Dikenli"), l("خفيفة", "Wispy", "Seyrek"), l("بين العينين", "Between eyes", "Göz arası"), l("كثيفة طويلة", "Long heavy", "Uzun gür"), l("مرفوعة", "Swept back", "Geriye taralı"), l("نصف مغطاة", "Over one eye", "Tek göz üstü")];
export const BACKS: L[] = [l("قصير جدًا", "Buzz", "Çok kısa"), l("قصير", "Short", "Kısa"), l("شائك", "Spiky", "Dikenli"), l("منسدل", "Straight", "Düz"), l("مموج", "Wavy", "Dalgalı"), l("مجعد", "Curly", "Kıvırcık"), l("بوب", "Bob", "Küt"), l("ذيل حصان", "Ponytail", "At kuyruğu"), l("ذيلان", "Twin tails", "Çift kuyruk"), l("كعكة", "Bun", "Topuz"), l("كعكتان", "Twin buns", "Çift topuz"), l("ضفيرة", "Braid", "Örgü"), l("ضفيرتان", "Twin braids", "Çift örgü"), l("ذيل منخفض", "Low tail", "Alçak kuyruk"), l("ذيل جانبي", "Side tail", "Yan kuyruk"), l("أفرو", "Afro", "Afro")];
export const SIDES: L[] = [l("بلا", "None", "Yok"), l("خصل قصيرة", "Short locks", "Kısa tutam"), l("خصل طويلة", "Long locks", "Uzun tutam"), l("هيمه", "Hime cut", "Hime"), l("متموجة", "Wavy", "Dalgalı"), l("غير متماثلة", "Asymmetric", "Asimetrik")];
export const EXTRAS: L[] = [l("بلا", "None", "Yok"), l("خصلة قائمة", "Ahoge", "Asi tutam"), l("خصلتان", "Double ahoge", "Çift asi tutam"), l("خصلة ملونة", "Coloured streak", "Renkli tutam"), l("أطراف متطايرة", "Flicked ends", "Kıvrık uçlar")];
export const EYE_SHAPES: L[] = [l("مستديرة", "Round", "Yuvarlak"), l("لوزية", "Almond", "Badem"), l("حادة", "Sharp", "Keskin"), l("ناعسة", "Sleepy", "Uykulu"), l("متدلية", "Droopy", "Düşük"), l("قططية", "Cat", "Kedi"), l("واسعة", "Wide", "İri"), l("هادئة", "Calm", "Sakin")];
export const IRISES: L[] = [l("متدرجة", "Gradient", "Geçişli"), l("نجمة", "Star", "Yıldız"), l("حلقة", "Ring", "Halka"), l("زهرة", "Flower", "Çiçek"), l("هلال", "Crescent", "Hilal"), l("كون", "Galaxy", "Galaksi")];
export const NOSES: L[] = [l("نقطة", "Dot", "Nokta"), l("ظل", "Shadow", "Gölge"), l("خط", "Line", "Çizgi"), l("معقوف", "Aquiline", "Kemerli")];
export const BEARDS: L[] = [l("بلا", "None", "Yok"), l("خفيفة", "Stubble", "Kirli sakal"), l("شارب", "Moustache", "Bıyık"), l("سكسوكة", "Goatee", "Keçi sakalı"), l("كاملة", "Full", "Tam"), l("طويلة", "Long", "Uzun")];
export const WALKS: L[] = [l("هادئ", "Calm", "Sakin"), l("نشيط", "Lively", "Canlı"), l("واثق", "Confident", "Kendinden emin"), l("خجول", "Shy", "Çekingen")];
export const SITS: L[] = [l("معتدل", "Upright", "Dik"), l("مائل للأمام", "Leaning in", "Öne eğik"), l("مسترخٍ", "Relaxed", "Rahat")];
export const GESTURES: L[] = [l("تلويح", "Wave", "El sallama"), l("يد على القلب", "Hand on heart", "El kalpte"), l("انحناءة", "Bow", "Selam"), l("تفكير", "Think", "Düşünme"), l("احتفال", "Cheer", "Sevinç")];
export const STYLES: { id: ArtStyle; name: string }[] = [{ id: "retro", name: "Retro Anime" }, { id: "modern", name: "Modern Anime" }, { id: "chibi", name: "Chibi" }, { id: "manga", name: "Manga" }, { id: "pixel", name: "Pixel Art" }, { id: "3d", name: "3D Anime" }];
export const SKINS = ["#fbe3d3", "#f7d7c0", "#f3cdb0", "#e8b993", "#d9a27a", "#c58a62", "#a86f4c", "#8a563a", "#6b402b", "#4d2d20"];
export const HAIR_COLORS = ["#1c1a22", "#2b2230", "#3b2a33", "#5a3b2e", "#7d5236", "#a8733f", "#d9b06a", "#efe0b8", "#c4553d", "#8a2f3c", "#e59ab5", "#8B80D6", "#4a5fb0", "#3f8f9a", "#5d9a6a", "#d8dbe6", "#8f93a3"];
export const EYE_COLORS = ["#2a2020", "#5b3a22", "#8a5a2b", "#b98336", "#5c8a4a", "#2f8f82", "#3d7fc4", "#4b57c9", "#8B80D6", "#b3558f", "#c23b43", "#8d97a8"];
export const CLOTH_COLORS = ["#F7F7FF", "#f2ead9", "#d9cdb8", "#F5C26B", "#d98a4e", "#b5483f", "#7c2f3e", "#e7a5b8", "#8B80D6", "#5a4f9e", "#39456b", "#1B2235", "#4a7fa8", "#9cc3d6", "#4d6a5a", "#7fa56f", "#6b4a36", "#3c2b26", "#7d8291", "#22232b"];

export type Tag = "japanese" | "arab" | "ottoman" | "european" | "historical" | "academic" | "fantasy" | "modern" | "modest" | "winter" | "summer";
export const TAGS: { id: Tag; name: L }[] = [
  { id: "japanese", name: l("يابانية", "Japanese", "Japon") }, { id: "arab", name: l("عربية", "Arab", "Arap") }, { id: "ottoman", name: l("عثمانية", "Ottoman", "Osmanlı") }, { id: "european", name: l("أوروبية", "European", "Avrupa") },
  { id: "historical", name: l("تاريخية", "Historical", "Tarihî") }, { id: "academic", name: l("جامعية", "Academic", "Akademik") }, { id: "fantasy", name: l("خيالية", "Fantasy", "Fantastik") }, { id: "modern", name: l("حديثة", "Modern", "Modern") },
  { id: "modest", name: l("محتشمة", "Modest", "Tesettür") }, { id: "winter", name: l("شتوية", "Winter", "Kışlık") }, { id: "summer", name: l("صيفية", "Summer", "Yazlık") },
];

/** شكل القطعة رقميًا: يبني المحرك أي قطعة من هذه القياسات، فإضافة ملابس جديدة سطر واحد. */
export type Shape = {
  sleeve?: number; loose?: number; hem?: number; neck?: "crew" | "collar" | "v" | "high" | "sailor" | "kimono" | "hood";
  len?: number; flare?: number; skirt?: boolean; pleats?: number; open?: number; belt?: boolean; trim?: boolean; tall?: number; wide?: number; sleeveWide?: number;
};
export type Item = { id: string; name: L; tags: Tag[]; s: Shape };
const it = (id: string, ar: string, en: string, tr: string, tags: Tag[], s: Shape): Item => ({ id, name: l(ar, en, tr), tags, s });

export const TOPS: Item[] = [
  it("shirt", "قميص", "Shirt", "Gömlek", ["modern", "academic", "modest"], { sleeve: 1, neck: "collar", hem: 0.1 }),
  it("tee", "تيشيرت", "T-shirt", "Tişört", ["modern", "summer"], { sleeve: 0.42, neck: "crew", hem: 0.12, loose: 0.25 }),
  it("tee-long", "قميص قطني طويل", "Long tee", "Uzun tişört", ["modern", "modest"], { sleeve: 1, neck: "crew", hem: 0.2, loose: 0.3 }),
  it("polo", "بولو", "Polo", "Polo", ["modern", "summer"], { sleeve: 0.42, neck: "collar", hem: 0.1, trim: true }),
  it("sweater", "كنزة صوف", "Sweater", "Kazak", ["winter", "modern", "modest"], { sleeve: 1, neck: "crew", hem: 0.12, loose: 0.5, trim: true }),
  it("turtleneck", "ياقة عالية", "Turtleneck", "Balıkçı yaka", ["winter", "modern", "modest"], { sleeve: 1, neck: "high", hem: 0.1, loose: 0.15 }),
  it("sailor", "زي بحري مدرسي", "Sailor uniform", "Denizci üniforması", ["japanese", "academic"], { sleeve: 1, neck: "sailor", hem: 0.06, loose: 0.2 }),
  it("school", "قميص مدرسي بربطة", "School shirt", "Okul gömleği", ["japanese", "academic"], { sleeve: 1, neck: "collar", hem: 0.08 }),
  it("yukata", "يوكاتا", "Yukata", "Yukata", ["japanese", "summer", "historical", "modest"], { sleeve: 0.95, sleeveWide: 1, neck: "kimono", hem: 0.86, belt: true, loose: 0.2, flare: 0.1 }),
  it("kimono", "كيمونو", "Kimono", "Kimono", ["japanese", "historical", "modest"], { sleeve: 1, sleeveWide: 1.6, neck: "kimono", hem: 0.94, belt: true, loose: 0.3, flare: 0.12 }),
  it("thobe", "ثوب", "Thobe", "Entari", ["arab", "modest"], { sleeve: 1, neck: "high", hem: 0.93, loose: 0.35, flare: 0.22, sleeveWide: 0.15 }),
  it("damascene", "ثوب دمشقي مطرّز", "Damascene dress", "Şam elbisesi", ["arab", "historical", "modest"], { sleeve: 1, neck: "crew", hem: 0.92, loose: 0.25, flare: 0.5, belt: true, trim: true, sleeveWide: 0.4 }),
  it("jalabiya", "جلابية", "Jalabiya", "Celabiye", ["arab", "modest", "summer"], { sleeve: 1, neck: "v", hem: 0.92, loose: 0.45, flare: 0.35, trim: true, sleeveWide: 0.5 }),
  it("entari", "إنتاري عثماني", "Ottoman entari", "Osmanlı entarisi", ["ottoman", "historical", "modest"], { sleeve: 1, neck: "v", hem: 0.9, loose: 0.3, flare: 0.4, belt: true, trim: true, sleeveWide: 0.7 }),
  it("medieval", "رداء أوروبي", "Tunic", "Tunik", ["european", "historical"], { sleeve: 1, neck: "v", hem: 0.42, loose: 0.35, flare: 0.25, belt: true, trim: true }),
  it("victorian", "فستان فيكتوري", "Victorian dress", "Viktorya elbisesi", ["european", "historical", "modest"], { sleeve: 1, neck: "high", hem: 0.94, loose: 0.1, flare: 0.95, belt: true, sleeveWide: 0.25 }),
  it("dress", "فستان صيفي", "Summer dress", "Yazlık elbise", ["modern", "summer"], { sleeve: 0.38, neck: "crew", hem: 0.6, loose: 0.1, flare: 0.65, belt: true }),
  it("maxi", "فستان طويل", "Maxi dress", "Uzun elbise", ["modern", "modest"], { sleeve: 1, neck: "crew", hem: 0.93, loose: 0.2, flare: 0.6 }),
  it("mage", "رداء ساحر", "Mage robe", "Büyücü cübbesi", ["fantasy"], { sleeve: 1, neck: "v", hem: 0.94, loose: 0.4, flare: 0.55, belt: true, trim: true, sleeveWide: 1.1 }),
  it("elf", "سترة الغابة", "Forest tunic", "Orman tuniği", ["fantasy"], { sleeve: 1, neck: "v", hem: 0.34, loose: 0.2, flare: 0.3, belt: true, trim: true }),
  it("hoodie", "هودي", "Hoodie", "Kapüşonlu", ["modern", "winter"], { sleeve: 1, neck: "hood", hem: 0.16, loose: 0.75, sleeveWide: 0.15 }),
];
export const BOTTOMS: Item[] = [
  it("trousers", "بنطال", "Trousers", "Pantolon", ["modern", "academic"], { len: 1, wide: 0.3 }), it("jeans", "جينز", "Jeans", "Kot", ["modern"], { len: 1, wide: 0.15 }),
  it("wide", "بنطال واسع", "Wide trousers", "Bol pantolon", ["modern", "modest"], { len: 1, wide: 0.95 }), it("cargo", "بنطال عملي", "Cargo", "Kargo pantolon", ["modern"], { len: 0.97, wide: 0.6 }),
  it("knee", "شورت للركبة", "Knee shorts", "Diz üstü şort", ["modern", "summer"], { len: 0.52, wide: 0.5 }), it("shalwar", "سروال عثماني", "Şalvar", "Şalvar", ["ottoman", "historical", "modest"], { len: 0.94, wide: 1.5 }),
  it("hakama", "هاكاما", "Hakama", "Hakama", ["japanese", "historical", "modest"], { skirt: true, len: 0.95, flare: 0.5, pleats: 10 }),
  it("pleated", "تنورة مدرسية", "School skirt", "Okul eteği", ["japanese", "academic"], { skirt: true, len: 0.8, flare: 0.4, pleats: 18 }), it("pleated-long", "تنورة طويلة بثنيات", "Long pleated skirt", "Uzun pileli etek", ["modern", "modest", "academic"], { skirt: true, len: 0.88, flare: 0.45, pleats: 18 }),
  it("straight", "تنورة مستقيمة", "Straight skirt", "Düz etek", ["modern", "modest"], { skirt: true, len: 0.92, flare: 0.12 }), it("ruffle", "تنورة واسعة", "Full skirt", "Kloş etek", ["european", "historical"], { skirt: true, len: 0.92, flare: 0.95, pleats: 9 }),
];
export const OUTERS: Item[] = [
  it("none", "بلا", "None", "Yok", [], {}), it("cardigan", "كارديغان", "Cardigan", "Hırka", ["modern", "academic", "winter"], { sleeve: 0.97, hem: 0.18, loose: 0.6, open: 0.32 }),
  it("blazer", "بليزر", "Blazer", "Blazer", ["academic", "modern", "european"], { sleeve: 0.95, hem: 0.2, loose: 0.35, open: 0.22, trim: true }), it("jacket", "سترة جامعية", "Varsity jacket", "Kolej ceketi", ["modern", "academic"], { sleeve: 0.95, hem: 0.1, loose: 0.8, open: 0.3, trim: true }),
  it("coat", "معطف شتوي", "Winter coat", "Kışlık palto", ["winter", "modern", "modest"], { sleeve: 1, hem: 0.62, loose: 0.75, open: 0.16, flare: 0.25 }), it("puffer", "سترة منفوخة", "Puffer", "Şişme mont", ["winter", "modern"], { sleeve: 1, hem: 0.16, loose: 1.5, open: 0.12, neck: "high" }),
  it("gown", "روب التخرج", "Graduation gown", "Mezuniyet cübbesi", ["academic", "modest"], { sleeve: 0.95, hem: 0.86, loose: 0.8, open: 0.2, flare: 0.4, sleeveWide: 1.3, trim: true }), it("haori", "هاوري", "Haori", "Haori", ["japanese", "historical"], { sleeve: 0.95, hem: 0.46, loose: 0.6, open: 0.35, sleeveWide: 1.5 }),
  it("abaya", "عباءة", "Abaya", "Abaya", ["arab", "modest"], { sleeve: 1, hem: 0.95, loose: 0.8, open: 0.05, flare: 0.5, sleeveWide: 0.8, trim: true }), it("bisht", "بشت", "Bisht", "Bişt", ["arab", "historical", "modest"], { sleeve: 0.8, hem: 0.93, loose: 1, open: 0.4, flare: 0.35, sleeveWide: 1.8, trim: true }),
  it("kaftan", "قفطان", "Kaftan", "Kaftan", ["ottoman", "historical", "modest"], { sleeve: 0.98, hem: 0.93, loose: 0.65, open: 0.26, flare: 0.55, sleeveWide: 1, trim: true }), it("vest", "صدرية", "Vest", "Yelek", ["ottoman", "european", "academic"], { sleeve: 0, hem: 0.1, loose: 0.35, open: 0.25, trim: true }),
  it("cloak", "عباءة المسافر", "Traveller's cloak", "Gezgin pelerini", ["fantasy", "european", "historical"], { sleeve: 0, hem: 0.85, loose: 1.8, open: 0.4, flare: 0.8, trim: true }), it("robe", "روب الأكاديمية", "Academy robe", "Akademi cübbesi", ["fantasy", "academic"], { sleeve: 1, hem: 0.88, loose: 0.7, open: 0.3, flare: 0.5, sleeveWide: 1.2, trim: true }),
];
export const HEADS: Item[] = [
  it("none", "بلا", "None", "Yok", [], {}), it("hijab", "حجاب", "Hijab", "Başörtüsü", ["arab", "modest", "modern"], {}), it("hijab-long", "خمار", "Khimar", "Uzun başörtüsü", ["arab", "modest"], { len: 1 }),
  it("niqab", "نقاب", "Niqab", "Peçe", ["arab", "modest"], { len: 0.6 }), it("shayla", "شيلة", "Shayla", "Şayla", ["arab", "modest"], { open: 1 }), it("ghutra", "غترة وعقال", "Ghutra and agal", "Kefiye ve agel", ["arab"], { len: 0.5 }),
  it("fez", "طربوش", "Tarboosh", "Fes", ["ottoman", "arab", "historical"], {}), it("turban", "عمامة", "Turban", "Sarık", ["ottoman", "arab", "historical"], {}), it("taqiyah", "طاقية", "Taqiyah", "Takke", ["arab", "modest"], {}),
  it("beret", "بيريه", "Beret", "Bere", ["european", "modern"], {}), it("beanie", "قبعة صوف", "Beanie", "Yün bere", ["winter", "modern"], {}), it("cap", "كاب", "Cap", "Şapka", ["modern", "summer"], {}),
  it("straw", "قبعة قش", "Straw hat", "Hasır şapka", ["summer", "european"], {}), it("witch", "قبعة ساحر", "Witch hat", "Büyücü şapkası", ["fantasy"], {}), it("grad", "قبعة التخرج", "Mortarboard", "Mezuniyet kepi", ["academic"], {}), it("crown", "تاج", "Crown", "Taç", ["fantasy", "historical"], {}),
];
export const SHOES: Item[] = [
  it("sneakers", "حذاء رياضي", "Sneakers", "Spor ayakkabı", ["modern"], {}), it("loafers", "حذاء كلاسيكي", "Loafers", "Loafer", ["academic", "modern"], {}), it("boots", "جزمة", "Boots", "Bot", ["winter", "european", "fantasy"], { tall: 0.45 }), it("tall-boots", "جزمة طويلة", "Tall boots", "Uzun çizme", ["european", "historical"], { tall: 0.8 }), it("sandals", "صندل", "Sandals", "Sandalet", ["summer", "arab"], {}), it("geta", "غيتا", "Geta", "Geta", ["japanese"], {}), it("slippers", "خف منزلي", "Slippers", "Terlik", ["modern"], {}),
];
export const ACCESSORIES: { id: string; name: L; icon: string }[] = [
  { id: "glasses", icon: "👓", name: l("نظارة مستديرة", "Round glasses", "Yuvarlak gözlük") }, { id: "glasses-square", icon: "🕶️", name: l("نظارة مربعة", "Square glasses", "Kare gözlük") }, { id: "headphones", icon: "🎧", name: l("سماعة رأس", "Headphones", "Kulaklık") }, { id: "scarf", icon: "🧣", name: l("وشاح", "Scarf", "Atkı") },
  { id: "tie", icon: "👔", name: l("ربطة عنق", "Tie", "Kravat") }, { id: "bow", icon: "🎀", name: l("شريطة عنق", "Neck bow", "Boyun fiyongu") }, { id: "hairbow", icon: "🎗️", name: l("شريطة شعر", "Hair bow", "Saç fiyongu") }, { id: "flower", icon: "🌼", name: l("ياسمينة في الشعر", "Jasmine flower", "Yasemin çiçeği") }, { id: "earrings", icon: "💎", name: l("قرطان", "Earrings", "Küpe") }, { id: "backpack", icon: "🎒", name: l("حقيبة ظهر", "Backpack", "Sırt çantası") }, { id: "satchel", icon: "👜", name: l("حقيبة كتف", "Satchel", "Omuz çantası") }, { id: "watch", icon: "⌚", name: l("ساعة يد", "Wristwatch", "Kol saati") },
  { id: "cat-ears", icon: "🐱", name: l("أذنا قط", "Cat ears", "Kedi kulakları") }, { id: "horns", icon: "🐏", name: l("قرنان", "Horns", "Boynuz") }, { id: "halo", icon: "😇", name: l("هالة", "Halo", "Hale") }, { id: "wings", icon: "🪽", name: l("جناحان", "Wings", "Kanatlar") }, { id: "gloves", icon: "🧤", name: l("قفازان", "Gloves", "Eldiven") }, { id: "necklace", icon: "📿", name: l("قلادة", "Necklace", "Kolye") },
];
export const PATTERNS: { id: string; name: L }[] = [
  { id: "plain", name: l("سادة", "Plain", "Düz") }, { id: "stripes", name: l("مخطط", "Stripes", "Çizgili") }, { id: "plaid", name: l("كاروهات", "Plaid", "Ekose") }, { id: "dots", name: l("منقط", "Dots", "Puantiye") }, { id: "stars", name: l("نجوم", "Stars", "Yıldızlı") }, { id: "floral", name: l("زهور", "Floral", "Çiçekli") }, { id: "arabesque", name: l("زخرفة هندسية", "Geometric", "Geometrik") }, { id: "waves", name: l("أمواج", "Waves", "Dalgalı") },
];
/** عدد التركيبات الفعلية من الخيارات المنفصلة وحدها، دون المنزلقات المتصلة. */
export const combinations = () => {
  const cl = CLOTH_COLORS.length * PATTERNS.length;
  return FRINGES.length * BACKS.length * SIDES.length * EXTRAS.length * HAIR_COLORS.length * EYE_SHAPES.length * IRISES.length * EYE_COLORS.length * SKINS.length * BEARDS.length * NOSES.length * TOPS.length * cl * BOTTOMS.length * cl * OUTERS.length * HEADS.length;
};
const pick = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
export function randomCharacter(id: string, r: () => number = Math.random): CharacterSpec {
  const sex = r() < 0.5 ? "male" : "female";
  const hair = pick(HAIR_COLORS, r);
  const mk = (list: Item[]) => ({ id: pick(list, r).id, color: pick(CLOTH_COLORS, r), color2: pick(CLOTH_COLORS, r), pattern: r() < 0.65 ? "plain" : pick(PATTERNS, r).id });
  const heads = sex === "male" ? ["fez", "turban", "beanie", "cap", "ghutra", "beret"] : ["hijab", "shayla", "beret", "beanie", "straw"];
  return {
    ...DEFAULT_CHARACTER, model: undefined, look: undefined, id, name: "", sex, age: 0.2 + r() * 0.6, body: { height: r(), build: r(), shoulders: r(), limbs: r() }, skin: { color: pick(SKINS, r), freckles: r() < 0.2 ? r() : 0, moles: r() < 0.2 ? 1 : 0 },
    face: { jaw: r(), cheeks: r(), chin: r(), forehead: r() }, eyes: { shape: Math.floor(r() * EYE_SHAPES.length), size: 0.35 + r() * 0.5, color: pick(EYE_COLORS, r), color2: "", iris: r() < 0.75 ? 0 : Math.floor(r() * IRISES.length), lashes: sex === "male" ? r() * 0.35 : 0.4 + r() * 0.6, tilt: r() },
    brows: { thick: sex === "male" ? 0.5 + r() * 0.5 : r() * 0.6, arch: r(), color: hair }, mouth: { width: r(), full: r(), smile: 0.3 + r() * 0.7 }, nose: { shape: Math.floor(r() * 3), size: r() },
    hair: { fringe: Math.floor(r() * FRINGES.length), back: sex === "male" ? pick([1, 1, 2, 2, 5, 13], r) : 1 + Math.floor(r() * (BACKS.length - 1)), side: Math.floor(r() * SIDES.length), extra: r() < 0.65 ? 0 : Math.floor(r() * EXTRAS.length), length: 0.2 + r() * 0.7, density: 0.4 + r() * 0.5, color: hair, tip: r() < 0.6 ? hair : pick(HAIR_COLORS, r) },
    beard: { shape: sex === "male" && r() < 0.35 ? 1 + Math.floor(r() * 5) : 0, density: r() },
    top: mk(TOPS), bottom: mk(BOTTOMS), outer: r() < 0.5 ? { ...DEFAULT_CHARACTER.outer, id: "none" } : mk(OUTERS), head: r() < 0.7 ? { ...DEFAULT_CHARACTER.head } : { ...mk(HEADS), id: pick(heads, r) }, shoes: mk(SHOES),
    accessories: ACCESSORIES.filter(() => r() < 0.08).map((a) => a.id),
  };
}
