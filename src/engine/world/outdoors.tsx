"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { dot, seeded, tex, useEnv, type V3 } from "./kit";

export function Sky() {
  const { sky } = useEnv();
  const m = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, s: { value: new THREE.Color() }, d: { value: new THREE.Vector3() }, k: { value: 1 } }, vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 v;uniform vec3 a,b,c,s,d;uniform float k;void main(){float y=max(v.y,0.);vec3 q=mix(c,b,smoothstep(0.,.24,y));q=mix(q,a,smoothstep(.2,.75,y));float g=max(dot(normalize(v),d),0.);q+=s*(pow(g,9.)*.2+pow(g,60.)*.3)*k;gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}" }), []);
  m.uniforms.a.value = sky.top; m.uniforms.b.value = sky.mid; m.uniforms.c.value = sky.low; m.uniforms.s.value = sky.sun; m.uniforms.d.value = sky.sunDir; m.uniforms.k.value = Math.min(1, sky.sunI / 2);
  const stars = useMemo(() => { const g = new THREE.BufferGeometry(), r = seeded(42), a: number[] = [], c: number[] = []; for (let i = 0; i < 1600; i++) { const t = r() * 6.283, y = r() * 0.95 + 0.03, q = Math.sqrt(1 - y * y), b = 0.4 + r() * 0.6; a.push(Math.cos(t) * q * 84, y * 84, Math.sin(t) * q * 84); c.push(b, b, Math.min(1, b * 1.15)); } g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; }, []);
  const st = useRef<THREE.PointsMaterial>(null); useFrame(({ clock }) => { if (st.current) st.current.opacity = sky.night * (0.85 + Math.sin(clock.elapsedTime * 1.3) * 0.1); });
  const p = sky.sunDir.clone().multiplyScalar(78);
  return <group><mesh material={m} renderOrder={-10}><sphereGeometry args={[90, 32, 20]} /></mesh>
    <points geometry={stars}><pointsMaterial ref={st} vertexColors size={1.15} map={dot()} transparent depthWrite={false} fog={false} /></points>
    <sprite position={p} scale={sky.moon ? 5 : 7}><spriteMaterial map={sky.moon ? moon() : dot()} color={sky.moon ? "#fff" : sky.sun} transparent depthWrite={false} fog={false} opacity={Math.min(1, sky.sunI)} /></sprite>
    <sprite position={p} scale={sky.moon ? 19 : 32}><spriteMaterial map={dot()} color={sky.sun} transparent depthWrite={false} fog={false} opacity={0.3 * Math.min(1, sky.sunI)} blending={THREE.AdditiveBlending} /></sprite>
    <Clouds /></group>;
}
const moon = () => tex("moon", 128, 128, (g) => { g.fillStyle = "#fdf6de"; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.fillStyle = "rgba(190,185,205,.4)"; for (const [x, y, r] of [[45, 50, 13], [80, 42, 8], [74, 82, 15], [40, 86, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
const cloudTex = (i: number) => tex(`cloud${i}`, 256, 128, (g, r) => { for (let k = 0; k < i * 9; k++) r(); for (let k = 0; k < 16; k++) { const x = 40 + r() * 176, y = 84 - Math.sin(((x - 40) / 176) * 3.14) * 42 * r(), q = 16 + r() * 24, s = g.createRadialGradient(x, y - 6, q * 0.3, x, y, q); s.addColorStop(0, "rgba(255,255,255,.95)"); s.addColorStop(0.75, "rgba(245,246,255,.6)"); s.addColorStop(1, "rgba(235,238,255,0)"); g.fillStyle = s; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } });
function Clouds() {
  const { sky, weather } = useEnv(), g = useRef<THREE.Group>(null), n = weather === "clear" ? 9 : 18;
  const c = useMemo(() => sky.low.clone().lerp(new THREE.Color("#fff"), 0.45 * (1 - sky.night)), [sky]);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.003; });
  return <group ref={g}>{Array.from({ length: n }, (_, i) => { const a = i * 2.4, y = 13 + ((i * 7) % 5) * 5; return <sprite key={i} position={[Math.sin(a) * 68, y, Math.cos(a) * 68]} scale={[30 + (i % 4) * 8, 13 + (i % 3) * 4, 1]}><spriteMaterial map={cloudTex(i % 3)} color={c} transparent opacity={0.72 - sky.night * 0.42} depthWrite={false} fog={false} /></sprite>; })}</group>;
}
/** مطر وثلج وبتلات في الحيّز المكشوف؛ inside يحدد جدار النافذة فلا يهطل داخل الغرفة. */
export function Precipitation({ box = [[-12, 0, -14], [12, 9, 6]], speed = 0 }: { box?: [V3, V3]; speed?: number }) {
  const { weather, season, low } = useEnv(); const rain = weather === "rain" || weather === "storm", snow = weather === "snow", petals = !rain && !snow && (season === "spring" || season === "autumn");
  const n = Math.round((rain ? (weather === "storm" ? 1500 : 900) : snow ? 900 : petals ? 60 : 0) * (low ? 0.4 : 1)), [a, b] = box;
  const { geo, seeds } = useMemo(() => { const r = seeded(9), k = rain ? 2 : 1, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(Math.max(1, n) * 3 * k), 3)); return { geo: g, seeds: Array.from({ length: n }, () => [r(), r(), r(), 0.7 + r() * 0.6]) }; }, [n, rain]);
  useFrame(({ clock }) => { if (!n) return; const q = geo.attributes.position as THREE.BufferAttribute, t = clock.elapsedTime, H = b[1] - a[1], v = rain ? 13 : snow ? 0.9 : 0.55, storm = weather === "storm" ? 3 : 0.4;
    seeds.forEach(([x, y, z, s], i) => { const yy = b[1] - ((y * H + t * v * s) % H), dr = rain ? (b[1] - yy) * 0.05 * storm : Math.sin(t * 0.7 + i) * 0.45; let xx = a[0] + (((x * (b[0] - a[0]) + dr + t * speed) % (b[0] - a[0])) + (b[0] - a[0])) % (b[0] - a[0]); const zz = a[2] + z * (b[2] - a[2]) + (rain ? 0 : Math.cos(t * 0.5 + i * 2) * 0.3); if (rain) { q.setXYZ(i * 2, xx, yy, zz); xx += 0.02 * storm + speed * 0.02; q.setXYZ(i * 2 + 1, xx - 0.03 * storm, yy + 0.42, zz); } else q.setXYZ(i, xx, yy, zz); }); q.needsUpdate = true; });
  if (!n) return null;
  return rain ? <lineSegments geometry={geo} frustumCulled={false}><lineBasicMaterial color="#c3d3f5" transparent opacity={0.42} depthWrite={false} /></lineSegments> : <points geometry={geo} frustumCulled={false}><pointsMaterial color={snow ? "#ffffff" : season === "spring" ? "#fbc6d8" : "#e79a4c"} size={snow ? 0.075 : 0.11} map={dot()} transparent opacity={0.95} depthWrite={false} /></points>;
}
export function Lightning() {
  const { weather } = useEnv(), l = useRef<THREE.DirectionalLight>(null), next = useRef(4);
  useFrame(({ clock }) => { if (!l.current) return; const t = clock.elapsedTime; if (t > next.current + 0.4) next.current = t + 7 + Math.random() * 14; const k = t - next.current; l.current.intensity = weather === "storm" && k > 0 && k < 0.35 ? (Math.sin(k * 60) > 0 ? 3 : 0.6) * (1 - k * 2.6) : 0; });
  return <directionalLight ref={l} position={[2, 8, -10]} color="#cfd8ff" intensity={0} />;
}
const ridge = (seed: number, col: string, snow: string | null, amp: number) => tex(`ridge${seed}${col}${snow}`, 1024, 256, (g, r) => { for (let i = 0; i < seed; i++) r(); const pts: [number, number][] = []; let y = 140; for (let x = 0; x <= 1024; x += 26) { y += (r() - 0.5) * amp; y = Math.max(28, Math.min(190, y)); pts.push([x, y]); } const q = g.createLinearGradient(0, 60, 0, 256); q.addColorStop(0, col); q.addColorStop(1, "#eef2ff"); g.fillStyle = q; g.beginPath(); g.moveTo(0, 256); pts.forEach((p) => g.lineTo(...p)); g.lineTo(1024, 256); g.fill(); if (snow) { g.fillStyle = snow; pts.forEach(([x, q], i) => { if (i && i < pts.length - 1 && q <= pts[i - 1][1] && q <= pts[i + 1][1]) { g.beginPath(); g.moveTo(x, q); g.lineTo(x + 24, q + 34); g.lineTo(x + 9, q + 25); g.lineTo(x, q + 42); g.lineTo(x - 10, q + 27); g.lineTo(x - 24, q + 32); g.fill(); } }); } });
/** سلاسل جبال تتلون بلون الأفق فتبدو بعيدة. */
export function Mountains({ y = 0, z = -46, w = 150, snow = false }: { y?: number; z?: number; w?: number; snow?: boolean }) {
  const { sky } = useEnv(); const c = (k: number) => new THREE.Color("#ffffff").lerp(sky.mid, k + sky.night * 0.25).multiplyScalar(1 - sky.night * 0.62);
  return <group>{[[z, 26, 3, "#c3cfe8", 90, 0.6], [z + 11, 17, 9, "#a5b6d4", 70, 0.45], [z + 20, 9, 17, "#8fae9a", 46, 0.3]].map(([zz, h, s, col, amp, k], i) => <mesh key={i} position={[i * 9 - 8, y + (h as number) / 2 - 1.5, zz as number]} scale={[w, h as number, 1]}><planeGeometry /><meshBasicMaterial map={ridge(s as number, col as string, snow || i === 0 ? "#eef3fb" : null, amp as number)} color={c(k as number)} transparent alphaTest={0.4} fog={false} /></mesh>)}</group>;
}
export function Water({ p, s, c = "#3d6f9c", wave = 0.05 }: { p: V3; s: [number, number]; c?: string; wave?: number }) {
  const { sky, low } = useEnv();
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Color(c) }, k: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sx: { value: 0 }, w: { value: wave } }, vertexShader: "varying vec3 v;uniform float t,w;void main(){vec4 q=modelMatrix*vec4(position,1.);q.y+=(sin(q.x*.8+t)+sin(q.z*1.1+t*1.3))*w;v=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}", fragmentShader: "varying vec3 v;uniform float t,sx;uniform vec3 c,k,sun;void main(){float d=clamp((-v.z)/40.,0.,1.);float a=sin(v.x*1.7+t*.9+sin(v.z*1.3+t))*sin(v.z*3.1-t*1.1+v.x*.4);float g=smoothstep(.72,.95,a);vec3 q=mix(c*mix(vec3(1.),k,.6)*1.1,k,.25+d*.6);float path=exp(-pow((v.x-sx*(-v.z))/(1.+d*7.),2.));q+=sun*(g*.32+path*(.3+.6*step(.2,sin(v.z*5.-t*2.+sin(v.x*3.))*sin(v.x*2.1+t))))*.75;gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}" }), [c, wave]);
  m.uniforms.k.value = sky.low; m.uniforms.sun.value = sky.sun.clone().multiplyScalar(Math.min(1, sky.sunI / 1.6)); m.uniforms.sx.value = sky.sunDir.x / Math.abs(sky.sunDir.z);
  useFrame(({ clock }) => { m.uniforms.t.value = clock.elapsedTime; });
  return <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} material={m}><planeGeometry args={[s[0], s[1], low ? 20 : 70, low ? 20 : 70]} /></mesh>;
}
