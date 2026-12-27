"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Btn, LinkBtn } from "@/components/ui";
import type { Move } from "@/engine/world/walk";
import { SECTIONS } from "@/lib/catalog";
import { useLocale, useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
const Walk = dynamic(() => import("@/engine/world/walk"), { ssr: false });
export default function WalkPage() {
  const t = useT(), loc = useLocale(), r = useRouter(), books = useStore((s) => s.books), move = useRef<Move>({ f: 0, s: 0, turn: 0 }), title = t("رواق المكتبة", "The library hall", "Kütüphane salonu"); useEffect(() => { document.title = title; }, [title]);
  const hold = (p: Partial<Move>) => ({ onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); Object.assign(move.current, p); }, onPointerUp: () => { move.current = { f: 0, s: 0, turn: 0 }; }, onPointerCancel: () => { move.current = { f: 0, s: 0, turn: 0 }; }, onContextMenu: (e: React.MouseEvent) => e.preventDefault() });
  return <><h1 className="sr-only">{title}</h1><div className="fixed inset-0 lg:start-[88px]"><Walk label={title} mine={books.length ? t("كتبك", "Your books", "Kitapların") : t("هذا رفك، وهو ينتظر كتابك الأول", "Your shelf, waiting for its first book", "Rafın ilk kitabını bekliyor")} move={move} sections={SECTIONS.map((s) => ({ id: s.id, name: t(s.name), color: s.color }))} books={books.map((b) => ({ id: b.id, title: b.title, color: b.color }))} onBook={(id) => r.push(`/${loc}/library/${id}`)} onSection={(id) => r.push(`/${loc}/library?tab=catalog&topic=${id}`)} /></div>
    <div className="fixed inset-x-0 top-16 z-10 flex flex-wrap items-center justify-center gap-2 px-4 lg:start-[88px]"><LinkBtn small href="/library" icon="Library">{t("إلى الرفوف", "To the shelves", "Raflara")}</LinkBtn><p className="glass rounded-xl px-3 py-1.5 text-[13px] max-lg:hidden">{t("تحرك بالأسهم أو WASD، واسحب لتنظر حولك، واضغط اسم القسم أو الكتاب.", "Move with arrows or WASD, drag to look, click a section or book.", "Oklar ya da WASD ile yürü, sürükleyerek bak, bölüme ya da kitaba tıkla.")}</p></div>
    <div dir="ltr" className="fixed inset-x-0 bottom-24 z-10 flex touch-none justify-center gap-3 select-none lg:hidden"><Btn icon="RotateCcw" aria-label={t("التفت يسارًا", "Turn left", "Sola dön")} {...hold({ turn: 1 })} /><Btn icon="ArrowLeft" aria-label={t("إلى الخلف", "Back", "Geri")} className="-rotate-90" {...hold({ f: -1 })} /><Btn kind="fire" icon="ArrowRight" aria-label={t("إلى الأمام", "Forward", "İleri")} className="-rotate-90" {...hold({ f: 1 })} /><Btn icon="RotateCw" aria-label={t("التفت يمينًا", "Turn right", "Sağa dön")} {...hold({ turn: -1 })} /></div></>;
}
