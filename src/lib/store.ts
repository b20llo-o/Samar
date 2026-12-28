"use client";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { clear, del, entries, get, set as idbSet } from "idb-keyval";
import type { Session, Counters } from "./rpg";
import { dayKey } from "./rpg";
import type { Card } from "./srs";
import type { MapNode, Question } from "./study-text";
import { DEFAULT_CHARACTER, type CharacterSpec } from "@/engine/character/spec";
import { DEFAULT_MIX, type Mix } from "@/engine/sound/catalog";
import type { WorldState } from "@/engine/world/types";
import type { Recipe, Step, Theme } from "./creations";
import type { PlacedItem, RoomState } from "@/engine/room/types";

export type Task = { id: string; title: string; project: string; done: boolean; doneAt?: number; due?: string; createdAt: number };
export type CalEvent = { id: string; title: string; date: string; time?: string; kind: "exam" | "lecture" | "study" | "other"; done?: boolean };
export type Note = { id: string; title: string; body: string; tags: string; updated: number };
export type Deck = { id: string; name: string };
export type MindMap = { id: string; title: string; nodes: MapNode[] };
export type Habit = { id: string; name: string; days: string[] };
export type Grade = { id: string; course: string; name: string; score: number; max: number; weight: number };
export type Ref = { id: string; type: "article" | "book" | "web"; authors: string; title: string; year: string; source: string; url: string; topic: string };
export type Exam = { id: string; title: string; questions: Question[]; results: { at: number; score: number }[] };
export type Snippet = { id: string; name: string; lang: "js" | "html" | "python" | "sql" | "cpp"; code: string };
export type Highlight = { id: string; page: number; text: string; comment: string; color: string; rects: [number, number, number, number][] };
export type Book = { id: string; title: string; author: string; color: string; cover?: string; source: "upload" | "gutenberg" | "manual"; format?: "pdf" | "txt" | "epub"; url?: string; pages: number; page: number; status: "want" | "reading" | "done"; doneAt?: number; deadline?: string; notes: { id: string; text: string; at: number }[]; quotes: { id: string; text: string; page: number }[]; review?: string; rating?: number; summary?: string; highlights: Highlight[]; course?: string };
export type Companion = { id: string; name: string; characterId: string; type: string; speech: string; interests: string; lang: string; specialty: string; chat: { role: "user" | "assistant"; text: string; at: number }[] };
export type Plant = { id: string; kind: string; plantedAt: number; growth: number; slot: number };
export type Pet = { id: string; kind: string; name: string; color: string; fed: number };
export type Photo = { id: string; at: number; caption: string; place: string };
export type Letter = { id: string; text: string; openAt: string; at: number; read?: boolean };
export type Creation = { id: string; kind: string; name: string; data: unknown; at: number; license: string; published?: boolean };
export type Settings = {
  effects: "full" | "soft" | "simple"; pixelSize: number; realTime: boolean; occasions: string[]; dailyGoal: number; companionSilent: boolean;
  reminders: boolean; shieldSites: string; aiContext: boolean; displayName: string; hideCharacter: boolean;
};

export type Data = {
  settings: Settings; sessions: Session[]; tasks: Task[]; events: CalEvent[]; notes: Note[]; decks: Deck[]; cards: Card[]; reviews: number;
  maps: MindMap[]; habits: Habit[]; grades: Grade[]; refs: Ref[]; exams: Exam[]; snippets: Snippet[]; goals: { id: string; text: string; done: boolean }[];
  books: Book[]; mixes: { id: string; name: string; mix: Mix }[]; mix: Mix; characters: CharacterSpec[]; activeCharacter: string;
  companions: Companion[]; activeCompanion?: string; room: RoomState; plants: Plant[]; pets: Pet[]; activePet?: string; photos: Photo[]; creations: Creation[];
  letters: Letter[]; contacts: { id: string; name: string }[]; theme?: Theme; recipe?: Recipe; recipeFile?: string; signature?: Step[]; faculty?: string; studentNo?: string; skills: string[]; world: WorldState; languageScore: Record<string, number>; giftsOpened: string[]; seenIntro: boolean;
};
type Listed = { [K in keyof Data]-?: Data[K] extends { id: string }[] ? K : never }[keyof Data] & keyof Data;
type Items<K extends Listed> = NonNullable<Data[K]> extends (infer X)[] ? X : never;
type Store = Data & {
  hydrated: boolean;
  set: (p: Partial<Data>) => void;
  add: <K extends Listed>(k: K, x: Items<K>) => void;
  patch: <K extends Listed>(k: K, id: string, p: Partial<Items<K>>) => void;
  remove: (k: Listed, id: string) => void;
  toggleTask: (id: string) => void;
  finishSession: (s: Omit<Session, "id">) => void;
  setSettings: (p: Partial<Settings>) => void;
  setWorld: (p: Partial<WorldState>) => void;
};

export const uid = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const it = (id: string, kind: string, x: number, z: number, rot = 0, color?: string, wall?: boolean): PlacedItem => ({ id, kind, x, z, rot, color, floor: 0, wall });

export const initial: Data = {
  settings: { effects: "full", pixelSize: 2, realTime: true, occasions: ["ramadan", "fitr", "adha", "winter", "spring", "newyear"], dailyGoal: 180, companionSilent: false, reminders: false, shieldSites: "", aiContext: false, displayName: "", hideCharacter: false },
  sessions: [], tasks: [], events: [], notes: [], decks: [], cards: [], reviews: 0, maps: [], habits: [], grades: [], refs: [], exams: [], snippets: [], goals: [], books: [], mixes: [],
  mix: DEFAULT_MIX, characters: [DEFAULT_CHARACTER], activeCharacter: DEFAULT_CHARACTER.id, companions: [],
  room: { type: "room", floors: 1, size: 6, floorMat: "oak", wallMat: "plaster", windowKind: "wide", doorKind: "wood", items: [it("a", "desk", 0, -2, 0), it("b", "chair", 0, -1.1, 2), it("c", "bookshelf", -2.4, -2.5, 0), it("d", "bed", 2, 0.6, 0), it("e", "rug", 0, 0.6, 0), it("f", "plant", 2.5, -2.4, 0), it("g", "lamp", 0.6, -2.1, 0), it("h", "wallclock", -1.2, -3, 0, undefined, true), it("w", "window", 0.2, -3, 0, undefined, true), it("i", "calendar", 2.2, -3, 0, undefined, true), it("j", "board", -3, 0, 1, undefined, true)] },
  plants: [], pets: [], photos: [], creations: [], letters: [], contacts: [], skills: [], languageScore: {}, giftsOpened: [], seenIntro: false,
  world: { place: "camp", hour: 21, season: "summer", weather: "clear", windowOpen: false, fire: true, lamps: 0.8, people: 0.6, cam: 0 },
};

// IndexedDB بدل localStorage لأن الملاحظات والكتب تتجاوز حد 5MB
const idb: StateStorage = {
  getItem: async (k) => (await get<string>(k)) ?? null,
  setItem: (k, v) => idbSet(k, v),
  removeItem: (k) => del(k),
};

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...initial,
      hydrated: false,
      set: (p) => set(p),
      add: (k, x) => set((s) => ({ [k]: [...(s[k] as { id: string }[]), x] }) as unknown as Partial<Store>),
      patch: (k, id, p) => set((s) => ({ [k]: (s[k] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) }) as unknown as Partial<Store>),
      remove: (k, id) => set((s) => ({ [k]: (s[k] as { id: string }[]).filter((x) => x.id !== id) }) as unknown as Partial<Store>),
      toggleTask: (id) =>
        set((s) => {
          const t = s.tasks.find((x) => x.id === id);
          if (!t) return {};
          const done = !t.done;
          return { tasks: s.tasks.map((x) => (x.id === id ? { ...x, done, doneAt: done ? Date.now() : undefined } : x)), plants: grow(s.plants, done ? 8 : -8) };
        }),
      finishSession: (x) => set((s) => ({ sessions: [...s.sessions, { ...x, id: uid() }], plants: grow(s.plants, x.minutes / 5) })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      setWorld: (p) => set((s) => ({ world: { ...s.world, ...p } })),
    }),
    {
      name: "samar",
      version: 2,
      // النسخة الثانية: بكسل أدق لمن لم يغيّر الحجم بنفسه
      migrate: (old, v) => { const d = old as Partial<Data>; if (v < 2 && d?.settings?.pixelSize === 3) return { ...d, settings: { ...d.settings, pixelSize: 2 } }; return d; },
      storage: createJSONStorage(() => idb),
      partialize: (s) => { const { hydrated: _h, ...rest } = s; void _h; return rest; },
      merge: (saved, cur) => {
        const v = (saved ?? {}) as Partial<Data>;
        return { ...cur, ...v, settings: { ...cur.settings, ...v.settings }, world: { ...cur.world, ...v.world } };
      },
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
      skipHydration: true,
    },
  ),
);
const grow = (p: Plant[], by: number) => p.map((x) => ({ ...x, growth: Math.max(0, Math.min(100, x.growth + by)) }));

export const counters = (s: Data): Counters => ({
  tasksDone: s.tasks.filter((t) => t.done).length,
  tasksOnTime: s.tasks.filter((t) => t.done && (!t.due || dayKey(t.doneAt ?? 0) <= t.due)).length,
  tasksTotal: s.tasks.length, reviews: s.reviews, booksDone: s.books.filter((b) => b.status === "done").length,
  exams: s.exams.reduce((a, e) => a + e.results.length, 0), notes: s.notes.length, maps: s.maps.length,
  creations: s.creations.length + s.characters.length - 1 + s.mixes.length,
});
const OPTIONAL = ["activeCompanion", "activePet", "faculty", "studentNo", "theme", "recipe", "recipeFile", "signature"] as const;
export const pickData = (s: Data): Data => Object.fromEntries(([...Object.keys(initial), ...OPTIONAL] as (keyof Data)[]).filter((k) => s[k] !== undefined).map((k) => [k, s[k]])) as Data;
/** ملفات المستخدم (كتب، صور) تُحفظ منفصلة عن الحالة. */
export const blobs = { put: (id: string, b: Blob) => idbSet(`blob:${id}`, b), get: (id: string) => get<Blob>(`blob:${id}`), del: (id: string) => del(`blob:${id}`) };

/** نسخة كاملة: البيانات والملفات المرفوعة معًا في ملف ZIP واحد. */
export async function exportAll(): Promise<Blob> { const { default: Z } = await import("jszip"), z = new Z(); z.file("samar.json", JSON.stringify(pickData(useStore.getState()), null, 1)); for (const [k, v] of await entries()) if (typeof k === "string" && k.startsWith("blob:") && v instanceof Blob) z.file(`files/${k.slice(5)}`, v, { comment: v.type }); return z.generateAsync({ type: "blob" }); }
export async function importAll(f: Blob) {
  const { default: Z } = await import("jszip"), z = await Z.loadAsync(f), j = z.file("samar.json"); if (!j) throw new Error("format"); const raw = JSON.parse(await j.async("string")) as Record<string, unknown>, out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(initial)) { const r = raw[k]; if (r === undefined || r === null) continue; if (Array.isArray(v) !== Array.isArray(r) || typeof v !== typeof r) throw new Error("format"); out[k] = v && typeof v === "object" && !Array.isArray(v) ? { ...v, ...(r as object) } : r; }
  for (const k of OPTIONAL) if (raw[k] !== undefined) out[k] = raw[k];
  for (const e of Object.values(z.files)) if (!e.dir && e.name.startsWith("files/")) await idbSet(`blob:${e.name.slice(6)}`, new Blob([await e.async("arraybuffer")], { type: e.comment ?? "" }));
  useStore.setState(out as Partial<Data>);
}
export async function eraseAll() { await clear(); Object.keys(localStorage).filter((k) => k.startsWith("samar")).forEach((k) => localStorage.removeItem(k)); }
