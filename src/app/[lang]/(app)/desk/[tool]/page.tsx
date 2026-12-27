"use client";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { Empty, LinkBtn, Page } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { CONVERT, TOOLS } from "@/tools/list";
const L = () => import("@/tools/learn"), M = () => import("@/tools/make"), T = () => import("@/tools/time");
const VIEW: Record<string, React.ComponentType> = {
  focus: dynamic(() => T().then((m) => m.Focus), { ssr: false }), tasks: dynamic(() => T().then((m) => m.Tasks), { ssr: false }), calendar: dynamic(() => T().then((m) => m.Calendar), { ssr: false }), grades: dynamic(() => T().then((m) => m.Grades), { ssr: false }), habits: dynamic(() => T().then((m) => m.Habits), { ssr: false }), shield: dynamic(() => T().then((m) => m.Shield), { ssr: false }),
  flashcards: dynamic(() => L().then((m) => m.Flashcards), { ssr: false }), exams: dynamic(() => L().then((m) => m.Exams), { ssr: false }), pdf: dynamic(() => L().then((m) => m.PdfTool), { ssr: false }), tutor: dynamic(() => L().then((m) => m.Tutor), { ssr: false }), languages: dynamic(() => L().then((m) => m.LanguagesTool), { ssr: false }), convert: dynamic(() => L().then((m) => m.Convert), { ssr: false }),
  notes: dynamic(() => M().then((m) => m.Notes), { ssr: false }), mindmaps: dynamic(() => M().then((m) => m.MindMaps), { ssr: false }), code: dynamic(() => M().then((m) => m.CodeStudio), { ssr: false }), whiteboard: dynamic(() => M().then((m) => m.Whiteboard), { ssr: false }), research: dynamic(() => M().then((m) => m.Research), { ssr: false }),
};
export default function ToolPage() {
  const t = useT(), { tool } = useParams<{ tool: string }>(), x = [...TOOLS, CONVERT].find((k) => k.id === tool), V = VIEW[tool];
  if (!x || !V) return <Page title={t("أداة غير موجودة", "Tool not found", "Araç bulunamadı")}><Empty text={t("ربما تغيّر العنوان.", "The address may have changed.", "Adres değişmiş olabilir.")}><LinkBtn href="/desk">{t("عودة إلى المكتب", "Back to the desk", "Masaya dön")}</LinkBtn></Empty></Page>;
  return <Page wide title={t(x.name)} lead={t(x.does)} action={<LinkBtn small href="/desk" icon="NotebookPen">{t("كل الأدوات", "All tools", "Tüm araçlar")}</LinkBtn>}><V /></Page>;
}
