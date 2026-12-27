"use client";
import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { useStore } from "@/lib/store";
export function Boot({ children }: { children: React.ReactNode }) {
  const effects = useStore((s) => s.settings.effects);
  useEffect(() => { void useStore.persist.rehydrate(); }, []);
  useEffect(() => { document.documentElement.dataset.effects = effects; }, [effects]);
  return <MotionConfig reducedMotion={effects === "simple" ? "always" : "user"}>{children}</MotionConfig>;
}
