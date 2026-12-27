"use client";
import type { Locale } from "./locales";
import type { Task, TaskOut } from "./ai-tasks";
import { accessToken } from "./cloud";
import { l, type L } from "./i18n";
import { dayKey, minutesByDay } from "./rpg";
import type { Data } from "./store";
export class AiError extends Error { constructor(public code: string) { super(code); } }
export const AI_ERRORS: Record<string, L> = {
  not_configured: l("المحرك الذكي غير مربوط بعد، فأجبتك من المحرك المحلي.", "The AI engine isn't connected yet, so the local engine answered.", "Yapay zekâ motoru henüz bağlı değil; yerel motor yanıtladı."), sign_in: l("سجّل الدخول لاستخدام المحرك الذكي. أجبتك الآن من المحرك المحلي.", "Sign in to use the AI engine. The local engine answered for now.", "Yapay zekâ motoru için giriş yap. Şimdilik yerel motor yanıtladı."),
  daily_limit: l("انتهت حصتك اليومية. تتجدد غدًا، والمحرك المحلي متاح دائمًا.", "Today's allowance is used up. It renews tomorrow; the local engine always works.", "Bugünkü hakkın doldu. Yarın yenilenir; yerel motor hep açık."), refusal: l("لا أستطيع المساعدة في هذا الطلب. جرّب صياغة أخرى.", "I can't help with that request. Try rephrasing it.", "Bu istekte yardımcı olamam. Başka türlü sormayı dene."),
  other: l("تعذر الوصول إلى المحرك الذكي، فاستخدمت المحرك المحلي.", "The AI engine couldn't be reached, so I used the local engine.", "Yapay zekâ motoruna ulaşılamadı; yerel motor kullanıldı."),
};
export const aiNote = (e: unknown): L => AI_ERRORS[e instanceof AiError ? e.code : "other"] ?? AI_ERRORS.other;
async function call(body: unknown, signal?: AbortSignal) {
  const tk = await accessToken(); let r: Response;
  try { r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json", ...(tk ? { authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify(body), signal }); } catch { throw new AiError("other"); }
  if (!r.ok) throw new AiError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "other");
  return r;
}
export const askJson = async <K extends Task>(task: K, lang: Locale, input: string, context = "") => (await (await call({ task, lang, input: input.slice(0, 60000), context })).json()) as TaskOut<K>;
export async function askChat(p: { lang: Locale; persona: string; context?: string; messages: { role: "user" | "assistant"; text: string }[] }, on: (t: string) => void) {
  const m = p.messages.slice(-24); while (m[0]?.role === "assistant") m.shift();
  const r = await call({ task: "chat", ...p, messages: m }), rd = r.body!.getReader(), d = new TextDecoder(); let s = "";
  for (;;) { const { done, value } = await rd.read(); if (done) break; s += d.decode(value, { stream: true }); const z = s.indexOf("\u0000"); if (z >= 0) { if (z === 0) throw new AiError(s.includes("refusal") ? "refusal" : "other"); on(s.slice(0, z)); return s.slice(0, z); } on(s); }
  if (!s.trim()) throw new AiError("other"); return s;
}
/** ما يراه الذكاء الاصطناعي من بيانات الطالب، ولا يُرسل إلا إذا أذن في الإعدادات. */
export function studentContext(s: Data) {
  if (!s.settings.aiContext) return "";
  const today = dayKey(Date.now()), by = minutesByDay(s.sessions), g = new Map<string, number[]>(); s.grades.forEach((x) => g.set(x.course, [...(g.get(x.course) ?? []), (100 * x.score) / x.max]));
  return JSON.stringify({ today, studiedTodayMinutes: Math.round(by.get(today) ?? 0), openTasks: s.tasks.filter((t) => !t.done).slice(0, 20).map((t) => ({ t: t.title, due: t.due })), upcoming: s.events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 15).map((e) => ({ t: e.title, d: e.date, k: e.kind })), goals: s.goals.map((x) => x.text).slice(0, 10), grades: [...g].map(([c, v]) => ({ c, avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length) })), reading: s.books.filter((b) => b.status === "reading").map((b) => b.title).slice(0, 8), decks: s.decks.map((d) => d.name).slice(0, 12) }).slice(0, 5800);
}
