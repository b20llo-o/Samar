"use client";
import clsx from "clsx";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sound } from "@/engine/sound/engine";
import { SOUNDS, type SoundId } from "@/engine/sound/catalog";
import { placeOf, weatherMix } from "@/engine/world/places";
import { BRAND, LOCALES, LOCALE_NAMES, useLocale, useT } from "@/lib/i18n";
import { MORE, NAV } from "@/lib/nav";
import { dayKey } from "@/lib/rpg";
import { useStage, useWorld } from "@/lib/scene";
import { DEFAULT_RECIPE } from "@/lib/creations";
import { blobs, useStore } from "@/lib/store";
import { clock, restoreTimer, useTimer } from "@/lib/timer";
import { Art, artFor } from "./art";
import { Icon } from "./icons";
import { Btn, Modal, toast, Toasts } from "./ui";
/** المحرك ثلاثي الأبعاد لا يُنزَّل إلا في الصفحات التي تعيش داخل المشهد. */
const Stage = dynamic(() => import("./stage"), { ssr: false });
/** clear: المشهد الحي هو الصفحة. none: للصفحة مشهدها الخاص. وما عداها لوحة مرسومة سلفًا فوق أدوات هادئة. */
const CLEAR = new Set(["world", "session", "companion"]), NONE = new Set(["", "studio", "room", "walk"]);
/** صفحات للقراءة تُرسم على الخادم فورًا، فتراها محركات البحث. */
const PUBLIC = new Set(["", "vision", "plans"]);
export const usePlaying = () => { const [on, set] = useState(false); useEffect(() => { set(sound.playing); return sound.subscribe(() => set(sound.playing)); }, []); return on; };

export function Shell({ children }: { children: React.ReactNode }) {
  const t = useT(), loc = useLocale(), path = usePathname(), parts = path.split("/").slice(2), seg = parts[0] ?? "", mode = NONE.has(seg) || NONE.has(parts[1] ?? "-") ? "none" : CLEAR.has(seg) ? "clear" : "art";
  const hydrated = useStore((s) => s.hydrated), place = useStore((s) => s.world.place), ready = useStage((s) => s.ready), [scrolled, setScrolled] = useState(false), phase = useTimer((s) => s.phase), hud = useStage((s) => s.hud), [more, setMore] = useState(false);
  const landing = seg === "", cinema = seg === "session" && phase === "focus" && !hud;
  useEffect(() => { restoreTimer(); const i = setInterval(() => useTimer.getState().tick(), 250), v = () => { if (document.hidden) useTimer.getState().leave(); else useTimer.getState().tick(); }; document.addEventListener("visibilitychange", v); return () => { clearInterval(i); document.removeEventListener("visibilitychange", v); }; }, []);
  useEffect(() => setMore(false), [path]);
  useEffect(() => { const f = () => setScrolled(scrollY > 24); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const is = (h: string) => path === `/${loc}${h}` || path.startsWith(`/${loc}${h}/`);
  return <>
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-amber focus:px-3 focus:py-2 focus:text-black">{t("تخطَّ إلى المحتوى", "Skip to content", "İçeriğe geç")}</a>
    {mode === "art" && <Art id={artFor(seg)} band />}
    {mode === "clear" && <div className="fixed inset-0 -z-10 bg-dusk"><Art id={place} className={clsx("transition-opacity duration-1000", ready && "opacity-0")} />{hydrated && <Stage />}<div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(14_11_34/0.72),transparent_30%,transparent_84%,rgb(14_11_34/0.5))]" /></div>}
    {!landing && <nav aria-label={t("التنقل", "Navigation", "Gezinme")} className={clsx("rail fixed inset-y-0 start-0 z-30 hidden w-[68px] flex-col overflow-x-hidden overflow-y-auto px-2.5 pb-3 transition-[width,opacity] duration-300 ease-samar hover:w-52 has-[:focus-visible]:w-52 group/rail lg:flex", cinema && "opacity-0 focus-within:opacity-100 hover:opacity-100")}>
      <Link href={`/${loc}`} className="flex h-16 shrink-0 items-center gap-6 px-3 font-display text-2xl leading-none"><Ember /><span className="opacity-0 transition-opacity group-hover/rail:opacity-100 group-has-[:focus-visible]/rail:opacity-100">{t(BRAND)}</span></Link>
      {[0, 1, 2].map((g) => <div key={g} className={clsx("grid gap-0.5", g > 0 && "mt-2 border-t border-line pt-2")}>{NAV.filter((n) => n.group === g).map((n) => <RailLink key={n.href} n={n} on={is(n.href)} />)}</div>)}
      <div className="mt-auto grid gap-0.5 pt-2">{MORE.map((n) => <RailLink key={n.href} n={n} on={is(n.href)} />)}</div>
    </nav>}
    <header className={clsx("inset-x-0 top-0 z-20 flex h-14 items-center justify-between gap-3 px-4 transition-opacity duration-500 lg:h-16", landing ? "absolute sm:px-12" : "fixed lg:ps-24", cinema && "opacity-0 hover:opacity-100 focus-within:opacity-100", mode === "art" && scrolled && "bg-dusk/95 shadow-[0_1px_0_var(--color-line)]")}>
      <Link href={`/${loc}`} className={clsx("flex items-center gap-2 font-display text-2xl leading-none", !landing && "lg:invisible")}><Ember />{t(BRAND)}</Link>
      <div className="flex items-center gap-2"><MiniTimer hide={seg === "session"} />{!landing && <SoundPill />}<LangPick /></div>
    </header>
    <main id="main" className={clsx("relative min-h-dvh", !landing && "pt-14 lg:ps-[68px] lg:pt-16")}>{hydrated || PUBLIC.has(seg) ? children : <div className="grid min-h-[70dvh] place-items-center text-mist" role="status"><span className="flex items-center gap-2"><Ember />{t("نشعل النار…", "Lighting the fire…", "Ateş yakılıyor…")}</span></div>}</main>
    {!landing && <nav aria-label={t("التنقل السفلي", "Bottom navigation", "Alt gezinme")} className={clsx("rail fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden", cinema && "opacity-15 focus-within:opacity-100")}>{["/world", "/session", "/desk", "/companion"].map((h) => NAV.find((n) => n.href === h)!).map((n) => <Link key={n.href} href={`/${loc}${n.href}`} aria-current={is(n.href) ? "page" : undefined} className={clsx("grid justify-items-center gap-0.5 py-2 text-[11px]", is(n.href) ? "text-amber" : "text-mist")}><Icon n={n.icon} s={20} />{t(n.name)}</Link>)}<button type="button" onClick={() => setMore(true)} className="grid justify-items-center gap-0.5 py-2 text-[11px] text-mist"><Icon n="LayoutGrid" s={20} />{t("المزيد", "More", "Daha")}</button></nav>}
    <Modal open={more} onClose={() => setMore(false)} title={t("كل الأقسام", "All sections", "Tüm bölümler")}><div className="grid grid-cols-3 gap-2">{[...NAV, ...MORE].map((n) => <Link key={n.href} href={`/${loc}${n.href}`} className="grid justify-items-center gap-1.5 rounded-xl bg-white/6 px-1 py-3 text-center text-xs"><Icon n={n.icon} s={21} className="text-amber" />{t(n.name)}</Link>)}</div><div className="mt-4"><SoundBar flat /></div></Modal>
    <Toasts /><SoundSync /><ThemeSync /><NameSync /><Reminders />
  </>;
}
const Ember = () => <svg viewBox="0 0 24 24" className="size-6" aria-hidden><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.6-7C10 8 11 5 12 2z" fill="#F5C26B" /><path d="M12 11c.6 2 3 3 3 5.6a3 3 0 0 1-6 0c0-2 2-3 3-5.6z" fill="#fff4d8" /></svg>;
function RailLink({ n, on }: { n: (typeof MORE)[number]; on: boolean }) { const loc = useLocale(), t = useT(); return <Link href={`/${loc}${n.href}`} aria-current={on ? "page" : undefined} title={t(n.name)} className={clsx("flex h-9 shrink-0 items-center gap-6 rounded-lg px-3.5 [@media(max-height:790px)]:h-8 text-sm whitespace-nowrap transition-colors", on ? "bg-amber text-[#2a1a05]" : "text-mist hover:bg-white/8 hover:text-moon")}><Icon n={n.icon} s={19} className="shrink-0" />{t(n.name)}</Link>; }
/** زر واحد للصوت في الرأس، وتحته لوحة صغيرة لمن أراد التفصيل. */
function SoundPill() {
  const t = useT(), on = usePlaying(), w = useWorld(), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); }; addEventListener("pointerdown", f); addEventListener("keydown", f); return () => { removeEventListener("pointerdown", f); removeEventListener("keydown", f); }; }, [open]);
  return <div ref={box} className="relative hidden lg:block"><div className="flex h-10 items-center rounded-xl border border-line bg-dusk/80"><button type="button" aria-label={on ? t("إيقاف الصوت", "Pause sound", "Sesi durdur") : t("تشغيل الصوت", "Play sound", "Sesi çal")} onClick={() => (on ? sound.pause() : void sound.play())} className="grid size-10 place-items-center rounded-xl text-amber hover:bg-white/8"><Icon n={on ? "Pause" : "Play"} s={17} /></button><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-full items-center gap-2 rounded-xl pe-3 ps-1 text-[13px] text-moon/90 hover:text-moon">{t(placeOf(w.place).name)}<Icon n="ChevronDown" s={14} className="text-mist" /></button></div>
    {open && <div className="absolute end-0 top-12 w-[25rem]"><SoundBar /></div>}</div>;
}
/** الشخصية الأولى تحمل اسم الموقع بلغة الطالب، ما لم يغيّره. */
function NameSync() { const loc = useLocale(), c = useStore((s) => s.characters.find((x) => x.name === BRAND.ar || x.name === BRAND.en)); useEffect(() => { if (c && c.name !== BRAND[loc]) useStore.getState().patch("characters", c.id, { name: BRAND[loc] }); }, [c, loc]); return null; }
/** تذكير قبل الموعد بعشر دقائق، ما دام الموقع مفتوحًا في نافذة. */
function Reminders() {
  const t = useT(), on = useStore((s) => s.settings.reminders), ev = useStore((s) => s.events);
  useEffect(() => { if (!on) return; const k = "samar-reminded", f = () => { const now = Date.now(), seen = JSON.parse(localStorage.getItem(k) ?? "[]") as string[]; for (const e of ev) { if (!e.time || e.done || seen.includes(e.id)) continue; const m = (Date.parse(`${e.date}T${e.time}`) - now) / 6e4; if (m > 0 && m <= 10) { localStorage.setItem(k, JSON.stringify([...seen, e.id].slice(-200))); const x = t(`بعد ${Math.ceil(m)} دقائق: ${e.title}`, `In ${Math.ceil(m)} minutes: ${e.title}`, `${Math.ceil(m)} dakika sonra: ${e.title}`); toast(x, "Bell"); if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) new Notification(x); } } }; f(); const i = setInterval(f, 30000); return () => clearInterval(i); }, [on, ev, t]);
  return null;
}
/** سمة المستخدم تبدل متغيرات الألوان نفسها، فتشمل كل الصفحات. */
function ThemeSync() { const th = useStore((s) => s.theme); useEffect(() => { const st = document.documentElement.style, k = ["midnight", "night", "lavender", "amber", "moon"] as const; k.forEach((x) => (th ? st.setProperty(`--color-${x}`, th[x]) : st.removeProperty(`--color-${x}`))); if (th) st.setProperty("--color-dusk", th.midnight); else st.removeProperty("--color-dusk"); }, [th]); return null; }
function SoundSync() {
  const recipe = useStore((s) => s.recipe), rf = useStore((s) => s.recipeFile); useEffect(() => { if (!recipe && !rf) return; void (async () => { const b = rf ? await blobs.get(rf) : undefined; await sound.setRecipe(recipe ?? DEFAULT_RECIPE, await b?.arrayBuffer()); })().catch(() => undefined); }, [recipe, rf]);
  const w = useWorld(), mix = useStore((s) => s.mix), pl = placeOf(w.place);
  useEffect(() => sound.setMix(weatherMix(mix, w.weather, pl, w.fire)), [mix, w.weather, w.fire, pl]);
  useEffect(() => { sound.setRoom(pl.reverb); SOUNDS.forEach((s) => sound.setPosition(s.id as SoundId, pl.sources[s.id] ?? s.pos)); }, [pl]);
  useEffect(() => sound.setWindow(w.windowOpen, !!pl.outdoor), [w.windowOpen, pl]);
  return null;
}
export function SoundBar({ flat }: { flat?: boolean }) {
  const t = useT(), loc = useLocale(), on = usePlaying(), w = useWorld(), pl = placeOf(w.place), mix = useStore((s) => s.mix), setWorld = useStore((s) => s.setWorld), [vol, setVol] = useState(80), top = SOUNDS.filter((s) => (mix[s.id] ?? 0) > 0).sort((a, b) => mix[b.id]! - mix[a.id]!).slice(0, 3);
  return <div className={clsx("mx-auto flex max-w-2xl items-center gap-2 rounded-2xl px-2 py-1.5", flat ? "bg-white/6" : "glass")}><Btn small kind={on ? "soft" : "fire"} icon={on ? "Pause" : "Play"} aria-label={on ? t("إيقاف الصوت", "Pause sound", "Sesi durdur") : t("تشغيل الصوت", "Play sound", "Sesi çal")} onClick={() => (on ? sound.pause() : void sound.play())} />
    <Link href={`/${loc}/sound`} className="min-w-0 flex-1 truncate text-[13px]"><span className="text-moon">{t(pl.name)}</span><span className="text-mist ms-2">{top.length ? top.map((s) => t(s.name)).join(t("، ", ", ", ", ")) : t("صمت", "Silence", "Sessizlik")}</span></Link>
    {pl.hasWindow && <Btn small kind="ghost" icon="DoorOpen" on={w.windowOpen} title={w.windowOpen ? t("أغلق النافذة", "Close the window", "Pencereyi kapat") : t("افتح النافذة", "Open the window", "Pencereyi aç")} aria-label={t("النافذة", "Window", "Pencere")} onClick={() => setWorld({ windowOpen: !w.windowOpen })} />}{pl.hasFire && <Btn small kind="ghost" icon="Flame" on={w.fire} title={w.fire ? t("أطفئ النار", "Put out the fire", "Ateşi söndür") : t("أشعل النار", "Light the fire", "Ateşi yak")} aria-label={t("النار", "Fire", "Ateş")} onClick={() => setWorld({ fire: !w.fire })} />}
    <Icon n={vol ? "Volume2" : "VolumeX"} s={16} className="text-mist" /><input type="range" aria-label={t("مستوى الصوت", "Volume", "Ses düzeyi")} min={0} max={100} value={vol} onChange={(e) => { setVol(+e.target.value); sound.setVolume(+e.target.value / 100); }} className="w-24" /></div>;
}
function MiniTimer({ hide }: { hide: boolean }) { const { phase, left, pausedLeft } = useTimer(), loc = useLocale(), t = useT(); if (hide || phase === "idle") return null; return <Link href={`/${loc}/session`} className="glass flex h-10 items-center gap-2 rounded-xl px-3 text-sm tabular-nums"><Icon n={phase === "break" ? "Coffee" : phase === "done" ? "Check" : pausedLeft !== null ? "Pause" : "Flame"} s={16} className="text-amber" />{phase === "done" ? t("اكتملت", "Done", "Bitti") : <span dir="ltr">{clock(left)}</span>}</Link>; }
function LangPick() { const loc = useLocale(), path = usePathname(), r = useRouter(), t = useT(); return <select aria-label={t("اللغة", "Language", "Dil")} value={loc} onChange={(e) => { document.cookie = `lang=${e.target.value};path=/;max-age=31536000;samesite=lax`; r.push(path.replace(/^\/[a-z]{2}/, `/${e.target.value}`)); }} className="h-10 rounded-xl border border-line bg-dusk/80 px-2 text-[13px]">{LOCALES.map((x) => <option key={x} value={x}>{LOCALE_NAMES[x]}</option>)}</select>; }
