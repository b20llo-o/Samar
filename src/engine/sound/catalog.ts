import { l, type L } from "@/lib/i18n";
export type SoundId = "rain" | "fire" | "wind" | "thunder" | "waves" | "cafe" | "pages" | "keyboard" | "birds" | "train" | "clock" | "music" | "crickets" | "fountain" | "gulls" | "hum" | "snow" | "leaves" | "purr" | "pencil" | "stream" | "bells" | "oud" | "piano" | "brown" | "pink" | "kettle" | "heartbeat" | "custom";
export type Mix = Partial<Record<SoundId, number>>;
/** pos: موضع المصدر الافتراضي حول المستمع بالأمتار. outside: يُكتم عند إغلاق النافذة. */
export const SOUNDS: { id: SoundId; name: L; icon: string; pos: [number, number, number]; outside?: boolean; core?: boolean }[] = [
  { id: "rain", icon: "CloudRain", core: true, outside: true, pos: [0, 2, -3], name: l("المطر", "Rain", "Yağmur") }, { id: "fire", icon: "Flame", core: true, pos: [2.5, 0, -1], name: l("نار المخيم", "Campfire", "Kamp ateşi") },
  { id: "wind", icon: "Wind", core: true, outside: true, pos: [-3, 2, -3], name: l("الرياح", "Wind", "Rüzgâr") }, { id: "thunder", icon: "CloudLightning", core: true, outside: true, pos: [4, 6, -12], name: l("الرعد", "Thunder", "Gök gürültüsü") },
  { id: "waves", icon: "Waves", core: true, outside: true, pos: [0, 0, -6], name: l("أمواج البحر", "Sea waves", "Deniz dalgaları") }, { id: "cafe", icon: "Coffee", core: true, pos: [-3, 0, 2], name: l("المقهى", "Café", "Kafe") },
  { id: "pages", icon: "BookOpen", core: true, pos: [0.5, 0, -0.6], name: l("تقليب الكتب", "Turning pages", "Sayfa çevirme") }, { id: "keyboard", icon: "Keyboard", core: true, pos: [-0.8, 0, -0.8], name: l("لوحة المفاتيح", "Keyboard", "Klavye") },
  { id: "birds", icon: "Bird", core: true, outside: true, pos: [3, 3, -4], name: l("الطيور", "Birds", "Kuşlar") }, { id: "train", icon: "TrainFront", core: true, pos: [0, -1, 1], name: l("القطار", "Train", "Tren") },
  { id: "clock", icon: "Clock", core: true, pos: [-2, 1.5, -2], name: l("دقات الساعة", "Clock ticking", "Saat tik takları") }, { id: "music", icon: "Music", core: true, pos: [1.5, 0.5, 1], name: l("موسيقى هادئة", "Calm music", "Sakin müzik") },
  { id: "crickets", icon: "Bug", outside: true, pos: [-4, 0, -4], name: l("حشرات الليل", "Night insects", "Gece böcekleri") }, { id: "fountain", icon: "Droplets", pos: [2, 0, -2], name: l("البحرة", "Courtyard fountain", "Avlu havuzu") }, { id: "gulls", icon: "Feather", outside: true, pos: [4, 5, -8], name: l("النوارس", "Seagulls", "Martılar") }, { id: "hum", icon: "Orbit", pos: [0, 0, 2], name: l("طنين المحطة", "Station hum", "İstasyon uğultusu") },
  { id: "snow", icon: "Snowflake", outside: true, pos: [0, 0, -3], name: l("خطى على الثلج", "Snow steps", "Karda adımlar") }, { id: "leaves", icon: "Leaf", outside: true, pos: [-2, 2, -3], name: l("حفيف الأوراق", "Rustling leaves", "Yaprak hışırtısı") }, { id: "stream", icon: "Waves", outside: true, pos: [-3, 0, -2], name: l("جدول ماء", "Stream", "Dere") }, { id: "purr", icon: "Cat", pos: [0.6, -0.2, 0.4], name: l("خرخرة القط", "Cat purring", "Kedi mırıltısı") },
  { id: "pencil", icon: "Pencil", pos: [0.3, 0, -0.5], name: l("قلم على ورق", "Pencil on paper", "Kâğıtta kalem") }, { id: "kettle", icon: "CupSoda", pos: [-2, 0, -1], name: l("غليان الماء", "Kettle", "Çaydanlık") }, { id: "bells", icon: "Bell", outside: true, pos: [-5, 4, -8], name: l("أجراس الريح", "Wind chimes", "Rüzgâr çanı") }, { id: "oud", icon: "Guitar", pos: [-1.5, 0.3, 1], name: l("عود", "Oud", "Ud") },
  { id: "piano", icon: "Piano", pos: [2, 0.5, 1.5], name: l("بيانو", "Piano", "Piyano") }, { id: "heartbeat", icon: "HeartPulse", pos: [0, 0, 0.2], name: l("نبض خافت", "Soft pulse", "Hafif nabız") }, { id: "brown", icon: "AudioLines", pos: [0, 0, 1], name: l("ضجيج بني", "Brown noise", "Kahverengi gürültü") }, { id: "pink", icon: "AudioWaveform", pos: [0, 0, 1], name: l("ضجيج وردي", "Pink noise", "Pembe gürültü") }, { id: "custom", icon: "Brush", pos: [-1, 0.5, -1.5], name: l("صوت من صنعي", "My own sound", "Benim sesim") },
];
/** المستويات كما وردت في الوصف. */
export const DEFAULT_MIX: Mix = { rain: 68, fire: 35, wind: 15, thunder: 10, waves: 0, cafe: 0, pages: 20, keyboard: 10, birds: 0, train: 0, clock: 5, music: 25 };
export const PRESETS: { id: string; name: L; mix: Mix }[] = [
  { id: "winter", name: l("ليلة شتوية", "Winter night", "Kış gecesi"), mix: { fire: 60, wind: 35, clock: 12, snow: 8, music: 15 } },
  { id: "camp", name: l("مخيم الغابة", "Forest camp", "Orman kampı"), mix: { fire: 65, crickets: 40, wind: 12, stream: 20, leaves: 15 } },
  { id: "cafe", name: l("مقهى هادئ", "Quiet café", "Sakin kafe"), mix: { cafe: 45, rain: 30, keyboard: 12, music: 30, pages: 10 } },
  { id: "silence", name: l("صمت تام", "Full silence", "Tam sessizlik"), mix: {} },
];
