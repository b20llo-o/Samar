"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { life, type Sky } from "../pixel/life";
import { outlines, PixelPipe, WORLD } from "../pixel/pipe";
/** يستبدل العرض العادي بخط البكسل. beat: رسم 12 مرة في الثانية كالأنمي المرسوم باليد، وهو أخف على البطارية أيضًا. */
export function Pixels({ size, beat = false, dark = 0.55 }: { size: number; beat?: boolean; dark?: number }) {
  const { gl, scene, invalidate } = useThree(), pipe = useMemo(() => new PixelPipe(WORLD), []), n = useRef(0);
  useEffect(() => { pipe.vignette(dark); return () => { pipe.dispose(); outlines(scene, true); }; }, [pipe, scene, dark]);
  useEffect(() => { if (!beat) return; const i = setInterval(() => invalidate(), 1000 / 12); return () => clearInterval(i); }, [beat, invalidate]);
  useEffect(() => { invalidate(); }, [size, invalidate]);
  useFrame(({ camera }) => { if (n.current++ % 20 === 0) outlines(scene, false); const c = gl.domElement; pipe.render(gl, scene, camera as THREE.PerspectiveCamera, c.width, c.height, { px: Math.max(1, Math.round(size * gl.getPixelRatio())) }); gl.setRenderTarget(null); }, 1);
  return null;
}
/** نبض الحياة: يمضي به وقت النار والمطر والهرة. */
export function Pulse({ sky }: { sky: Sky }) { useFrame(() => life.tick(sky), -1); return null; }
