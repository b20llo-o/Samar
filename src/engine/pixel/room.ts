import * as THREE from "three";
import { buildCat } from "./cat";
import { flameMaterial, glowOf, NOISE } from "./flame";
import type { Act, Life } from "./life";
import { Bag, bookcase, bookPile, bookRow, openBook, paintOf, potted, seeded, shrub, wingchair } from "./things";
/** غرفة ليلية صغيرة: مكتب ومصباح، ومدفأة على الجدار الأيسر، ونافذة ماطرة في الخلف. الوحدة متر. */
export const FX = 1; // طبقة المؤثرات الشفافة: لا تدخل في حساب الحدود
type V3 = [number, number, number];
type Draw = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number) => void;
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const VERT = "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";

export function buildRoom(life: Life) {
  const root = new THREE.Group(), trash: { dispose(): void }[] = [], time = { value: 0 }, lams = new Map<string, THREE.Material>();
  const keep = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  const lam = (c: string, glow = 0) => { const k = c + glow; if (!lams.has(k)) lams.set(k, keep(new THREE.MeshLambertMaterial({ color: c, emissive: glow ? c : "#000", emissiveIntensity: glow }))); return lams.get(k)!; };
  const paint = (w: number, h: number, seed: number, draw: Draw, rep?: [number, number]) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, rnd(seed * 911 + 7), w, h); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return keep(new THREE.MeshLambertMaterial({ map: t })); };
  const own = keep(paintOf()), put = (g: THREE.BufferGeometry, p: V3, r = 0, k = 1) => add(keep(g), own, p, [k, k, k], [0, r, 0]);
  const cube = keep(new THREE.BoxGeometry(1, 1, 1)), ballG = keep(new THREE.SphereGeometry(1, 16, 12));
  const add = (g: THREE.BufferGeometry, m: THREE.Material, p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0], to: THREE.Object3D = root) => { const x = new THREE.Mesh(g, m); x.position.set(...p); x.scale.set(...s); x.rotation.set(...r); x.castShadow = x.receiveShadow = true; to.add(x); return x; };
  const M = (m: THREE.Material | string) => (typeof m === "string" ? lam(m) : m);
  const box = (p: V3, s: V3, m: THREE.Material | string, r?: V3, to?: THREE.Object3D) => add(cube, M(m), p, s, r, to);
  const cyl = (p: V3, a: number, b: number, h: number, m: THREE.Material | string, r?: V3, to?: THREE.Object3D) => add(keep(new THREE.CylinderGeometry(a, b, h, 16)), M(m), p, [1, 1, 1], r, to);
  const ball = (p: V3, s: V3, m: THREE.Material | string, r?: V3, to?: THREE.Object3D) => add(ballG, M(m), p, s, r, to);
  const fx = (g: THREE.BufferGeometry, m: THREE.Material, p: V3, r: V3 = [0, 0, 0]) => { const x = new THREE.Mesh(keep(g), keep(m)); x.position.set(...p); x.rotation.set(...r); x.layers.set(FX); x.renderOrder = 5; root.add(x); return x; };

  const planks = paint(512, 512, 1, (g, r) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#8a5638", "#7b4a32", "#94603f", "#70422e"][Math.floor(r() * 4)]; g.fillRect(i * 64, 0, 64, 512); g.globalAlpha = 0.35; for (let k = 0; k < 9; k++) { const x = i * 64 + 5 + r() * 54; g.strokeStyle = r() > 0.4 ? "#4f2d24" : "#b57c52"; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 7, 170, x - 7, 340, x, 512); g.stroke(); } g.globalAlpha = 1; g.fillStyle = "#3a2020"; g.fillRect(i * 64, 0, 4, 512); g.fillRect(i * 64, Math.floor(r() * 500), 64, 5); } }, [1.5, 1.5]);
  const paper = paint(256, 256, 2, (g) => { g.fillStyle = "#6d3f44"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + (y % 2) * 32 + 16, Y = y * 64 + 32; g.fillStyle = "#86504c"; g.beginPath(); g.moveTo(X, Y - 17); g.quadraticCurveTo(X + 13, Y, X, Y + 17); g.quadraticCurveTo(X - 13, Y, X, Y - 17); g.fill(); g.fillStyle = "#b07a5a"; g.beginPath(); g.arc(X, Y, 3.5, 0, 7); g.fill(); } }, [1, 1]);
  const oak = paint(256, 256, 3, (g, r) => { g.fillStyle = "#7a4a30"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 34; i++) { const y = r() * 256; g.globalAlpha = 0.4; g.strokeStyle = r() > 0.5 ? "#573022" : "#9c6642"; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 6, 170, y - 6, 256, y); g.stroke(); } g.globalAlpha = 1; });
  const brick = paint(256, 256, 4, (g, r) => { g.fillStyle = "#3a2628"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = ["#8e4f3c", "#7c4236", "#a05c42", "#6d3a34"][Math.floor(r() * 4)]; g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26); } });
  const rug = paint(384, 256, 5, (g, r, w, h) => { const c = ["#7a2a2e", "#e0b070", "#8f3a34", "#d39a58", "#232c4e", "#1d2543"]; c.forEach((x, i) => { g.fillStyle = x; g.fillRect(i * 13, i * 13, w - i * 26, h - i * 26); }); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { const X = 96 + x * 48, Y = 82 + y * 46; g.fillStyle = "#33406a"; g.beginPath(); g.moveTo(X, Y - 11); g.lineTo(X + 11, Y); g.lineTo(X, Y + 11); g.lineTo(X - 11, Y); g.fill(); } });

  // الهيكل: جداران وأرضية، والواجهة مفتوحة للكاميرا
  const W = 2.5, D = 2.1, H = 2.75, win = { x: 0.15, w: 1.8, y: 0.98, h: 1.34 }, dark = "#3b2226";
  box([0, -0.08, 0], [W * 2 + 0.2, 0.16, D * 2 + 0.2], "#2e1b20"); add(keep(new THREE.PlaneGeometry(W * 2, D * 2)), planks, [0, 0.002, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  const wall = (x0: number, x1: number, y0: number, y1: number) => { const g = keep(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.12)), a = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXY(i, (q.getX(i) + (x0 + x1) / 2) * 1.1, (q.getY(i) + (y0 + y1) / 2) * 1.1); add(g, paper, [(x0 + x1) / 2, (y0 + y1) / 2, -D - 0.06]); };
  const L = win.x - win.w / 2, R = win.x + win.w / 2, T = win.y + win.h; wall(-W, L, 0, H); wall(R, W, 0, H); wall(L, R, 0, win.y); wall(L, R, T, H);
  { const g = keep(new THREE.BoxGeometry(0.12, H, D * 2)), a = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXY(i, q.getZ(i) * 1.1, q.getY(i) * 1.1); add(g, paper, [-W - 0.06, H / 2, 0]); }
  for (const [y, h, d] of [[0.42, 0.84, 0.03], [0.87, 0.06, 0.07], [0.07, 0.14, 0.06]] as V3[]) { box([0, y, -D + d / 2], [W * 2, h, d], h > 0.5 ? "#5a3530" : dark); box([-W + d / 2, y, 0], [d, h, D * 2], h > 0.5 ? "#5a3530" : dark); }
  for (let x = -W + 0.3; x < W; x += 0.42) box([x, 0.46, -D + 0.035], [0.035, 0.7, 0.03], "#6d423a"); for (let z = -D + 0.25; z < D; z += 0.42) box([-W + 0.035, 0.46, z], [0.03, 0.7, 0.035], "#6d423a");
  box([0, H + 0.04, -D - 0.03], [W * 2 + 0.24, 0.1, 0.22], dark); box([-W - 0.03, H + 0.04, 0], [0.22, 0.1, D * 2 + 0.24], dark);

  // النافذة: ليل وتلال ومصابيح بعيدة، والمطر يسقط خلف الزجاج وقطراته تنزلق عليه
  const rain = keep(new THREE.ShaderMaterial({ uniforms: { t: time, lv: { value: 0.5 }, wd: { value: 0 }, fl: { value: 0 }, dw: { value: 0 }, run: { value: 0 } }, vertexShader: VERT, fragmentShader: `varying vec2 u;uniform float t,lv,wd,fl,dw,run;${NOISE}
  void main(){vec2 p=u*vec2(1.8,1.34);float wet=smoothstep(.02,.35,lv);vec2 gl=floor(p*vec2(13.,8.));vec2 c=fract(p*vec2(13.,8.))-.5;float s=h2(gl);float dr=0.;if(s>mix(1.01,.52,wet*.55+lv*.45)){c+=vec2(h2(gl+3.)-.5,h2(gl+7.)-.5)*.6;dr=smoothstep(.2,.1,length(c*vec2(.62,1.)));}
   float cx=floor(p.x*17.),v=.1+.22*h2(vec2(cx,2.)),yy=p.y+run*v+h2(vec2(cx,5.))*3.,k=fract(yy*.55);float slide=step(1.-.55*lv,h2(vec2(cx,floor(yy*.55))))*smoothstep(.17,.08,abs(fract(p.x*17.)-.5))*(smoothstep(.0,.02,k)*smoothstep(.34,.02,k));
   vec2 q=p+(dr*c*.35);float y=q.y/1.34;vec3 lo=mix(vec3(.16,.2,.4),vec3(.95,.44,.24),dw),hi=mix(vec3(.035,.05,.15),vec3(.20,.24,.50),dw);vec3 col=mix(lo,hi,smoothstep(.1,1.,y));float cl=n2(q*vec2(2.2,4.)+vec2(t*(.04+wd*.12),0.));col+=vec3(.05,.06,.1)*cl*(.4+lv);
   float open=(1.-smoothstep(.1,.45,lv))*(1.-dw);vec2 sg=floor(q*22.),sf=fract(q*22.)-.5;float sr=h2(sg+31.);if(sr>.93)col+=vec3(.8,.85,1.)*open*smoothstep(.2,.05,length(sf))*(.55+.45*sin(t*1.7+sr*90.));float mo=length(q-vec2(1.42,1.08));col=mix(col,vec3(1.,.95,.78),open*smoothstep(.085,.07,mo));col+=vec3(.25,.3,.45)*open*smoothstep(.3,.05,mo)*.5;
   col+=vec3(.55,.62,.95)*fl*(.35+.8*cl*smoothstep(.2,.9,y));
   float hill=.42+.13*sin(q.x*2.2+1.)+.05*sin(q.x*6.3);col=mix(col,mix(vec3(.05,.075,.17),vec3(.34,.22,.34),dw)+fl*.1,step(q.y,hill));float tr=.3+.09*sin(q.x*3.+4.)+.13*(.5-abs(fract(q.x*6.5)-.5))*(.6+h2(vec2(floor(q.x*6.5),1.)));col=mix(col,mix(vec3(.018,.028,.075),vec3(.10,.08,.16),dw),step(q.y,tr+wd*.012*sin(t*3.+q.x*20.)));
   for(int i=0;i<7;i++){float f=float(i);vec2 o=vec2(.12+f*.26,.2+.09*h2(vec2(f,3.)));col+=vec3(1.,.55,.18)*smoothstep(.055,.0,length(q-o))*(.6+.25*sin(t*1.3+f*2.))*(1.-dw*.75);}
   for(int i=0;i<3;i++){float f=float(i),z=11.+f*8.;float sl=.6+wd*5.;vec2 r=vec2(q.x*z+q.y*sl,q.y*1.5+run*(3.4-f*.5)+h2(vec2(floor(q.x*z+q.y*sl),f))*9.);float a=step(1.-lv*.72,h2(vec2(floor(r.x),floor(r.y))))*smoothstep(.2,.05,abs(fract(r.x)-.5))*smoothstep(.0,.6,fract(r.y));col+=vec3(.3,.4,.6)*a*(.42-f*.09)*(1.+fl);}
   col+=vec3(.42,.52,.7)*(slide*.75+dr*(.18+.6*smoothstep(-.1,.4,c.y)));gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}` }));
  const glass = new THREE.Mesh(keep(new THREE.PlaneGeometry(win.w, win.h)), rain); glass.position.set(win.x, win.y + win.h / 2, -D - 0.05); root.add(glass);
  const fr = "#8f5a3c"; for (const k of [-1, 0, 1]) box([win.x + (k * win.w) / 2, win.y + win.h / 2, -D - 0.01], [k ? 0.09 : 0.055, win.h + 0.08, 0.1], fr); for (const [y, h, d] of [[win.y, 0.08, 0.3], [T, 0.1, 0.14], [win.y + win.h * 0.64, 0.045, 0.08]] as V3[]) box([win.x, y, -D + (d > 0.2 ? 0.09 : -0.01)], [win.w + (h > 0.05 ? 0.22 : 0), h, d], fr);
  cyl([win.x, T + 0.16, -D + 0.12], 0.018, 0.018, win.w + 0.8, "#c98d45", [0, 0, Math.PI / 2]);
  const cloth = (x: number, dir: number) => { const g = keep(new THREE.PlaneGeometry(0.42, 1.62, 28, 6)), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const f = 0.5 - a.getY(i) / 1.62, w = 1 - 0.42 * Math.exp(-(((f - 0.6) / (f < 0.6 ? 0.3 : 0.2)) ** 2)); a.setX(i, a.getX(i) * w + dir * 0.06 * Math.sin(f * 3.14)); a.setZ(i, Math.sin(a.getX(i) * 48) * 0.03); } g.computeVertexNormals(); const m = keep(new THREE.MeshLambertMaterial({ color: "#a8433a", side: THREE.DoubleSide })); add(g, m, [x, T - 0.66, -D + 0.13]); box([x + dir * 0.057, T - 0.82, -D + 0.14], [0.265, 0.05, 0.085], "#e0b070"); }; cloth(L - 0.12, -1); cloth(R + 0.12, 1);
  const sway: THREE.Object3D[] = [], plant = (v: { base: THREE.BufferGeometry; crown: THREE.BufferGeometry; top: number }, p: V3, r: number, k: number) => { put(v.base, p, r, k); v.crown.translate(0, -v.top, 0); const c = put(v.crown, [p[0], p[1] + v.top * k, p[2]], r, k); c.userData.flat = true; sway.push(c); return c; };
  plant(potted(3), [win.x + 0.6, win.y + 0.04, -D + 0.15], 0.4, 1.05); plant(potted(4, "#6d9455"), [win.x - 0.62, win.y + 0.04, -D + 0.15], 1.2, 0.85);

  // المكتب
  const dz = -0.62; box([0, 0.72, dz], [1.62, 0.06, 0.7], oak); box([0, 0.655, dz], [1.5, 0.07, 0.6], dark); for (const x of [-0.72, 0.72]) for (const z of [-0.27, 0.27]) box([x, 0.32, dz + z], [0.07, 0.64, 0.07], "#5b3428"); box([0.52, 0.5, dz], [0.4, 0.34, 0.58], oak); for (const y of [0.42, 0.58]) { box([0.52, y, dz + 0.295], [0.34, 0.13, 0.02], "#8f5a3c"); ball([0.52, y, dz + 0.315], [0.018, 0.018, 0.018], "#e0b070"); }
  const bits = new Bag(), dr = seeded(4242); openBook(bits, [0, 0.752, dz + 0.02], 0, 1.06); { const y = bookPile(bits, [0.53, 0.75, dz - 0.13], 4, dr, 0.98, 0.4); bits.cyl([0.53, y + 0.012, dz - 0.13], 0.045, 0.035, 0.024, "#e9d3a8"); bits.ball([0.53, y + 0.03, dz - 0.13], [0.024, 0.02, 0.024], "#c4583e"); }
  bits.add(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.041, 0.02], [0.043, 0.088], [0.037, 0.088], [0.035, 0.074], [0, 0.074]].map(([x, y]) => new THREE.Vector2(x, y)), 18), (_, y) => (y > 0.03 && y < 0.055 ? "#c4583e" : y > 0.07 && y < 0.076 ? "#4a2820" : "#f0dcb2"), [0.28, 0.75, dz + 0.2]); bits.add(new THREE.TorusGeometry(0.026, 0.008, 6, 14), "#f0dcb2", [0.33, 0.796, dz + 0.2]); bits.cyl([0.16, 0.772, dz + 0.06], 0.0045, 0.0045, 0.15, "#e0a24a", [Math.PI / 2 - 0.06, 0, 0.5], 6);
  const BK = ["#8f3a34", "#2f3d66", "#c98a4c", "#4d6a45", "#6b4a6e", "#d9b274", "#35656b"];
  cyl([-0.36, 0.8, dz - 0.2], 0.036, 0.036, 0.1, "#35656b"); [-1, 0, 1].forEach((k) => cyl([-0.36 + k * 0.014, 0.88, dz - 0.2], 0.006, 0.006, 0.14, ["#f0b04c", "#c94f34", "#e9d3a8"][k + 1], [0.12 * k, 0, 0.16 * k]));
  // مصباح المكتب
  const bulb = keep(new THREE.MeshLambertMaterial({ color: "#fff0c4", emissive: "#fff0c4", emissiveIntensity: 1.4 }));
  const lx = -0.6, lz = dz - 0.08; cyl([lx, 0.765, lz], 0.085, 0.095, 0.03, "#c98d45"); cyl([lx, 0.93, lz], 0.013, 0.013, 0.32, "#c98d45"); const shade = keep(new THREE.MeshLambertMaterial({ color: "#f0b768", emissive: "#ff9d3c", emissiveIntensity: 0.75, side: THREE.DoubleSide })); const sh = add(keep(new THREE.CylinderGeometry(0.075, 0.155, 0.17, 18, 1, true)), shade, [lx, 1.12, lz]); sh.castShadow = false; ball([lx, 1.08, lz], [0.04, 0.05, 0.04], bulb).castShadow = false;
  // الكرسي
  const seat = { x: 0, y: 0.46, z: dz - 0.53 }; box([0, 0.43, seat.z], [0.44, 0.05, 0.42], "#a8433a"); for (const x of [-0.19, 0.19]) { for (const z of [-0.18, 0.18]) box([x, 0.2, seat.z + z], [0.04, 0.4, 0.04], "#6b3e2c"); box([x, 0.75, seat.z - 0.2], [0.04, 0.66, 0.04], "#6b3e2c"); } for (const y of [0.72, 0.88, 1.03]) box([0, y, seat.z - 0.2], [0.36, 0.06, 0.025], "#8f5a3c");

  // المدفأة
  const fz = 0.35, fx0 = -W; box([fx0 + 0.24, 0.62, fz - 0.55], [0.48, 1.24, 0.3], brick); box([fx0 + 0.24, 0.62, fz + 0.55], [0.48, 1.24, 0.3], brick); box([fx0 + 0.24, 1.05, fz], [0.48, 0.38, 0.8], brick); box([fx0 + 0.05, 0.5, fz], [0.1, 1, 0.8], "#24161a"); box([fx0 + 0.18, 2.0, fz], [0.36, 1.5, 0.9], brick); box([fx0 + 0.3, 1.27, fz], [0.66, 0.09, 1.56], oak); box([fx0 + 0.42, 0.04, fz], [0.84, 0.08, 1.56], "#5b4650"); box([fx0 + 0.24, 0.07, fz], [0.4, 0.06, 0.74], "#2a1a1e");
  const logs = [[0.0, 0.17, -0.02, 1.45], [0.04, 0.17, 0.1, 1.75], [0.0, 0.27, 0.02, 1.2]]; logs.forEach(([x, y, z, a]) => cyl([fx0 + 0.26 + x, y, fz + z], 0.055, 0.055, 0.5, "#5e3524", [Math.PI / 2, 0, a - 1.5])); const coals: THREE.MeshLambertMaterial[] = []; for (let i = 0; i < 12; i++) { const m = keep(new THREE.MeshLambertMaterial({ color: i % 4 === 3 ? "#3a2024" : "#7a2412", emissive: "#ff4a14", emissiveIntensity: 1 })); if (i % 4 !== 3) coals.push(m); ball([fx0 + 0.17 + (i % 3) * 0.1, 0.115, fz - 0.27 + i * 0.05], [0.042, 0.03, 0.038], m).castShadow = false; }
  // شبك حديدي أمام النار: تبقى داخل بيتها
  { const b = new Bag(), k = "#4a3a40"; for (let i = 0; i < 9; i++) b.cyl([fx0 + 0.5, 0.2, fz - 0.36 + i * 0.09], 0.009, 0.009, 0.24, k, undefined, 6); for (const y of [0.1, 0.32]) b.box([fx0 + 0.5, y, fz], [0.022, 0.022, 0.78], y > 0.2 ? "#c98d45" : k); for (const z of [-0.38, 0.38]) { b.cyl([fx0 + 0.5, 0.21, fz + z], 0.016, 0.016, 0.28, "#c98d45", undefined, 8); b.ball([fx0 + 0.5, 0.37, fz + z], [0.026, 0.026, 0.026], "#e0b070"); } put(b.done(), [0, 0, 0]).castShadow = false; }
  const flame = flameMaterial(), f1 = fx(new THREE.PlaneGeometry(0.6, 0.7).translate(0, 0.35, 0), flame, [fx0 + 0.3, 0.12, fz], [0, 1.12, 0]), log = add(keep(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12)), lam("#8a5638"), [0, 0, 0]); log.visible = false;
  const E = 44, eg = keep(new THREE.BufferGeometry()); eg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(E * 3), 3)); const em = keep(new THREE.PointsMaterial({ color: "#ffb04a", size: 3, sizeAttenuation: false, transparent: true, depthWrite: false })); const embers = new THREE.Points(eg, em); embers.layers.set(FX); embers.frustumCulled = false; root.add(embers);
  // على الرف وفوقه
  cyl([fx0 + 0.3, 1.38, fz - 0.55], 0.03, 0.035, 0.14, "#f7e6c0"); ball([fx0 + 0.3, 1.475, fz - 0.55], [0.014, 0.032, 0.014], lam("#ffcf5a", 1.6)); cyl([fx0 + 0.3, 1.36, fz - 0.42], 0.03, 0.035, 0.09, "#f7e6c0"); ball([fx0 + 0.3, 1.43, fz - 0.42], [0.014, 0.03, 0.014], lam("#ffcf5a", 1.6)); { const b = new Bag(), r = seeded(9001); bookRow(b, -0.18, 0.16, 0, 0, 0.27, 0.19, r); put(b.done(), [fx0 + 0.29, 1.315, fz + 0.45], Math.PI / 2); plant(potted(4), [fx0 + 0.32, 1.315, fz + 0.02], 0.7, 0.62); } box([fx0 + 0.37, 1.87, fz], [0.03, 0.5, 0.62], "#c98d45");
  add(keep(new THREE.PlaneGeometry(0.52, 0.4)), paint(208, 160, 6, (g, r, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#2c3558"); q.addColorStop(0.6, "#c4603c"); q.addColorStop(1, "#f0b04c"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(140, 80, 17, 0, 7); g.fill(); for (const [c, y, a] of [["#6b3a48", 96, 22], ["#3b2438", 124, 14]] as [string, number, number][]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, y + Math.sin(x * 0.045 + y) * a); g.lineTo(w, h); g.fill(); } }), [fx0 + 0.388, 1.87, fz], [1, 1, 1], [0, Math.PI / 2, 0]);

  // خزانة كتب في الزاوية اليمنى
  put(bookcase({ w: 1.0, h: 2.16, d: 0.32, n: 5, seed: 7, u: 1.3 }), [1.96, 0, -D + 0.2]).userData.flat = true; { const l = new THREE.PointLight("#ffe6c8", 2.3, 2.7, 1.1); l.position.set(1.75, 1.55, -0.75); root.add(l); }
  // سجادة ونبتة وقطة ومقعد وثير
  box([-0.35, 0.012, 0.85], [2.5, 0.016, 1.6], "#6d2628"); add(keep(new THREE.PlaneGeometry(2.46, 1.56)), rug, [-0.35, 0.023, 0.85], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  plant(shrub(3), [-2.02, 0, -1.6], 0.5, 1.02);
  const cat = buildCat(); cat.root.position.set(-0.62, 0.024, 0.78); cat.root.rotation.y = -0.5; root.add(cat.root); trash.push(cat);
  put(wingchair(), [1.82, 0, 0.12], -0.52, 1.02); { const b = new Bag(); bookPile(b, [0, 0, 0], 3, seeded(555), 1, 0.7); put(bits.done(), [0, 0, 0]).userData.flat = true; put(b.done(), [1.02, 0, 1.32], 0.3); }
  const wire = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(-W + 0.1 + i * 0.4, 2.62 - Math.abs(Math.sin(i * 1.05)) * 0.16, -D + 0.05))); add(keep(new THREE.TubeGeometry(wire, 60, 0.006, 5)), lam("#2e1b20"), [0, 0, 0]); for (let i = 0; i < 17; i++) { const q = wire.getPoint(i / 16); ball([q.x, q.y - 0.035, q.z + 0.01], [0.022, 0.03, 0.022], lam("#ffc561", 1.5)).castShadow = false; }

  // الإضاءة: دفء المصباح والنار، وزرقة الليل من النافذة
  const hemi = new THREE.HemisphereLight("#8d86b8", "#6b4048", 1.7), night = new THREE.Color("#7f9ce8"), dusk = new THREE.Color("#ffc09a"), cool = new THREE.Color("#8d86b8"); root.add(hemi);
  const lamp = new THREE.PointLight("#ffb765", 2.7, 4.6, 1.3); lamp.position.set(lx, 1.09, lz); lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.004; lamp.shadow.radius = 3; lamp.shadow.camera.near = 0.1; root.add(lamp);
  const fire = new THREE.PointLight("#ff8a48", 4.6, 5.5, 1.35); fire.position.set(fx0 + 0.5, 0.5, fz); fire.castShadow = true; fire.shadow.mapSize.set(512, 512); fire.shadow.bias = -0.004; fire.shadow.radius = 4; root.add(fire);
  const moon = new THREE.SpotLight("#7f9ce8", 60, 12, 0.36, 0.35, 1.6); moon.position.set(1.5, 4.4, -6.2); moon.target.position.set(0.0, 0.1, 0.9); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.002; root.add(moon, moon.target);
  const fill = new THREE.DirectionalLight("#ffd2a0", 0.8); fill.position.set(2.5, 3, 4); root.add(fill);
  const halo = (p: V3, s: number, c: string, o: number) => { const t = keep(new THREE.CanvasTexture(((c2) => { c2.width = c2.height = 64; const g = c2.getContext("2d")!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "#fff"); q.addColorStop(0.4, "rgba(255,255,255,.35)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return c2; })(document.createElement("canvas")))); const m = keep(new THREE.SpriteMaterial({ map: t, color: c, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), x = new THREE.Sprite(m); x.position.set(...p); x.scale.setScalar(s); x.layers.set(FX); root.add(x); return x; };
  const hl = halo([lx, 1.1, lz + 0.18], 1.1, "#ffa54a", 0.38); const hf = halo([fx0 + 0.45, 0.45, fz], 1.25, "#ff6a28", 0.34);
  return { root, seat, dots(s: number, fine: boolean) { em.size = s; cat.detail(fine); }, /** أماكن اللمس بالمتر، ونصف قطر كل منها. */
  spots: [["fire", [fx0 + 0.35, 0.5, fz], 0.55], ["cat", [-0.62, 0.2, 0.78], 0.42], ["rain", [win.x, win.y + 0.75, -D], 0.75], ["me", [0, 0.98, seat.z + 0.1], 0.4], ["lamp", [lx, 1.05, lz], 0.2]] as [Act, V3, number][],
  update(t: number, dt: number) {
    const L2 = life; time.value = t; L2.step(dt); const h = L2.heat, k = 1 + (Math.sin(t * 9.1) * 0.06 + Math.sin(t * 15.7) * 0.05 + Math.sin(t * 3.3) * 0.07) * (1 + L2.wind), f = flame.uniforms, r = rain.uniforms;
    f.t.value = t; f.k.value = h; f.lean.value = L2.lean; f.spark.value = L2.spark; fire.intensity = (0.9 + h * 4.4 + L2.spark * 1.6) * k; fire.position.y = 0.5 + 0.06 * Math.sin(t * 6.3); hf.material.opacity = (0.1 + h * 0.26) * k; coals.forEach((m, i) => { m.emissiveIntensity = glowOf(t, i, h, L2.wind); }); f1.scale.x = 0.94 + h * 0.08;
    r.lv.value = L2.rain; r.wd.value = L2.wind; r.fl.value = L2.flash; r.dw.value = L2.dawn; r.run.value += dt * (0.55 + L2.rain * 0.75);
    moon.intensity = 60 * (1 - L2.rain * 0.35) + L2.flash * 420; moon.color.copy(night).lerp(dusk, L2.dawn); hemi.intensity = 1.7 + L2.flash * 1.1 + L2.dawn * 0.35; hemi.color.copy(cool).lerp(dusk, L2.dawn * 0.35); lamp.intensity = 2.7 * L2.lamp * (1 - L2.dawn * 0.25); shade.emissiveIntensity = 0.75 * L2.lamp; bulb.emissiveIntensity = 1.4 * L2.lamp; hl.material.opacity = 0.38 * L2.lamp;
    // الحطبة الجديدة تهبط على النار ثم تذوب في لهبها
    log.visible = L2.spark > 0.02; if (log.visible) { const q = 1 - L2.spark, y = q < 0.28 ? 0.75 - (q / 0.28) ** 2 * 0.42 : 0.33; log.position.set(fx0 + 0.26, y, fz + 0.02); log.rotation.set(Math.PI / 2, 0, 0.35 + q * 0.3); }
    sway.forEach((o, i) => { o.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.012 + L2.wind * 0.014 * Math.sin(t * 2.3 + i); });
    cat.update(t, L2);
    const a = eg.attributes.position as THREE.BufferAttribute, live = 6 + h * 16 + L2.spark * 24; for (let i = 0; i < E; i++) { const v = 0.18 + (i % 5) * 0.05 + L2.spark * 0.02, q = (t * v + i * 0.37) % 1; if (i > live) { a.setXYZ(i, 0, -9, 0); continue; } a.setXYZ(i, fx0 + 0.3 + Math.sin(i * 3 + t) * 0.07, 0.26 + q * (0.34 + h * 0.24), fz + Math.sin(i * 5.1 + t * 0.9) * 0.24 + L2.lean * q * 0.06); } a.needsUpdate = true;
  }, dispose() { trash.forEach((x) => x.dispose()); [lamp, fire, moon].forEach((x) => x.shadow.map?.dispose()); } };
}
