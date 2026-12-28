"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { art } from "@/components/art";
import { Icon } from "@/components/icons";
import { Btn, LinkBtn, Slider } from "@/components/ui";
import type { RealmStage } from "@/engine/realm/realm";
import { PLACES, placeOf } from "@/engine/world/places";
import type { PlaceId } from "@/engine/world/types";
import { useLocale, useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";

type At = PlaceId | "all" | "tour";
/** مملكة سَمَر: الأماكن الثمانية كلها في مشهد واحد حي، تطير إلى أيها شئت ثم تدخله. */
export default function RealmPage() {
  const t = useT(), loc = useLocale(), router = useRouter(), size = useStore((s) => Math.max(1, s.settings.pixelSize - 1)), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<RealmStage | null>(null), signs = useRef<Partial<Record<PlaceId, HTMLButtonElement | null>>>({}), [done, setDone] = useState(0), [state, setState] = useState<"load" | "ok" | "fail">("load"), [at, setAt] = useState<At>("all"), [night, setNight] = useState(0.85), now = useRef({ at, night, size });
  useEffect(() => { document.title = t("مملكة سَمَر", "The Realm of Samar", "Samar Diyarı"); }, [t]);
  useEffect(() => { now.current = { at, night, size }; const s = stage.current; if (s) { s.night = night; s.size = size; } }, [at, night, size]);
  useEffect(() => {
    let live = true;
    void import("@/engine/realm/realm").then(async ({ RealmStage, SIGNS }) => {
      if (!live || !canvas.current) return; const s = new RealmStage(canvas.current); stage.current = s; s.night = now.current.night; s.size = now.current.size; s.onEnd = () => setAt("all");
      // اللافتات عناصر HTML فوق اللوحة، تتبع مواضعها في المشهد كل إطار
      s.onFrame = () => { for (const p of PLACES) { const el = signs.current[p.id]; if (!el) continue; const q = now.current.at === "all" ? s.project(SIGNS[p.id]) : null; const wide = innerWidth >= 640; el.style.visibility = q && q.x > (wide ? -12 : 14) && q.x < (wide ? 112 : 86) && q.y > 0 ? "visible" : "hidden"; if (q) { el.style.left = `${Math.min(94, Math.max(6, q.x))}%`; el.style.top = `${Math.min(90, Math.max(11, q.y))}%`; } } };
      await s.load((p) => live && setDone(p)); if (live) setState("ok");
    }).catch((e) => { console.warn("realm", e); if (live) setState("fail"); });
    return () => { live = false; stage.current?.dispose(); stage.current = null; };
  }, []);
  const go = (v: At) => { setAt(v); if (v === "tour") stage.current?.play(); else stage.current?.go(v); };
  const enter = (id: PlaceId) => { const p = placeOf(id), { hour, ...d } = p.defaults, { settings, setWorld, set, world } = useStore.getState(); setWorld({ place: id, cam: 0, windowOpen: false, ...d, ...(settings.realTime ? {} : { hour: hour ?? world.hour }) }); set({ mix: { ...p.mix } }); router.push(`/${loc}/world`); };
  const place = at === "all" || at === "tour" ? null : placeOf(at);
  return <main className="relative h-dvh overflow-hidden bg-dusk">
    <picture aria-hidden><source media="(max-aspect-ratio: 4/5)" srcSet={art("all", "tall")} /><img src={art("all")} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" /></picture>
    <canvas ref={canvas} className={clsx("absolute inset-0 block size-full cursor-grab touch-none transition-opacity duration-1000 active:cursor-grabbing", state !== "ok" && "opacity-0")} role="img" aria-label={t("وادٍ واسع عند الليل: مكتبة عظيمة على شلالين، وقطار يعبر جسرًا، وحي دمشقي وآخر ياباني حول بحيرة، وجزر تطفو تحت القمر", "A wide valley at night: a great library over two waterfalls, a train on a viaduct, a Damascene and a Japanese quarter around a lake, and islands floating under the moon", "Gece geniş bir vadi: iki şelale üstünde büyük kütüphane, köprüden geçen tren, göl çevresinde Şam ve Japon mahalleleri, ay altında yüzen adalar")} />
    {state === "ok" && <div dir="ltr" className="pointer-events-none absolute inset-0">{PLACES.map((p) => <button key={p.id} ref={(e) => { signs.current[p.id] = e; }} type="button" onClick={() => go(p.id)} style={{ visibility: "hidden" }} className="glass pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] transition-colors hover:!bg-amber hover:text-[#2a1a05] max-sm:px-1.5 max-sm:text-[11px]"><Icon n={p.icon} s={14} /><span dir="auto">{t(p.name)}</span></button>)}</div>}
    {state !== "ok" && <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-3 bg-linear-to-t from-dusk to-transparent px-6 pt-24 pb-10 text-center" role="status">{state === "fail" ? <p className="max-w-sm">{t("هذا المتصفح لا يدعم الرسم ثلاثي الأبعاد. جرّب متصفحًا أحدث.", "This browser can't draw 3D. Try a newer one.", "Bu tarayıcı 3B çizemiyor. Daha yeni birini dene.")}</p> : <><p className="font-display text-2xl">{t("تُشعَل مصابيح المملكة", "Lighting the lamps", "Lambalar yakılıyor")}</p><div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-amber transition-[width] duration-300" style={{ width: `${done * 100}%` }} /></div></>}</div>}
    <header className={clsx("pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 transition-opacity duration-700", at === "tour" && "opacity-0")} inert={at === "tour"}><div className="max-w-md [text-shadow:0_2px_12px_#0d0a24]"><h1 className="text-3xl sm:text-4xl">{place ? t(place.name) : t("مملكة سَمَر", "The Realm of Samar", "Samar Diyarı")}</h1>{place && <p className="text-moon/90">{t(place.desc)}</p>}</div><div className="pointer-events-auto"><LinkBtn href="/world" small icon="Compass">{t("العالم", "World", "Dünya")}</LinkBtn></div></header>
    {state === "ok" && <section aria-label={t("التجول", "Getting around", "Gezinme")} className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-center gap-2">
      {at !== "tour" && <div role="group" aria-label={t("الأماكن", "Places", "Mekânlar")} className="flex w-full gap-1.5 overflow-x-auto pb-1 sm:hidden">{PLACES.map((p) => <button key={p.id} type="button" aria-pressed={p.id === at} onClick={() => go(p.id)} className={clsx("glass flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px]", p.id === at && "!bg-amber text-[#2a1a05]")}><Icon n={p.icon} s={14} />{t(p.name)}</button>)}</div>}
      {place ? <><Btn kind="fire" icon={place.icon} onClick={() => enter(place.id)}>{t("ادخل المكان", "Go inside", "İçeri gir")}</Btn><Btn icon="Map" onClick={() => go("all")}>{t("المملكة كلها", "Whole realm", "Tüm diyar")}</Btn></> : at === "tour" ? <Btn icon="Pause" onClick={() => go("all")}>{t("أوقف الرحلة", "Stop the tour", "Turu durdur")}</Btn> : <><Btn kind="fire" icon="Play" onClick={() => go("tour")}>{t("ابدأ الرحلة", "Start the tour", "Tura başla")}</Btn><div className="glass w-56 rounded-xl px-3 py-1.5"><Slider icon="Moon" label={t("حلول الليل", "Night", "Gece")} value={night} show={`${Math.round(night * 100)}%`} onChange={setNight} /></div></>}
    </section>}
  </main>;
}
