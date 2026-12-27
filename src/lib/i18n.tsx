"use client";
import { createContext, useCallback, useContext } from "react";
import { type Locale } from "./locales";

export { LOCALES, isLocale, type Locale } from "./locales";
export type L = { ar: string; en: string; tr: string };
export const BRAND: L = { ar: "سَمَر", en: "Samar", tr: "Samar" };
export const LOCALE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English", tr: "Türkçe" };

/** حزم لغات إضافية مستقبلًا: مفتاحها النص الإنجليزي، فتُضاف لغة جديدة دون لمس الصفحات. */
export const EXTRA_PACKS: Record<string, Record<string, string>> = {};

export const l = (ar: string, en: string, tr: string): L => ({ ar, en, tr });

const Ctx = createContext<Locale>("ar");
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}
export const useLocale = () => useContext(Ctx);

export type T = { (ar: string, en: string, tr: string): string; (x: L): string };
export function useT(): T {
  const loc = useContext(Ctx);
  return useCallback(
    ((a: string | L, en?: string, tr?: string) => {
      if (typeof a === "object") return EXTRA_PACKS[loc]?.[a.en] ?? a[loc];
      return EXTRA_PACKS[loc]?.[en!] ?? (loc === "ar" ? a : loc === "tr" ? tr! : en!);
    }) as T,
    [loc],
  );
}
/** أرقام لاتينية في كل اللغات كما في الوصف المرجعي (2,000+ و50:00). */
export const fmt = (n: number, loc: Locale, o?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(loc === "tr" ? "tr" : "en", o).format(n);
export const fmtDate = (d: number | Date, loc: Locale, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) =>
  new Intl.DateTimeFormat(loc === "ar" ? "ar-u-nu-latn-ca-gregory" : loc, o).format(d);
