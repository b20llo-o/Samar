import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { LocaleProvider } from "@/lib/i18n";
import { isLocale, LOCALES } from "@/lib/locales";
import { META } from "@/lib/meta";
import { Boot } from "@/components/boot";

export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));
export const dynamicParams = false;
export const viewport: Viewport = { themeColor: "#0D111C", width: "device-width", initialScale: 1 };
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const m = META[isLocale(lang) ? lang : "ar"];
  return { title: { default: m.title, template: `%s | ${m.brand}` }, description: m.desc, manifest: "/manifest.webmanifest", icons: { icon: "/icon.svg" }, alternates: { languages: { ar: "/ar", en: "/en", tr: "/tr" } } };
}
export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body>
        <LocaleProvider locale={lang}><Boot>{children}</Boot></LocaleProvider>
      </body>
    </html>
  );
}
