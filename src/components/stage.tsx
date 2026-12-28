"use client";
import { useEffect, useMemo, useState } from "react";
import { life } from "@/engine/pixel/life";
import { Decor, ScenePet } from "@/engine/world/decor";
import World from "@/engine/world/world";
import { activeOccasions } from "@/lib/occasions";
import { useCast, useStage, useWorld } from "@/lib/scene";
import { useStore } from "@/lib/store";
import { useTimer } from "@/lib/timer";
/** المشهد الحي خلف العالم والجلسة والرفيق. */
export default function Stage() {
  const phase = useTimer((s) => s.phase); useEffect(() => { if (phase === "focus" || phase === "done") life.kindle(); return useTimer.subscribe((s) => { life.progress = s.phase === "focus" ? 1 - s.left / Math.max(1, s.planned * 60) : 0; }); }, [phase]);
  const px = useStore((s) => s.settings.pixelSize), w = useWorld(), cast = useCast(w.place), fx = useStore((s) => s.settings.effects), occ = useStore((s) => s.settings.occasions), pet = useStore((s) => s.pets.find((p) => p.id === s.activePet)), o = useMemo(() => activeOccasions(occ)[0], [occ]);
  // تخفيف تلقائي على الأجهزة الضعيفة: أولًا الظلال والتفاصيل، ثم بكسل أكبر
  const [slow, setSlow] = useState(0), eff = slow && fx === "full" ? "soft" : fx, size = px + Math.max(0, slow - 1);
  useEffect(() => () => useStage.setState({ ready: false, canvas: null }), []);
  return <div className="absolute inset-0" aria-hidden><World state={w} me={cast.me} mates={cast.mates} effects={eff} pixel={size} onSlow={() => setSlow((x) => Math.min(3, x + 1))} canvasRef={(c) => useStage.setState({ canvas: c })} onReady={() => useStage.setState({ ready: true })}>{o && <Decor place={w.place} o={o} />}{pet && <ScenePet place={w.place} pet={pet} />}</World></div>;
}
