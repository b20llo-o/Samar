"use client";
import { create } from "zustand";
import { sound } from "@/engine/sound/engine";
import { useStore } from "./store";
/** مؤقت مبني على وقت الساعة لا على عدد النبضات، فلا ينحرف إن أبطأ المتصفح التبويب الخلفي. */
export type Phase = "idle" | "focus" | "break" | "done";
type Timer = {
  phase: Phase; planned: number; breakMin: number; endAt: number; startedAt: number; pausedLeft: number | null; left: number; subject: string; shield: boolean; leaves: number; split: boolean; half: boolean; lastMinutes: number;
  start: (min?: number, at?: number) => void; pause: () => void; resume: () => void; reset: () => void; takeBreak: () => void; tick: () => void; set: (p: Partial<Pick<Timer, "planned" | "breakMin" | "subject" | "shield" | "split">>) => void; leave: () => void;
};
const KEY = "samar-timer";
const save = (s: Timer) => { try { sessionStorage.setItem(KEY, JSON.stringify({ phase: s.phase, planned: s.planned, breakMin: s.breakMin, endAt: s.endAt, startedAt: s.startedAt, pausedLeft: s.pausedLeft, subject: s.subject, shield: s.shield, leaves: s.leaves, split: s.split, half: s.half })); } catch { /* التخزين ممتلئ أو ممنوع: يبقى المؤقت في الذاكرة */ } };
export const useTimer = create<Timer>((set, get) => {
  const go = (p: Partial<Timer>) => { set(p); save(get()); };
  const log = (minutes: number, completed: boolean) => { const s = get(), m = Math.round(minutes * 10) / 10; if (m >= 1) useStore.getState().finishSession({ start: s.startedAt, minutes: m, planned: s.planned, completed, subject: s.subject, place: useStore.getState().world.place }); go({ lastMinutes: m }); };
  return {
    phase: "idle", planned: 50, breakMin: 10, endAt: 0, startedAt: 0, pausedLeft: null, left: 50 * 60, subject: "", shield: false, leaves: 0, split: false, half: false, lastMinutes: 0,
    start: (min, at) => { const planned = min ?? get().planned, t = at ?? Date.now(); go({ planned, phase: "focus", startedAt: t, endAt: t + planned * 6e4, pausedLeft: null, left: planned * 60, leaves: 0, half: false }); },
    pause: () => { const s = get(); if (s.phase !== "idle" && s.phase !== "done") go({ pausedLeft: Math.max(0, s.endAt - Date.now()) }); },
    resume: () => { const s = get(); if (s.pausedLeft !== null) go({ endAt: Date.now() + s.pausedLeft, pausedLeft: null }); },
    reset: () => { const s = get(); if (s.phase === "focus") log(s.planned - (s.pausedLeft ?? Math.max(0, s.endAt - Date.now())) / 6e4, false); go({ phase: "idle", pausedLeft: null, left: s.planned * 60 }); },
    takeBreak: () => go({ phase: "break", startedAt: Date.now(), endAt: Date.now() + get().breakMin * 6e4, pausedLeft: null, left: get().breakMin * 60 }),
    set: (p) => { const s = get(); go({ ...p, ...(p.planned && s.phase === "idle" ? { left: p.planned * 60 } : {}) }); },
    leave: () => { if (get().phase === "focus" && get().pausedLeft === null) go({ leaves: get().leaves + 1 }); },
    tick: () => {
      const s = get(); if (s.phase === "idle" || s.phase === "done") return;
      const ms = s.pausedLeft ?? s.endAt - Date.now(), left = Math.max(0, Math.ceil(ms / 1000)); if (left !== s.left) set({ left });
      if (ms > 0 || s.pausedLeft !== null) return;
      if (s.phase === "focus") { log(s.planned, true); go({ phase: "done", left: 0 }); sound.chime(); } else { go({ phase: "idle", left: s.planned * 60 }); sound.chime(false); }
    },
  };
});
export const restoreTimer = () => { try { const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); if (v) { useTimer.setState({ ...v, left: v.phase === "idle" ? v.planned * 60 : 0 }); useTimer.getState().tick(); } } catch { /* قيمة تالفة: نبدأ من جديد */ } };
export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
