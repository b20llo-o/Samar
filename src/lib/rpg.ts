import { l, type L } from "./i18n";

export type Session = { id: string; start: number; minutes: number; planned: number; completed: boolean; subject: string; place: string };

export const RANKS: { hours: number; name: L; title: L }[] = [
  { hours: 0, name: l("المبتدئ", "Novice", "Acemi"), title: l("أول الشرارة", "First spark", "İlk kıvılcım") },
  { hours: 10, name: l("الطالب", "Student", "Öğrenci"), title: l("حامل الدفتر", "Notebook bearer", "Defter taşıyan") },
  { hours: 50, name: l("المجتهد", "Diligent", "Çalışkan"), title: l("رفيق المصباح", "Friend of the lamp", "Lambanın dostu") },
  { hours: 100, name: l("الباحث", "Researcher", "Araştırmacı"), title: l("الباحث المتقدم", "Advanced researcher", "İleri araştırmacı") },
  { hours: 250, name: l("العالم", "Scholar", "Âlim"), title: l("قارئ النجوم", "Reader of stars", "Yıldız okuyucusu") },
  { hours: 500, name: l("الأستاذ", "Professor", "Üstat"), title: l("صاحب المجلس", "Keeper of the circle", "Meclis sahibi") },
  { hours: 1000, name: l("الحكيم", "Sage", "Bilge"), title: l("حارس النار", "Guardian of the fire", "Ateşin bekçisi") },
  { hours: 2500, name: l("الأسطورة", "Legend", "Efsane"), title: l("سيرة تُروى", "A tale retold", "Anlatılan destan") },
  { hours: 5000, name: l("سيد المعرفة", "Master of Knowledge", "Bilginin Efendisi"), title: l("سيد السَّمَر", "Master of the night fire", "Samar'ın efendisi") },
];
export const rankFor = (hours: number) => {
  let i = 0;
  RANKS.forEach((r, k) => hours >= r.hours && (i = k));
  return { index: i, rank: RANKS[i], next: RANKS[i + 1] as (typeof RANKS)[number] | undefined };
};

/** نقاط المستوى: عند المستوى 42 تساوي 10,000 كما في الوصف. */
export const xpForLevel = (lv: number) => Math.max(100, Math.round((60 * lv ** 1.37) / 100) * 100);
export function levelFromXp(total: number) {
  let level = 1;
  let rest = Math.max(0, Math.floor(total));
  while (rest >= xpForLevel(level)) rest -= xpForLevel(level++);
  return { level, into: rest, need: xpForLevel(level) };
}

export const dayKey = (t: number | Date) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const minutesByDay = (s: Session[]) => {
  const m = new Map<string, number>();
  for (const x of s) m.set(dayKey(x.start), (m.get(dayKey(x.start)) ?? 0) + x.minutes);
  return m;
};
/** الإفراط لا يُكافأ: نقاط كاملة حتى 6 ساعات يوميًا، ثم ربعها حتى 8، ثم لا شيء. */
export const xpForDay = (minutes: number) =>
  Math.round(Math.min(minutes, 360) * 2 + Math.max(0, Math.min(minutes, 480) - 360) * 0.5);

export type Counters = { tasksDone: number; tasksOnTime: number; tasksTotal: number; reviews: number; booksDone: number; exams: number; notes: number; maps: number; creations: number };

export const totalXp = (s: Session[], c: Counters) => {
  let xp = 0;
  minutesByDay(s).forEach((m) => (xp += xpForDay(m)));
  return xp + c.tasksDone * 15 + c.reviews * 1 + c.booksDone * 150 + c.exams * 40;
};
export const totalHours = (s: Session[]) => s.reduce((a, x) => a + x.minutes, 0) / 60;

/** أيام النشاط تراكمية؛ يوم الراحة أو المرض لا يمحو شيئًا. */
export const activeDays = (s: Session[]) => minutesByDay(s).size;

const sat = (x: number, k: number) => Math.round(100 * (1 - Math.exp(-x / k)));
export function attributes(s: Session[], c: Counters, now = Date.now()) {
  const recent = s.filter((x) => now - x.start < 28 * 864e5);
  const days = minutesByDay(recent).size;
  const done = s.filter((x) => x.completed).length;
  const conf = 1 - Math.exp(-s.length / 6);
  return {
    focus: Math.round((s.length ? (100 * done) / s.length : 0) * conf),
    discipline: Math.round((c.tasksDone ? (100 * c.tasksOnTime) / c.tasksDone : 0) * (1 - Math.exp(-c.tasksDone / 8))),
    knowledge: sat(c.reviews / 10 + c.booksDone * 8 + c.exams * 4 + totalHours(s) / 4, 60),
    // خمسة أيام في الأسبوع تكفي للدرجة الكاملة: يومان للراحة لا ينقصان شيئًا
    continuity: Math.min(100, Math.round((days / 20) * 100)),
    creativity: sat(c.notes * 2 + c.maps * 5 + c.creations * 6, 60),
  };
}

export type Skill = { id: string; name: L; desc: L; cost: number; needs?: string; branch: 0 | 1 | 2 };
export const SKILLS: Skill[] = [
  { id: "deep1", branch: 0, cost: 1, name: l("الغوص", "Deep dive", "Derin dalış"), desc: l("يفتح جلسات 90 دقيقة المقسومة باستراحة", "Unlocks split 90-minute sessions", "Molalı 90 dakikalık oturumları açar") },
  { id: "deep2", branch: 0, cost: 2, needs: "deep1", name: l("الصمت", "Silence", "Sessizlik"), desc: l("خلطة «صمت تام» مع نبض خافت", "Adds the Full Silence mix with a soft pulse", "Hafif nabızlı Tam Sessizlik karışımı") },
  { id: "deep3", branch: 0, cost: 3, needs: "deep2", name: l("عين الفجر", "Dawn eye", "Şafak gözü"), desc: l("إضاءة الفجر الذهبية في كل مكان", "Golden dawn light everywhere", "Her yerde altın şafak ışığı") },
  { id: "mem1", branch: 1, cost: 1, name: l("الذاكرة", "Memory", "Hafıza"), desc: l("يعرض توقع النسيان لكل بطاقة", "Shows each card's forgetting forecast", "Her kart için unutma tahmini") },
  { id: "mem2", branch: 1, cost: 2, needs: "mem1", name: l("الراوي", "Storyteller", "Anlatıcı"), desc: l("رفيقك يسألك قبل كل استراحة", "Your companion quizzes you before breaks", "Yoldaşın moladan önce soru sorar") },
  { id: "mem3", branch: 1, cost: 3, needs: "mem2", name: l("خزانة الحكمة", "Vault of wisdom", "Hikmet hazinesi"), desc: l("رف ذهبي للكتب المنجزة", "A golden shelf for finished books", "Bitirilen kitaplar için altın raf") },
  { id: "art1", branch: 2, cost: 1, name: l("اليد الماهرة", "Skilled hand", "Usta el"), desc: l("ألوان إضافية للأثاث", "Extra furniture colours", "Ek mobilya renkleri") },
  { id: "art2", branch: 2, cost: 2, needs: "art1", name: l("البستاني", "Gardener", "Bahçıvan"), desc: l("نباتات نادرة في الحديقة", "Rare plants in the garden", "Bahçede nadir bitkiler") },
  { id: "art3", branch: 2, cost: 3, needs: "art2", name: l("صانع العوالم", "World maker", "Dünya kurucu"), desc: l("طابق إضافي في المنزل", "An extra floor for your home", "Evine ek kat") },
];

/** نقطة مهارة كل مستويين. */
export const skillPoints = (level: number, owned: string[]) => Math.floor(level / 2) - SKILLS.filter((s) => owned.includes(s.id)).reduce((a, s) => a + s.cost, 0);
export type BadgeCtx = { hours: number; days: number; c: Counters; sessions: Session[] };
export const BADGES: { id: string; icon: string; name: L; desc: L; ok: (x: BadgeCtx) => boolean }[] = [
  { id: "first", icon: "Flame", name: l("أول جمرة", "First ember", "İlk kor"), desc: l("أكمل جلسة واحدة", "Finish one session", "Bir oturum tamamla"), ok: (x) => x.sessions.some((s) => s.completed) },
  { id: "h10", icon: "Timer", name: l("عشر ساعات", "Ten hours", "On saat"), desc: l("ادرس 10 ساعات", "Study 10 hours", "10 saat çalış"), ok: (x) => x.hours >= 10 },
  { id: "h100", icon: "Moon", name: l("مئة ساعة", "Hundred hours", "Yüz saat"), desc: l("ادرس 100 ساعة", "Study 100 hours", "100 saat çalış"), ok: (x) => x.hours >= 100 },
  { id: "d7", icon: "CalendarDays", name: l("سبعة أيام", "Seven days", "Yedi gün"), desc: l("سبعة أيام نشاط، متصلة أو متفرقة", "Seven active days, in a row or not", "Ardışık olsun olmasın yedi aktif gün"), ok: (x) => x.days >= 7 },
  { id: "d30", icon: "Tent", name: l("شهر من السَّمَر", "A month of nights", "Bir aylık sohbet"), desc: l("ثلاثون يوم نشاط", "Thirty active days", "Otuz aktif gün"), ok: (x) => x.days >= 30 },
  { id: "t25", icon: "Check", name: l("منجِز", "Finisher", "Bitirici"), desc: l("أنجز 25 مهمة", "Complete 25 tasks", "25 görev bitir"), ok: (x) => x.c.tasksDone >= 25 },
  { id: "r100", icon: "SquareStack", name: l("ذاكرة حية", "Living memory", "Canlı hafıza"), desc: l("راجع 100 بطاقة", "Review 100 cards", "100 kart tekrar et"), ok: (x) => x.c.reviews >= 100 },
  { id: "b1", icon: "BookOpen", name: l("قارئ", "Reader", "Okur"), desc: l("أنهِ كتابًا", "Finish a book", "Bir kitap bitir"), ok: (x) => x.c.booksDone >= 1 },
  { id: "dawn", icon: "Sunrise", name: l("السادسة صباحًا", "Six in the morning", "Sabahın altısı"), desc: l("ابدأ جلسة بين 5 و7 صباحًا", "Start a session between 5 and 7am", "5-7 arası bir oturum başlat"), ok: (x) => x.sessions.some((s) => { const h = new Date(s.start).getHours(); return h >= 5 && h < 7; }) },
  { id: "travel", icon: "Compass", name: l("رحّالة", "Traveller", "Gezgin"), desc: l("ادرس في خمسة أماكن", "Study in five places", "Beş yerde çalış"), ok: (x) => new Set(x.sessions.map((s) => s.place)).size >= 5 },
  { id: "rest", icon: "HeartPulse", name: l("راحة مستحقة", "Well-earned rest", "Hak edilmiş dinlenme"), desc: l("عُد إلى الدراسة بعد يومي راحة", "Come back after two days of rest", "İki gün dinlenip geri dön"), ok: (x) => { const k = [...new Set(x.sessions.map((s) => dayKey(s.start)))].sort().map((d) => Date.parse(d)); return k.some((d, i) => i > 0 && d - k[i - 1] >= 3 * 864e5 - 36e5 && d - k[i - 1] < 9 * 864e5); } },
  { id: "maker", icon: "Palette", name: l("صانع", "Maker", "Yapımcı"), desc: l("اصنع ثلاثة أعمال", "Make three creations", "Üç eser üret"), ok: (x) => x.c.creations >= 3 },
];
