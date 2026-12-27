"use client";
import { useEffect, useRef, useState } from "react";
import { Btn, LinkBtn, Slider } from "@/components/ui";
import type { PixelStage } from "@/engine/pixel/stage";
import { useLocale, useT } from "@/lib/i18n";
/** تجربة مستقلة: الغرفة نفسها بأسلوب البكسل أو بالعرض العادي. الواجهة من HTML فوق اللوحة، فلا يمسها التأثير. */
export default function Pixel() {
  const t = useT(), loc = useLocale(), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<PixelStage | null>(null), [on, setOn] = useState(true), [size, setSize] = useState(3), [state, setState] = useState<"load" | "ok" | "alone" | "fail">("load"), now = useRef({ on, size });
  useEffect(() => { document.title = t("غرفة البكسل", "Pixel Room", "Piksel Odası"); let live = true; void import("@/engine/pixel/stage").then(async (m) => { if (!live || !canvas.current) return; const s = new m.PixelStage(canvas.current); stage.current = s; s.pixel = now.current.on; s.size = now.current.size; const got = await s.ready; if (live) setState(got ? "ok" : "alone"); }).catch((e) => { console.warn("pixel", e); if (live) setState("fail"); }); return () => { live = false; stage.current?.dispose(); stage.current = null; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { now.current = { on, size }; if (stage.current) { stage.current.pixel = on; stage.current.size = size; } }, [on, size]);
  return <main className="relative h-dvh overflow-hidden bg-[#0d0a14]">
    <div className="absolute inset-0"><canvas key="c" ref={canvas} className="block size-full cursor-grab touch-none active:cursor-grabbing" role="img" aria-label={t("غرفة ليلية فيها فتاة تكتب عند مكتب مضاء، ومدفأة مشتعلة، ونافذة يهطل خلفها المطر", "A night room: a girl writing at a lamplit desk, a burning hearth and rain behind the window", "Gece odası: lambalı masada yazan bir kız, yanan şömine ve camın ardında yağmur")} /></div>
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4"><h1 className="font-display text-3xl [text-shadow:0_2px_12px_#000]">{t("غرفة البكسل", "Pixel Room", "Piksel Odası")}</h1><div className="pointer-events-auto"><LinkBtn href={`/${loc}/world`} small icon="Compass">{t("العالم", "World", "Dünya")}</LinkBtn></div></header>
    <section aria-label={t("إعدادات العرض", "Display settings", "Görüntü ayarları")} className="glass absolute inset-x-4 bottom-4 mx-auto grid max-w-xl items-center gap-x-5 gap-y-2 rounded-2xl p-3 sm:grid-cols-[auto_1fr]">
      <Btn kind="fire" icon={on ? "Eye" : "LayoutGrid"} onClick={() => setOn(!on)}>{on ? t("العرض العادي", "Normal view", "Normal görünüm") : t("عرض البكسل", "Pixel view", "Piksel görünüm")}</Btn>
      <div className={on ? "" : "pointer-events-none opacity-40"} inert={!on}><Slider label={t("حجم البكسل", "Pixel size", "Piksel boyutu")} min={2} max={10} step={1} value={size} show={`${size}`} onChange={setSize} /></div>
      <p className="text-xs text-mist sm:col-span-2" role="status">{state === "load" ? t("الشخصية تصل بعد لحظات", "The character is on her way", "Karakter birazdan geliyor") : state === "alone" ? t("تعذر تحميل الشخصية، والغرفة تعمل بدونها.", "The character couldn't load; the room works without her.", "Karakter yüklenemedi; oda onsuz çalışıyor.") : state === "fail" ? t("هذا المتصفح لا يدعم الرسم ثلاثي الأبعاد. جرّب متصفحًا أحدث.", "This browser can't draw 3D. Try a newer one.", "Bu tarayıcı 3B çizemiyor. Daha yeni birini dene.") : t("اسحب المشهد لتتجول في الغرفة.", "Drag the scene to look around the room.", "Odaya bakınmak için sahneyi sürükle.")}</p>
    </section></main>;
}
