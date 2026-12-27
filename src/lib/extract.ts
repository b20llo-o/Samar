"use client";
/** استخراج النص من ملفات الطالب داخل المتصفح نفسه، فلا يغادر الملف جهازه. */
export const ACCEPT = ".pdf,.pptx,.docx,.epub,.txt,.md,.html,.htm";
export const MAX = 80 * 1024 * 1024;
const V = "6.5.438", CDN = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${V}`;
export async function openPdf(data: ArrayBuffer) {
  const p = await import("pdfjs-dist"); p.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return { lib: p, doc: await p.getDocument({ data, cMapUrl: `${CDN}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${CDN}/standard_fonts/`, wasmUrl: `${CDN}/wasm/` }).promise };
}
const xml = (s: string) => new DOMParser().parseFromString(s, "application/xml"), clean = (s: string) => s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
const htmlText = (s: string) => { const d = new DOMParser().parseFromString(s, "text/html"); d.querySelectorAll("script,style,nav").forEach((x) => x.remove()); d.querySelectorAll("p,h1,h2,h3,h4,li,div,br,tr").forEach((x) => x.append("\n")); return clean(d.body?.textContent ?? ""); };
const SIZE = 60 * 1024 * 1024;
export type Extracted = { title: string; pages: string[]; format: "pdf" | "txt" | "epub" | "pptx" | "docx" };
export async function extract(f: File): Promise<Extracted> {
  if (f.size > MAX) throw new Error("size"); const ext = f.name.split(".").pop()!.toLowerCase(), title = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
  if (ext === "pdf") { const { doc } = await openPdf(await f.arrayBuffer()), pages: string[] = []; for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); pages.push(clean(c.items.map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : " ") : "")).join(""))); } await doc.loadingTask.destroy(); return { title, pages, format: "pdf" }; }
  if (ext === "pptx" || ext === "docx" || ext === "epub") {
    const Z = (await import("jszip")).default, z = await Z.loadAsync(await f.arrayBuffer()); let total = 0;
    const read = async (n: string) => { const e = z.file(n); if (!e) return ""; const s = await e.async("string"); total += s.length; if (total > SIZE) throw new Error("size"); return s; };
    if (ext === "docx") { const d = xml(await read("word/document.xml")), ps = [...d.getElementsByTagName("w:p")].map((p) => [...p.getElementsByTagName("w:t")].map((x) => x.textContent).join("")); return { title, pages: chunk(clean(ps.join("\n"))), format: "docx" }; }
    if (ext === "pptx") { const n = Object.keys(z.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => +a.match(/\d+/)![0] - +b.match(/\d+/)![0]), pages: string[] = []; for (const k of n) { const d = xml(await read(k)); pages.push([...d.getElementsByTagName("a:p")].map((p) => [...p.getElementsByTagName("a:t")].map((x) => x.textContent).join("")).filter(Boolean).join("\n")); } return { title, pages, format: "pptx" }; }
    const opfPath = xml(await read("META-INF/container.xml")).getElementsByTagName("rootfile")[0]?.getAttribute("full-path") ?? "", o = xml(await read(opfPath)), dir = opfPath.includes("/") ? opfPath.replace(/[^/]+$/, "") : "", items = new Map([...o.getElementsByTagName("item")].map((i) => [i.getAttribute("id"), i.getAttribute("href") ?? ""])), pages: string[] = [];
    for (const r of [...o.getElementsByTagName("itemref")]) { const h = items.get(r.getAttribute("idref")); if (h) { const s = htmlText(await read(dir + decodeURIComponent(h))); if (s) pages.push(...chunk(s)); } } return { title: o.getElementsByTagName("dc:title")[0]?.textContent || title, pages, format: "epub" };
  }
  if (!["txt", "md", "html", "htm"].includes(ext)) throw new Error("type"); const s = await f.text(); return { title, pages: chunk(ext.startsWith("htm") ? htmlText(s) : clean(s)), format: "txt" };
}
/** صفحات بطول مريح للقراءة، تُقطع عند نهاية فقرة. */
export function chunk(s: string, n = 1800): string[] { const out: string[] = []; let b = ""; for (const p of s.split(/\n+/)) { if (b.length + p.length > n && b) { out.push(b.trim()); b = ""; } if (p.length > n * 1.5) { for (let i = 0; i < p.length; i += n) out.push(p.slice(i, i + n)); } else b += `${p}\n`; } if (b.trim()) out.push(b.trim()); return out.length ? out : [""]; }
