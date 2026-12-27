"use client";
import { useEffect, useState } from "react";
import World from "@/engine/world/world";
import { placeOf } from "@/engine/world/places";
import { DEFAULT_CHARACTER } from "@/engine/character/spec";
import { npc } from "@/engine/world/kit";
import type { WorldState, PlaceId } from "@/engine/world/types";
export default function L() {
  const [st, set] = useState<WorldState | null>(null); const [fx, setFx] = useState("full");
  useEffect(() => { const q = new URLSearchParams(location.search), p = placeOf(q.get("p") ?? "camp"); setFx(q.get("fx") ?? "full"); set({ place: p.id as PlaceId, hour: 21, season: "summer", weather: "clear", windowOpen: false, fire: true, lamps: 0.8, people: 0.6, cam: +(q.get("cam") ?? 0), ...p.defaults, ...(q.get("h") ? { hour: +q.get("h")! } : {}), ...(q.get("w") ? { weather: q.get("w") as never } : {}) }); setTimeout(() => { (window as unknown as { ready: boolean }).ready = true; }, 9000); }, []);
  return <div style={{ position: "fixed", inset: 0 }}>{st && <World state={st} effects={fx as never} me={{ spec: DEFAULT_CHARACTER, pose: st.place === "camp" ? "warm" : "write", expression: "happy" }} mates={[{ spec: npc(3), pose: "listen", expression: "laugh" }]} />}</div>;
}
