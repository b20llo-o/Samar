"use client";
import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import type { CastMember } from "@/engine/world/world";
import type { WorldState } from "@/engine/world/types";
import type { Pose } from "@/engine/character/poses";
import type { Expression } from "@/engine/character/face";
import { useStore } from "./store";
import { useTimer } from "./timer";

/** ما تطلبه الصفحة من المشهد الخلفي، دون أن تغيّر عالم المستخدم المحفوظ. */
export const useStage = create<{ over: Partial<WorldState> | null; act: { pose?: Pose; ex?: Expression; matePose?: Pose; mateEx?: Expression; talk?: boolean } | null; canvas: HTMLCanvasElement | null; hud: boolean; ready: boolean }>(() => ({ over: null, act: null, canvas: null, hud: true, ready: false }));
export const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
/** يربط ساعة العالم بساعة المستخدم حين يفعّل ذلك. */
export function useWorld(): WorldState {
  const w = useStore((s) => s.world), real = useStore((s) => s.settings.realTime), dawn = useStore((s) => s.skills.includes("deep3")), over = useStage((s) => s.over), [h, setH] = useState(hourNow);
  useEffect(() => { const i = setInterval(() => setH(hourNow()), 60000); return () => clearInterval(i); }, []);
  return useMemo(() => { const x = { ...w, ...(real ? { hour: h } : {}), ...over }; return dawn && !over && real && x.hour > 4.5 && x.hour < 9 ? { ...x, hour: 6.2 } : x; }, [w, real, h, over, dawn]);
}
/** الشخصيات تتفاعل مع مراحل الجلسة: كتاب عند البدء، قهوة في الاستراحة، احتفال عند الإنجاز. */
export function useCast(place: string): { me?: CastMember; mates: CastMember[] } {
  const chars = useStore((s) => s.characters), active = useStore((s) => s.activeCharacter), comps = useStore((s) => s.companions), cur = useStore((s) => s.activeCompanion), hide = useStore((s) => s.settings.hideCharacter), silent = useStore((s) => s.settings.companionSilent), { phase, pausedLeft } = useTimer(), act = useStage((s) => s.act), sig = useStore((s) => s.signature), [si, setSi] = useState(0), [beat, setBeat] = useState(0);
  // عند اكتمال الجلسة تؤدي شخصيتك الحركة التي صنعتها في استوديو المبدعين
  useEffect(() => { if (phase !== "done" || !sig?.length) return; const i = setTimeout(() => setSi((x) => (x + 1) % sig.length), sig[si % sig.length].s * 1000); return () => clearTimeout(i); }, [phase, sig, si]);
  useEffect(() => { if (silent) return; const i = setInterval(() => setBeat((b) => b + 1), 24000); return () => clearInterval(i); }, [silent]);
  return useMemo(() => {
    const spec = chars.find((c) => c.id === active) ?? chars[0], idle: Pose = place === "camp" ? "warm" : "listen";
    const now = (k: number): { pose: Pose; expression: Expression } => phase === "done" ? { pose: "celebrate", expression: "laugh" } : phase === "break" || pausedLeft !== null ? { pose: "drink", expression: "happy" } : phase === "focus" ? { pose: place === "camp" ? "read" : (["write", "read", "write", "think"] as Pose[])[(beat + k) % 4], expression: "focus" } : { pose: (beat + k) % 3 === 2 ? "read" : idle, expression: "happy" };
    const order = [...comps].sort((a, b) => Number(b.id === cur) - Number(a.id === cur));
    const mates = order.flatMap((c, i) => { const s = chars.find((x) => x.id === c.characterId); if (!s) return []; const n = now(i + 1); return [{ spec: s, pose: i === 0 && act?.matePose ? act.matePose : silent ? "read" as Pose : n.pose, expression: i === 0 && act?.mateEx ? act.mateEx : silent ? "neutral" as Expression : n.expression, talking: i === 0 && !!act?.talk }]; });
    const g = phase === "done" && sig?.length ? sig[si % sig.length] : null, m = g ? { pose: g.pose, expression: g.ex } : now(0); return { me: hide || !spec ? undefined : { spec, pose: act?.pose ?? m.pose, expression: act?.ex ?? m.expression }, mates };
  }, [chars, active, comps, cur, hide, silent, phase, pausedLeft, act, beat, place, sig, si]);
}
