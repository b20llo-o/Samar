"use client";
import clsx from "clsx";
import { useEffect, useState } from "react";
import type { CharacterSpec } from "@/engine/character/spec";
import type { Shot } from "@/engine/character/render";
export function Portrait({ spec, className, alt = "", ...o }: { spec: CharacterSpec; className?: string; alt?: string } & Shot) {
  const [u, set] = useState(""), k = JSON.stringify([spec, o]);
  useEffect(() => { let on = true; void import("@/engine/character/render").then((m) => m.portrait(spec, o)).then((x) => { if (on) set(x); }); return () => { on = false; }; /* المفتاح يجمعهما */ // eslint-disable-next-line
  }, [k]);
  // eslint-disable-next-line @next/next/no-img-element
  return u ? <img src={u} alt={alt} className={clsx("object-cover [image-rendering:pixelated]", className)} /> : <span className={clsx("animate-pulse bg-white/6", className)} />;
}
