import { NextResponse, type NextRequest } from "next/server";
const LOCALES = ["ar", "en", "tr"];
/** يوجّه الزائر إلى لغته: اختياره السابق، ثم لغة متصفحه، ثم العربية. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  const saved = req.cookies.get("lang")?.value;
  const browser = (req.headers.get("accept-language") ?? "").split(",").map((x) => x.trim().slice(0, 2).toLowerCase()).find((x) => LOCALES.includes(x));
  const url = req.nextUrl.clone();
  url.pathname = `/${saved && LOCALES.includes(saved) ? saved : browser ?? "ar"}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
