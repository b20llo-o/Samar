/** تشغيل الشيفرة في عامل منفصل: الحلقة اللانهائية تُوقف من الخارج دون أن تجمّد الصفحة. */
const post = (type: string, text: string) => self.postMessage({ type, text });
self.onmessage = async (e: MessageEvent<{ lang: string; code: string; input: string }>) => {
  const { lang, code, input } = e.data;
  try {
    if (lang === "js") { const show = (x: unknown) => { try { return typeof x === "string" ? x : JSON.stringify(x) ?? String(x); } catch { return String(x); } }, log = (...a: unknown[]) => post("out", `${a.map(show).join(" ")}\n`), lines = input.split("\n"); const r = await new Function("console", "input", `return (async()=>{${code}\n})()`)({ log, info: log, warn: log, error: log }, () => lines.shift() ?? ""); if (r !== undefined) log(r); }
    else if (lang === "cpp") { const J = ((await import("JSCPP/lib/launcher.js")) as unknown as { default: { default?: { run: Run }; run?: Run } }).default, api = J.default ?? J; const r = (api as { run: Run }).run(code, input, { stdio: { write: (s: string) => post("out", s) }, unsigned_overflow: "warn" }); post("out", `\n[exit ${String(r)}]\n`); }
    else if (lang === "sql") { const init = (await import("sql.js/dist/sql-wasm-browser.js")).default as unknown as (o: { locateFile: () => string }) => Promise<{ Database: new () => { exec: (s: string) => { columns: string[]; values: unknown[][] }[] } }>, S = await init({ locateFile: () => new URL("/vendor/sql-wasm-browser.wasm", self.location.origin).toString() }), db = new S.Database(), rs = db.exec(code); self.postMessage({ type: "tables", tables: rs.map((r) => ({ columns: r.columns, values: r.values.slice(0, 500) })) }); if (!rs.length) post("out", "OK\n"); }
    self.postMessage({ type: "end" });
  } catch (x) { post("err", (x as Error)?.message ?? String(x)); self.postMessage({ type: "end" }); }
};
type Run = (c: string, i: string, o: object) => unknown;
