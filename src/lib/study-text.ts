/** المحرك المحلي: تلخيص وأسئلة وبطاقات وخرائط وخطط من النص نفسه، بلا اتصال ولا نموذج لغوي. */
const STOP = new Set(
  ("the a an of to in is are was were be and or for on with as by at from that this it its which can may not have has into than then also these those such their they we you " +
    "في من على إلى عن أن إن هو هي هذا هذه ذلك التي الذي ما لا كان كانت كل بين بعد قبل ثم أو قد كما مع عند حيث لكن أي يكون تكون وهو وهي " +
    "ve bir bu ile için da de olarak olan daha en gibi çok ne o ya veya ise her").split(" "),
);
export const sentences = (t: string) =>
  t.replace(/\s+/g, " ").split(/(?<=[.!?؟。])\s+|\s*[\n•]\s*/).map((s) => s.trim()).filter((s) => s.length > 20 && s.length < 420);
export const words = (t: string) => (t.toLowerCase().replace(/[\u064B-\u0652]/g, "").match(/[\p{L}\p{N}+#]{2,}/gu) ?? []) as string[];
const freq = (t: string) => {
  const m = new Map<string, number>();
  for (const w of words(t)) if (w.length > 2 && !STOP.has(w)) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
};
export const keywords = (t: string, n = 10) => [...freq(t)].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, n).map((x) => x[0]);

export function summarize(t: string, n = 5) {
  const f = freq(t);
  const s = sentences(t);
  return s
    .map((x, i) => {
      const w = words(x);
      return { x, i, score: w.reduce((a, k) => a + (f.get(k) ?? 0), 0) / Math.sqrt(w.length || 1) + (i < 2 ? 2 : 0) };
    })
    .sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.i - b.i).map((r) => r.x);
}
const DEF = /^(.{2,60}?)\s*(?::|—|–| - | هو | هي | يعني | تعني | is an? | is the | are | refers to | means |, bir )\s*(.{12,})$/iu;
export function makeCards(t: string, n = 12) {
  const lines = [...new Set([...t.split("\n").map((x) => x.trim()), ...sentences(t)])];
  const out: { front: string; back: string }[] = [];
  const seen = new Set<string>();
  for (const x of lines) {
    const m = x.match(DEF);
    if (m && words(m[1]).length <= 7 && !seen.has(m[1])) { seen.add(m[1]); out.push({ front: m[1].trim(), back: m[2].trim() }); }
    if (out.length >= n) return out;
  }
  for (const q of makeQuestions(t, n - out.length)) out.push({ front: q.q, back: q.options[q.answer] });
  return out;
}
export type Question = { q: string; options: string[]; answer: number; why?: string };
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
/** أسئلة ملء فراغ: تُحذف الكلمة الأهم في الجملة، والبدائل من كلمات النص نفسه. */
export function makeQuestions(t: string, n = 8, seed = 7): Question[] {
  const r = rng(seed);
  const keys = keywords(t, 40);
  const out: Question[] = [];
  const used = new Set<string>();
  for (const s of summarize(t, n * 3)) {
    const w = words(s);
    const k = keys.find((x) => w.includes(x) && !used.has(x));
    if (!k) continue;
    const real = s.match(new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[+#]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu"))?.[0];
    if (!real) continue;
    const others = keys.filter((x) => x !== k && !w.includes(x)).sort(() => r() - 0.5).slice(0, 3);
    if (others.length < 3) continue;
    used.add(k);
    const options = [real, ...others].sort(() => r() - 0.5);
    out.push({ q: s.replace(real, "______"), options, answer: options.indexOf(real), why: s });
    if (out.length >= n) break;
  }
  return out;
}
export type MapNode = { id: string; text: string; x: number; y: number; parent?: string; color?: string };
export function makeMap(t: string, title: string): MapNode[] {
  const keys = keywords(t, 6);
  const s = sentences(t);
  const nodes: MapNode[] = [{ id: "root", text: title.slice(0, 40), x: 0, y: 0 }];
  keys.forEach((k, i) => {
    const a = (i / keys.length) * Math.PI * 2;
    nodes.push({ id: `k${i}`, text: k, x: Math.cos(a) * 260, y: Math.sin(a) * 170, parent: "root" });
    s.filter((x) => words(x).includes(k)).slice(0, 2).forEach((x, j) =>
      nodes.push({ id: `k${i}s${j}`, text: x.length > 60 ? x.slice(0, 58) + "…" : x, x: Math.cos(a + (j - 0.5) * 0.5) * 520, y: Math.sin(a + (j - 0.5) * 0.5) * 330, parent: `k${i}` }));
  });
  return nodes;
}

const NUM: Record<string, number> = { يومين: 2, يومان: 2, غدا: 1, غدًا: 1, أسبوع: 7, أسبوعين: 14, ثلاثة: 3, أربعة: 4, خمسة: 5, ستة: 6, سبعة: 7, ثمانية: 8, تسعة: 9, عشرة: 10, tomorrow: 1, week: 7, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, two: 2, yarın: 1, hafta: 7, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, on: 10 };
export type ExamRequest = { subject: string; days: number; topics: string[] };
export function parseExamRequest(text: string): ExamRequest | null {
  const t = text.trim();
  const num = (s?: string) => (s ? (/^\d+$/.test(s) ? +s : NUM[s.toLowerCase()]) : undefined);
  const first = (re: RegExp) => [...t.matchAll(re)].map((m) => num(m[1])).find((x) => x !== undefined);
  const days =
    first(/(?:بعد|خلال)\s+([\p{L}\d]+)/gu) ?? first(/\bin\s+(?:a\s+)?([a-z\d]+)/gi) ?? first(/([\p{L}\d]+)\s+gün/giu) ??
    first(/(tomorrow|yarın|haftaya)/giu) ?? (/غد/.test(t) ? 1 : undefined);
  const subject = (
    t.match(/(?:امتحان|اختبار)\s+(?:في\s+)?(?:مادة\s+)?(.+?)(?=\s+(?:بعد|خلال|غد)|[،,.]|$)/u)?.[1] ??
    t.match(/(?:exam|test)\s+(?:in|on)\s+(.+?)(?=\s+in\s|\s+tomorrow|[,.]|$)/i)?.[1] ??
    t.match(/([\p{L}\s]{3,40}?)\s+sınav/iu)?.[1]?.replace(/^.*gün\s+sonra\s+/iu, "")
  )?.trim();
  if (!subject || !days) return null;
  const raw =
    t.match(/(?:لم\s+(?:أدرس|ادرس|أراجع|أفهم))\s+(.+?)(?:\s+بعد)?[.؟!]?$/u)?.[1] ??
    t.match(/(?:haven'?t|have not|not)\s+(?:studied|covered|reviewed)\s+(.+?)(?:\s+yet)?[.!]?$/i)?.[1] ??
    t.match(/[,.]\s*(.+?)\s+(?:konularını\s+)?(?:henüz\s+)?çalışmadım/iu)?.[1] ?? "";
  const topics = raw.split(/\s*[،,]\s*|\s+و(?=ال)|\s+and\s+|\s+ve\s+/u).map((x) => x.trim()).filter(Boolean);
  return { subject, days, topics };
}
export type PlanItem = { day: number; topic: string; kind: "learn" | "practice" | "review" | "mock"; minutes: number };
/** توزيع الجلسات: تعلّم ثم تطبيق ثم مراجعة متباعدة، وامتحان تجريبي في اليوم الأخير، بلا سهر. */
export function buildPlan({ subject, days, topics }: ExamRequest): PlanItem[] {
  const D = Math.min(60, Math.max(1, days));
  const list = topics.length ? topics : [subject];
  const out: PlanItem[] = [];
  const learnDays = Math.max(1, D - (D > 2 ? 2 : D > 1 ? 1 : 0));
  list.forEach((topic, i) => {
    const d = Math.min(learnDays - 1, Math.floor((i * learnDays) / list.length));
    out.push({ day: d, topic, kind: "learn", minutes: 50 });
    out.push({ day: Math.min(D - 1, d + (learnDays > list.length ? 1 : 0)), topic, kind: "practice", minutes: 50 });
    if (D > 2) out.push({ day: Math.min(D - 1, Math.max(d + 2, D - 2)), topic, kind: "review", minutes: 25 });
  });
  out.push({ day: D - 1, topic: subject, kind: "mock", minutes: 50 });
  return out.sort((a, b) => a.day - b.day);
}

/** اتجاه الفقرة بحسب غالب حروفها: سؤال عربي قد يبدأ بكلمة لاتينية. */
export const dirOf = (x: string): "rtl" | "ltr" => { const ar = (x.match(/[\u0600-\u06ff]/g) ?? []).length, la = (x.match(/[A-Za-z\u00c0-\u024f]/g) ?? []).length; return ar && ar >= la * 0.6 ? "rtl" : "ltr"; };
