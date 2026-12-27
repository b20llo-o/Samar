/** وسيط لكتب الملكية العامة وحدها (مشروع غوتنبرغ)، لأن خوادمه لا تسمح للمتصفح بالقراءة المباشرة. */
const HOSTS = new Set(["www.gutenberg.org", "gutenberg.org", "gutenberg.pglaf.org", "aleph.gutenberg.org"]);
const MAX = 12_000_000;
export async function GET(req: Request) {
  let u: URL; try { u = new URL(new URL(req.url).searchParams.get("url") ?? ""); } catch { return new Response("bad url", { status: 400 }); }
  for (let hop = 0; hop < 4; hop++) {
    if (u.protocol !== "https:" || !HOSTS.has(u.hostname) || u.port) return new Response("forbidden host", { status: 403 });
    let r: Response; try { r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(20000) }); } catch { return new Response("unreachable", { status: 504 }); }
    if (r.status >= 300 && r.status < 400) { u = new URL((r.headers.get("location") ?? "").replace(/^http:/, "https:"), u); continue; }
    if (!r.ok || !r.body) return new Response("not found", { status: 502 });
    if (Number(r.headers.get("content-length") ?? 0) > MAX) return new Response("too large", { status: 413 });
    let n = 0; const cap = new TransformStream<Uint8Array, Uint8Array>({ transform(c, k) { n += c.byteLength; if (n > MAX) k.error(new Error("too large")); else k.enqueue(c); } });
    return new Response(r.body.pipeThrough(cap), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } });
  }
  return new Response("too many redirects", { status: 502 });
}
