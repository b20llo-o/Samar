import clsx from "clsx";
/** لوحات المملكة مرسومة سلفًا بمحرك الموقع نفسه، فتظهر مع الصفحة فورًا بلا أي رسم ثلاثي الأبعاد. */
export const ART = ["all", "camp", "cabin", "tokyo", "damascus", "coast", "train", "library", "space", "fire"] as const;
export type ArtId = (typeof ART)[number];
export const art = (id: string, kind: "wide" | "tall" | "thumb" = "wide") => `/art/v1/${id}-${kind}.webp`;
/** لكل قسم موضعه من المملكة. */
const SECTION: Record<string, ArtId> = { desk: "cabin", ai: "space", sound: "coast", library: "library", academy: "library", together: "damascus", progress: "all", creator: "tokyo", vision: "all", plans: "train", settings: "train" };
export const artFor = (seg: string): ArtId => SECTION[seg] ?? "all";
/** band: شريط علوي يذوب في لون الصفحة، فتبقى الأدوات تحته على أرضية هادئة. */
export function Art({ id, band, className }: { id: string; band?: boolean; className?: string }) {
  if (band) return <div aria-hidden className={clsx("pointer-events-none absolute inset-x-0 top-0 -z-10 h-[340px] overflow-hidden sm:h-[420px]", className)}><img src={art(id)} alt="" fetchPriority="high" className="size-full object-cover object-[50%_42%]" /><div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(18_15_42/0.3),rgb(18_15_42/0.6)_50%,var(--color-dusk))]" /></div>;
  return <img aria-hidden src={art(id)} alt="" fetchPriority="high" className={clsx("pointer-events-none absolute inset-0 size-full object-cover", className)} />;
}
