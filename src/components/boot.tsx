"use client";
import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { startCloud } from "@/lib/cloud";
import { useStore } from "@/lib/store";
export function Boot({ children }: { children: React.ReactNode }) {
  const effects = useStore((s) => s.settings.effects);
  useEffect(() => { void Promise.resolve(useStore.persist.rehydrate()).then(startCloud); }, []);
  useEffect(() => { document.documentElement.dataset.effects = effects; }, [effects]);
  return <MotionConfig reducedMotion={effects === "simple" ? "always" : "user"}>{children}</MotionConfig>;
}
