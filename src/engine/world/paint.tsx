"use client";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { life } from "../pixel/life";
import type { SkyColors } from "./sky";

/** خلفيات بأسلوب لوحات الأنمي: أشجار وعشب وجبال مرسومة بضربات فرشاة، تتلون بضوء السماء والنار. */
type V3 = [number, number, number];
type Draw = (g: CanvasRenderingContext2D, r: () => number) => void;
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const maps = new Map<string, THREE.CanvasTexture>();
function paint(k: string, w: number, h: number, seed: number, draw: Draw) {
  let t = maps.get(k); if (!t) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, rnd(seed * 7919 + 17)); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; maps.set(k, t); } return t;
}
const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
/** لون الضوء العام: يغمر الرسم فينسجم مع الساعة والطقس. */
const tint = (s: SkyColors, out: THREE.Color) => { const k = 1 - s.night; out.copy(s.amb).multiplyScalar(0.62 * s.ambI * (0.42 + k * 0.5)); out.add(new THREE.Color().copy(s.sun).multiplyScalar(s.sunI * (0.05 + 0.15 * k))); return out; };
/** ضوء النار على ما حولها من عشب وأوراق. */
const shared = { t: { value: 0 }, warm: { value: 0 }, at: { value: new THREE.Vector3() } };
export function Hearth({ p, on }: { p: V3; on: boolean }) { useFrame(({ clock }, dt) => { const t = clock.elapsedTime, w = on ? 0.35 + life.heat * 0.75 + life.spark * 0.3 + Math.sin(t * 9) * 0.07 + Math.sin(t * 23) * 0.05 : 0; shared.warm.value += (w - shared.warm.value) * Math.min(1, dt * 6); shared.at.value.set(...p); }); useLayoutEffect(() => () => { shared.warm.value = 0; }, []); return null; }
const sheets = new Map<string, THREE.MeshBasicMaterial>();
function sheet(key: string, map: THREE.Texture, sway: number, blades = false) {
  let m = sheets.get(key); if (m) return m; m = new THREE.MeshBasicMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide }); sheets.set(key, m); m.customProgramCacheKey = () => `sheet${blades}`;
  const s = { value: sway };
  m.onBeforeCompile = (q) => {
    q.uniforms.uT = shared.t; q.uniforms.uW = shared.warm; q.uniforms.uA = shared.at; q.uniforms.uS = s;
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT,uS;varying vec3 vP;").replace("#include <project_vertex>", `mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=modelMatrix*instanceMatrix;
#endif
vec3 o=(M*vec4(0.,0.,0.,1.)).xyz;float sx=length(M[0].xyz),sy=length(M[1].xyz);vec3 c=vec3(cameraPosition.x-o.x,0.,cameraPosition.z-o.z);vec3 rt=normalize(vec3(c.z,0.,-c.x));
vec3 w=o+rt*transformed.x*sx+vec3(0.,transformed.y*sy,0.);float bend=uS*pow(max(transformed.y,0.),1.6)*sy;w+=rt*bend*(sin(uT*1.1+o.x*.7+o.z*.4)+.4*sin(uT*2.7+o.x*2.1));vP=w;
vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;`);
    q.fragmentShader = q.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uW;uniform vec3 uA;varying vec3 vP;").replace("#include <opaque_fragment>", "{vec3 b=diffuseColor.rgb/max(diffuse,vec3(.02));float e=distance(vP,uA);outgoingLight+=b*vec3(1.,.47,.16)*uW*1.5/(1.+e*e*.32);}\n#include <opaque_fragment>");
  };
  return m;
}
const CARD = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
export function Wind() { useFrame((_, dt) => { shared.t.value += Math.min(dt, 0.1) * (1 + life.wind * 1.2); }); return null; }

const pine = (v: number, snow: boolean) => paint(`pine${v}${snow}`, 384, 640, v + 1, (g, r) => {
  g.lineCap = "round"; g.fillStyle = "#3d2b26"; g.fillRect(184, 520, 16, 120); const rows = 30;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), y = 26 + t * 540, half = (8 + 168 * Math.pow(t, 0.86)) * (0.8 + r() * 0.3), n = 10 + Math.floor(t * 34);
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < n; k++) {
      const u = (r() * 2 - 1) * (pass ? 0.94 : 1), x = 192 + u * half, dy = Math.abs(u) * half * 0.34, len = 12 + r() * 20 * (0.5 + t), lit = u < 0.1 ? 0.55 - u * 0.4 : 0.18 - u * 0.1, c = pass === 0 ? "#14302f" : pass === 1 ? mix("#1f463f", "#3b6f57", r() * 0.8) : snow ? mix("#a9c2dc", "#f4f9ff", lit + r() * 0.4) : mix("#3f7a5c", "#86b57a", Math.min(1, lit * 1.2 + r() * 0.25));
      if (pass === 2 && r() > (snow ? 0.72 : 0.42)) continue; g.strokeStyle = c; g.lineWidth = pass === 2 ? 2.6 : 5; g.beginPath(); const yy = y + dy + (pass === 2 ? -7 : r() * 8); g.moveTo(x, yy); g.quadraticCurveTo(x + u * len * 0.5, yy + 3, x + u * len + (r() - 0.5) * 8, yy + len * 0.55); g.stroke();
    }
  }
});
const LEAF: Record<string, [string, string, string, string]> = { spring: ["#8a5674", "#d78fb0", "#f6bfd2", "#fff0f4"], summer: ["#1f4a3c", "#3b7a4c", "#74ac59", "#cfe58c"], autumn: ["#6e3428", "#bb5a34", "#e59645", "#ffd98a"], winter: ["#7385a6", "#aebfd8", "#dde8f5", "#ffffff"] };
const broad = (v: number, season: string) => paint(`broad${v}${season}`, 512, 576, v + 5, (g, r) => {
  const c = LEAF[season] ?? LEAF.summer; g.lineCap = "round"; g.strokeStyle = "#46322c"; const limb = (x: number, y: number, a: number, l: number, w: number) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 14, y + Math.sin(a) * l * 0.5, X, Y); g.stroke(); if (w > 5) for (const d of [-0.5, 0.45]) limb(X, Y, a + d + (r() - 0.5) * 0.3, l * 0.72, w * 0.62); }; limb(256, 576, -Math.PI / 2, 190, 26);
  const puffs = Array.from({ length: 17 }, () => { const a = r() * 6.28, q = Math.sqrt(r()); return { x: 256 + Math.cos(a) * q * 165, y: 205 + Math.sin(a) * q * 118, s: 44 + r() * 38 }; }).sort((a, b) => a.y - b.y);
  for (let pass = 0; pass < 4; pass++) for (const p of puffs) for (let k = 0; k < [120, 90, 64, 26][pass]; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * p.s * [1.18, 1, 0.8, 0.55][pass], off = [6, 0, -10, -17][pass], x = p.x + Math.cos(a) * q + off * 0.6, y = p.y + Math.sin(a) * q * 0.86 + off; g.fillStyle = mix(c[pass], c[Math.min(3, pass + 1)], r() * 0.45); g.beginPath(); g.ellipse(x, y, 5 + r() * 5, 2.6 + r() * 2.4, r() * 3.14, 0, 7); g.fill(); }
});
type T = { p: V3; s?: number; sky: SkyColors };
function Card({ m, p, w, h, sky }: { m: THREE.MeshBasicMaterial; p: V3; w: number; h: number; sky: SkyColors }) { useLayoutEffect(() => { tint(sky, m.color); }, [sky, m]); return <mesh geometry={CARD} material={m} position={p} scale={[w, h, 1]} frustumCulled={false} />; }
const pick = (p: V3, n: number) => Math.abs(Math.floor(p[0] * 13.7 + p[2] * 7.3)) % n;
export const PinePaint = ({ p, s = 1, snow = false, sky }: T & { snow?: boolean }) => { const v = pick(p, 4); return <Card m={sheet(`pine${v}${snow}`, pine(v, snow), 0.012)} p={p} w={1.75 * s} h={2.95 * s} sky={sky} />; };
export const TreePaint = ({ p, s = 1, season, sky }: T & { season: string }) => { const v = pick(p, 3); return <Card m={sheet(`broad${v}${season}`, broad(v, season), 0.018)} p={p} w={2.35 * s} h={2.65 * s} sky={sky} />; };

const tuft = (v: number, season: string) => paint(`tuft${v}${season}`, 128, 128, v + 31, (g, r) => { const c = { spring: ["#3b7350", "#9fd17e"], summer: ["#285f47", "#86bd6a"], autumn: ["#6b5a2f", "#d9b866"], winter: ["#9db0cc", "#f3f8ff"] }[season] ?? ["#285f47", "#86bd6a"]; g.lineCap = "round"; for (let i = 0; i < 24; i++) { const x = 26 + r() * 76, h = 50 + r() * 66, d = (r() - 0.5) * 54, q = g.createLinearGradient(0, 128, 0, 128 - h); q.addColorStop(0, c[0]); q.addColorStop(1, mix(c[0], c[1], 0.45 + r() * 0.55)); g.fillStyle = q; g.beginPath(); g.moveTo(x - 3.4, 128); g.quadraticCurveTo(x + d * 0.3, 128 - h * 0.6, x + d, 128 - h); g.quadraticCurveTo(x + d * 0.3 + 4, 128 - h * 0.5, x + 3.4, 128); g.fill(); } if (v === 2 && season !== "winter") for (let i = 0; i < 4; i++) { const x = 34 + r() * 60, y = 22 + r() * 40; g.fillStyle = season === "autumn" ? "#e8804a" : i % 2 ? "#fff6dd" : "#c9b4ff"; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 4, 0, 7); g.fill(); } g.fillStyle = "#ffcf5a"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
/** حقل عشب يتمايل. hole: دائرة فارغة في الوسط، وskip يستثني مواضع أخرى. */
export function Meadow({ n = 1400, r0 = 1.1, r1 = 11, y = -0.12, season, sky, low, skip }: { n?: number; r0?: number; r1?: number; y?: number; season: string; sky: SkyColors; low?: boolean; skip?: (x: number, z: number) => boolean }) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]), N = Math.round((low ? 0.35 : 1) * n), ms = [0, 1, 2].map((v) => sheet(`tuft${v}${season}`, tuft(v, season), 0.16, true));
  useLayoutEffect(() => { ms.forEach((m) => tint(sky, m.color)); }); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { const r = rnd(97), o = new THREE.Object3D(); refs.current.forEach((m, v) => { if (!m) return; let k = 0; for (let i = 0; i < m.count; i++) { const a = r() * 6.283, d = r0 + (r1 - r0) * Math.pow(r(), 0.75), x = Math.cos(a) * d, z = Math.sin(a) * d, s = (0.16 + r() * 0.2) * (v === 2 ? 0.9 : 1); if (skip?.(x, z)) continue; o.position.set(x, y, z); o.scale.set(s * 1.25, s, 1); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); } for (o.scale.setScalar(0), o.updateMatrix(); k < m.count; k++) m.setMatrixAt(k, o.matrix); m.instanceMatrix.needsUpdate = true; }); }, [N, r0, r1, y]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{ms.map((m, v) => <instancedMesh key={v + season + N} ref={(e) => { refs.current[v] = e; }} args={[CARD, m, Math.round(N * [0.5, 0.38, 0.12][v])]} frustumCulled={false} />)}</>;
}
/** أرض مرسومة: بقع لون وضربات قصيرة، وتستقبل الظلال والضوء. */
const soils = new Map<string, THREE.MeshLambertMaterial>();
export function soil(c: string, rep = 14) {
  const k = c + rep; let m = soils.get(k); if (!m) { const t = paint(`soil${c}${rep}`, 512, 512, 3, (g, r) => { g.fillStyle = c; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, q = 30 + r() * 70; for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { const s = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q), z = i % 2; s.addColorStop(0, z ? "rgba(255,255,220,.10)" : "rgba(10,20,50,.13)"); s.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = s; g.fillRect(0, 0, 512, 512); } } g.lineCap = "round"; for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512; g.globalAlpha = 0.1 + r() * 0.2; g.strokeStyle = mix(c, r() > 0.5 ? "#fdf6c9" : "#0c1c2c", 0.4); g.lineWidth = 1 + r() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 4 - r() * 9); g.stroke(); } g.globalAlpha = 1; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); m = new THREE.MeshLambertMaterial({ map: t }); soils.set(k, m); }
  return m;
}
const NOISE = "float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}";
/** سلسلة جبلية واحدة: حواف مضاءة من جهة الشمس، وضباب يبتلع سفوحها. */
export function Ridge({ p, s, seed, sky, depth, snow, teeth = 0 }: { p: V3; s: [number, number]; seed: number; sky: SkyColors; depth: number; snow: boolean; teeth?: number }) {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, l: { value: new THREE.Color() }, sd: { value: seed }, sn: { value: 0 }, sx: { value: 0 }, tt: { value: teeth } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 u;uniform vec3 a,b,l;uniform float sd,sn,sx,tt;${NOISE}
  float H(float x){float q=0.,w=.5,f=5.;for(int i=0;i<5;i++){float n=n1(x*f+sd*13.7*float(i+1));q+=w*(1.-abs(2.*n-1.));w*=.47;f*=2.13;}q=.18+q*.78;if(tt>0.){float c=x*tt;q=q*.62+.05+(.5-abs(fract(c)-.5))*.16*(.5+h1(floor(c)))+(.5-abs(fract(c*1.7+.3)-.5))*.1;}return q;}
  void main(){float h=H(u.x),d=h-u.y,al=smoothstep(0.,.006,d);if(al<.01)discard;float e=.004,sl=(H(u.x+e+d*.05*(n1(u.y*30.)-.5))-H(u.x-e))/(2.*e);float f=n2(vec2(u.x*70.+u.y*14.,u.y*9.));float li=smoothstep(-.6,.6,sl*sx*.28+(f-.5)*1.5);vec3 c=mix(a,a+l,li*(tt>0.?.12:.55)*smoothstep(0.,.7,u.y/h));if(sn>0.&&tt<1.){float k=smoothstep(.34,.2,d+(f-.5)*.22)*smoothstep(.22,.42,h);c=mix(c,mix(b*1.05+a*.25,vec3(1.)*(b+l+.12),li),k*.88);}float z=smoothstep(h*.95,0.,u.y);c=mix(c,b,z*z*(tt>0.?.35:.92));gl_FragColor=vec4(c,al);
#include <colorspace_fragment>
}` }), [seed, teeth]);
  const g = m.uniforms, k = 1 - sky.night; g.a.value.copy(sky.mid).lerp(sky.top, 0.35).lerp(sky.low, depth).multiplyScalar(teeth ? 0.42 : 0.62 + depth * 0.3); g.b.value.copy(sky.low).lerp(sky.mid, 0.3).multiplyScalar(0.95); g.l.value.copy(sky.sun).multiplyScalar(0.12 + 0.34 * k * Math.min(1, sky.sunI / 2)); g.sn.value = snow ? 1 : 0; g.sx.value = sky.sunDir.x > 0 ? -1 : 1;
  return <mesh position={p} scale={[s[0], s[1], 1]} material={m} renderOrder={-5 + p[2] / 100}><planeGeometry /></mesh>;
}
/** قبة السماء: تدرّج، وسحب ركامية مرسومة بحواف مضاءة، ودرب التبانة، وشهب. */
export function Dome({ sky, weather, low }: { sky: SkyColors; weather: string; low: boolean }) {
  const m = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, defines: { OCT: low ? 3 : 5 }, uniforms: { t: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, s: { value: new THREE.Color() }, d: { value: new THREE.Vector3() }, k: { value: 1 }, n: { value: 0 }, cv: { value: 0.4 } }, vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 v;uniform vec3 a,b,c,s,d;uniform float t,k,n,cv;${NOISE}
  float F(vec2 p){float q=0.,w=.5;for(int i=0;i<OCT;i++){q+=w*n2(p);p=p*2.07+vec2(3.1,1.7);w*=.5;}return q;}
  float B(vec2 p){float q=0.,w=.55;for(int i=0;i<OCT;i++){q+=w*(1.-abs(2.*n2(p)-1.));p=p*2.03+vec2(1.3,4.1);w*=.48;}return q;}
  void main(){vec3 V=normalize(v);float y=max(V.y,0.);vec3 q=mix(c,b,smoothstep(0.,.26,y));q=mix(q,a,smoothstep(.18,.78,y));float g=max(dot(V,d),0.);q+=s*(pow(g,7.)*.22+pow(g,48.)*.3)*k;
  if(n>.01){vec3 ax=normalize(vec3(.62,.5,.6));float m=dot(V,ax),bd=exp(-m*m*16.);vec2 p=V.xy*4.+V.zz*2.3;float f=F(p*1.6),dk=smoothstep(.42,.7,F(p*3.1+7.));q+=n*(1.-cv)*bd*(vec3(.17,.16,.36)*f*1.5+vec3(.42,.26,.36)*pow(f,3.)*1.6)*(1.-dk*.75);
   float T=floor(t/9.),z=fract(t/9.)*9.;vec3 A=normalize(vec3(h1(T)*1.6-.8,.42+.3*h1(T+4.),-1.)),D=normalize(vec3(.8*sign(h1(T+9.)-.5),-.35,0.));if(z<.9){vec3 P=V-(A+D*z*.75);float al=dot(P,D),pr=length(P-D*al);q+=n*(1.-cv)*vec3(.9,.95,1.)*smoothstep(.0026,0.,pr)*smoothstep(-.2,0.,al)*step(al,0.)*sin(z*3.49)*1.4;}}
  if(V.y>-.02){float hy=y+.13;vec2 u=V.xz/hy*.62+vec2(t*.0035,0.);
   float ci=smoothstep(.52,.95,F(u*vec2(.55,2.1)+3.))*smoothstep(.12,.5,y);q=mix(q,mix(q,c+s*.35,.55),ci*(.55-n*.3));
   vec2 w=vec2(atan(V.x,-V.z)*3.1+t*.0045,y*7.4);float top=.55+cv*1.6+1.7*pow(n1(w.x*.62+2.),2.)+.5*n1(w.x*1.9);float D=B(w*vec2(.95,1.15)+vec2(0.,t*.002))+.32*F(w*4.)-(.98-cv*.35);D+=(top-w.y)*.36*smoothstep(3.6,0.,w.y)-.12;D*=smoothstep(-.02,.05,V.y);
   float C=smoothstep(.0,.12,D);if(C>.01){vec2 L=normalize(vec2(d.x*sign(-V.z+.001)+.001,d.y+.35))*.16;float D2=B((w+L)*vec2(.95,1.15)+vec2(0.,t*.002))+.32*F((w+L)*4.)-(.98-cv*.35)+(top-w.y-L.y)*.36-.12;float li=smoothstep(.34,-.16,D2-D*.35);vec3 sh=mix(b,c,.55)*mix(.86,.62,n),hi=mix(c+s*.42*k,s,.35)*mix(1.12,.62,n);vec3 cc=mix(sh,hi,li);cc=mix(cc,c,smoothstep(.2,0.,y)*.42);cc+=s*pow(g,14.)*smoothstep(.4,.05,D)*.6*k;q=mix(q,cc,C*mix(.97,.72,n));}}
  gl_FragColor=vec4(q,1.);
#include <colorspace_fragment>
}` }), [low]);
  const u = m.uniforms; u.a.value = sky.top; u.b.value = sky.mid; u.c.value = sky.low; u.s.value = sky.sun; u.d.value = sky.sunDir; u.k.value = Math.min(1, sky.sunI / 2); u.n.value = sky.night; u.cv.value = { clear: 0.12, cloudy: 0.75, rain: 0.95, storm: 1, snow: 0.8, fog: 0.6 }[weather] ?? 0.2;
  useFrame(({ clock }) => { u.t.value = clock.elapsedTime; });
  return <mesh material={m} renderOrder={-10}><sphereGeometry args={[90, 48, 28]} /></mesh>;
}
