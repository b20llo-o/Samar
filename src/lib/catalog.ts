"use client";
import { chunk } from "./extract";
import { l, type L, type Locale } from "./i18n";
import { blobs, uid, useStore } from "./store";
export type Found = { key: string; title: string; author: string; src: "gutenberg" | "wikisource"; url: string; page: string; cover?: string; lang: string };
/** أقسام المكتبة ومواضيعها في الفهرس. */
export const SECTIONS: { id: string; name: L; topic: string; color: string }[] = [
  { id: "literature", name: l("الأدب", "Literature", "Edebiyat"), topic: "fiction", color: "#8a5a7c" }, { id: "poetry", name: l("الشعر", "Poetry", "Şiir"), topic: "poetry", color: "#8b80d6" }, { id: "philosophy", name: l("الفلسفة", "Philosophy", "Felsefe"), topic: "philosophy", color: "#6d6aa8" }, { id: "history", name: l("التاريخ", "History", "Tarih"), topic: "history", color: "#8a6b45" },
  { id: "science", name: l("العلوم", "Science", "Bilim"), topic: "science", color: "#3f6f8f" }, { id: "math", name: l("الرياضيات", "Mathematics", "Matematik"), topic: "mathematics", color: "#4a7fa8" }, { id: "medicine", name: l("الطب", "Medicine", "Tıp"), topic: "medicine", color: "#b85c6b" }, { id: "travel", name: l("الرحلات", "Travel", "Seyahat"), topic: "travel", color: "#4d8f73" },
];
type G = { results: { id: number; title: string; authors: { name: string }[]; languages: string[]; copyright: boolean | null; formats: Record<string, string> }[] };
/** كتب الملكية العامة من مشروع غوتنبرغ عبر فهرس Gutendex. */
export async function searchGutenberg(p: { q?: string; topic?: string; page?: number }): Promise<Found[]> {
  const u = new URL("https://gutendex.com/books/"); u.searchParams.set("copyright", "false"); if (p.q) u.searchParams.set("search", p.q); if (p.topic) u.searchParams.set("topic", p.topic); if ((p.page ?? 1) > 1) u.searchParams.set("page", String(p.page));
  const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.status === 404) return []; if (!r.ok) throw new Error("catalog"); const d = (await r.json()) as G;
  return d.results.flatMap((b) => { const f = Object.entries(b.formats).find(([k, v]) => k.startsWith("text/plain") && !v.endsWith(".zip")); return f ? [{ key: `g${b.id}`, title: b.title, author: b.authors.map((a) => (/ of /.test(a.name) ? a.name : a.name.split(", ").reverse().join(" "))).join(", "), src: "gutenberg" as const, url: f[1], page: `https://www.gutenberg.org/ebooks/${b.id}`, cover: b.formats["image/jpeg"], lang: b.languages[0] ?? "en" }] : []; });
}
/** نصوص ويكي مصدر الحرة: وفيها الشعر العربي القديم والأدب التركي. */
export async function searchWikisource(q: string, lang: Locale): Promise<Found[]> {
  const host = `https://${lang}.wikisource.org`, r = await fetch(`${host}/w/api.php?${new URLSearchParams({ action: "query", list: "search", srsearch: q, srnamespace: "0", srlimit: "24", format: "json", origin: "*" })}`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error("catalog");
  return ((await r.json()) as { query?: { search: { pageid: number; title: string }[] } }).query?.search.map((x) => ({ key: `w${lang}${x.pageid}`, title: x.title, author: "", src: "wikisource" as const, url: `${host}/w/api.php?${new URLSearchParams({ action: "parse", pageid: String(x.pageid), prop: "text", format: "json", formatversion: "2", origin: "*", disableeditsection: "1" })}`, page: `${host}/?curid=${x.pageid}`, lang })) ?? [];
}
/** يحذف ترويسة غوتنبرغ وخاتمته ويبقي نص الكتاب. */
export const strip = (s: string) => { const a = s.search(/\*\*\* ?START OF TH(E|IS) PROJECT GUTENBERG[^\n]*\n/i), b = s.search(/\*\*\* ?END OF TH(E|IS) PROJECT GUTENBERG/i), from = a >= 0 ? s.indexOf("\n", a) + 1 : 0; return s.slice(from, b > from ? b : undefined).trim(); };
/** أسطر غوتنبرغ مقطوعة عند 70 حرفًا: نعيد وصل الفقرة. */
export const reflow = (s: string) => s.replace(/\r/g, "").split(/\n{2,}/).map((p) => (p.split("\n").every((x) => x.length < 48) ? p : p.replace(/\n/g, " "))).join("\n");
export async function borrow(b: Found): Promise<string> {
  const had = useStore.getState().books.find((x) => x.url === b.page); if (had) return had.id; let text: string;
  if (b.src === "gutenberg") { const r = await fetch(`/api/book?url=${encodeURIComponent(b.url)}`); if (!r.ok) throw new Error("book"); text = reflow(strip(await r.text())); }
  else { const r = await fetch(b.url), d = (await r.json()) as { parse?: { text: string } }; if (!d.parse) throw new Error("book"); const h = new DOMParser().parseFromString(d.parse.text, "text/html"); h.querySelectorAll("style,script,table.toc,.mw-editsection,.noprint,sup.reference,#toc").forEach((x) => x.remove()); h.querySelectorAll("p,br,div,li,h1,h2,h3,tr").forEach((x) => x.after("\n")); text = (h.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim(); }
  if (text.length < 20) throw new Error("book"); const pages = chunk(text), id = uid(); await blobs.put(id, new Blob([JSON.stringify(pages)], { type: "application/json" }));
  useStore.getState().add("books", { id, title: b.title, author: b.author, color: SECTIONS[b.title.length % SECTIONS.length].color, cover: b.cover, source: "gutenberg", format: "txt", url: b.page, pages: pages.length, page: 1, status: "reading", notes: [], quotes: [], highlights: [] }); return id;
}
