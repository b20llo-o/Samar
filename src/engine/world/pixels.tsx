"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { life, type Sky } from "../pixel/life";
import { DUSK, outlines, PixelPipe } from "../pixel/pipe";
/** يستبدل العرض العادي بخط البكسل. beat: رسم 12 مرة في الثانية كالأنمي المرسوم باليد، وهو أخف على البطارية أيضًا. */
export function Pixels({ size, beat = false, dark = 0.4, onSlow }: { size: number; beat?: boolean; dark?: number; onSlow?: () => void }) {
  const { gl, scene, invalidate } = useThree(), pipe = useMemo(() => { const p = new PixelPipe(DUSK); p.dither(0.013); return p; }, []), n = useRef(0);
  useEffect(() => { pipe.vignette(dark); return () => { pipe.dispose(); outlines(scene, true); }; }, [pipe, scene, dark]);
  useEffect(() => { if (!beat) return; const i = setInterval(() => invalidate(), 1000 / 12); return () => clearInterval(i); }, [beat, invalidate]);
  useEffect(() => { invalidate(); }, [size, invalidate]);
  // إن عجز الجهاز عن 7 لقطات في الثانية نخفف المشهد درجة بدل أن يتقطع
  const pace = useRef({ at: 0, n: 0, sum: 0 }); useFrame(() => { if (!beat || !onSlow) return; const p = pace.current, now = performance.now(), d = now - p.at; p.at = now; if (d > 1500 || document.hidden) return; p.n++; if (p.n < 6) return; p.sum += d; if (p.n === 26) { if (p.sum / 21 > 145) onSlow(); p.n = 0; p.sum = 0; } });
  useFrame(({ camera }) => { if (n.current++ % 20 === 0) outlines(scene, false); const c = gl.domElement; pipe.render(gl, scene, camera as THREE.PerspectiveCamera, c.width, c.height, { px: Math.max(1, Math.round(size * gl.getPixelRatio())) }); gl.setRenderTarget(null); }, 1);
  return null;
}
/** نبض الحياة: يمضي به وقت النار والمطر والهرة. */
export function Pulse({ sky }: { sky: Sky }) { useFrame(() => life.tick(sky), -1); return null; }
