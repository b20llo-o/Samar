import * as THREE from "three";
/**
 * هرة منزلية مستلقية ورأسها مرفوع. تُنحت من حقل مسافات واحد متصل (عضلات وعظام ملتحمة بنعومة)، ثم يُستخرج سطحها،
 * ويُلوَّن فروها في المظلل بخطوط التابي. الوحدة سنتيمتر: x إلى الأمام، وy إلى الأعلى، والجسم متناظر على z.
 */
type P = [number, number, number];
const { min, max, abs, sqrt } = Math, clamp = (x: number) => min(1, max(0, x));
const smin = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const egg = (x: number, y: number, z: number, c: P, r: P) => { const X = x - c[0], Y = y - c[1], Z = z - c[2], a = sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2), b = sqrt((X / r[0] ** 2) ** 2 + (Y / r[1] ** 2) ** 2 + (Z / r[2] ** 2) ** 2); return b < 1e-6 ? -min(...r) : (a * (a - 1)) / b; };
const limb = (x: number, y: number, z: number, a: P, b: P, r0: number, r1: number) => { const X = x - a[0], Y = y - a[1], Z = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = clamp((X * bx + Y * by + Z * bz) / (bx * bx + by * by + bz * bz)); return sqrt((X - bx * t) ** 2 + (Y - by * t) ** 2 + (Z - bz * t) ** 2) - (r0 + (r1 - r0) * t); };
const TAIL: P[] = [[-20, 7, 0], [-25.5, 4, 2.5], [-27, 2.3, 7.5], [-23.5, 1.9, 12.6], [-17, 1.8, 15], [-10, 1.8, 15.2], [-4, 1.8, 13.6]];
function bare(x: number, y: number, zz: number) {
  const z = abs(zz);
  // الجذع: حوض عريض، وخاصرة، وقفص صدري، وكتفان
  let d = egg(x, y, z, [-13, 8.6, 0], [9.6, 8.3, 7.4]); d = smin(d, egg(x, y, z, [-2, 8.8, 0], [11.5, 7.6, 6.6]), 5); d = smin(d, egg(x, y, z, [8, 9.6, 0], [6.6, 7.6, 5.6]), 4.5);
  d = smin(d, egg(x, y, z, [-12.4, 6.6, 6], [7.6, 6.4, 3.7]), 0.9); d = smin(d, limb(x, y, z, [-11, 1.6, 8], [-4.4, 1.5, 8.6], 1.75, 1.5), 1); d = smin(d, egg(x, y, z, [-3.6, 1.5, 8.7], [2.3, 1.5, 1.7]), 0.6);
  d = smin(d, egg(x, y, z, [7.4, 8, 4.4], [4, 6.2, 2.4]), 2); d = smin(d, limb(x, y, z, [6, 2.6, 4.9], [16, 1.75, 3.3], 2.1, 1.5), 1.6); d = smin(d, egg(x, y, z, [18, 1.6, 3.2], [2.5, 1.6, 1.85]), 0.7);
  // الرقبة والرأس
  d = smin(d, limb(x, y, z, [9.5, 13.5, 0], [14.6, 20, 0], 5, 3.9), 3.2); let h = egg(x, y, z, [16.6, 22.8, 0], [4.7, 4.1, 4.5]); h = smin(h, egg(x, y, z, [17.7, 21, 2.5], [2.8, 2.5, 2.3]), 1.6); h = smin(h, limb(x, y, z, [18.6, 23.4, 0], [21.5, 21.5, 0], 1.35, 0.8), 1.4);
  h = smin(h, egg(x, y, z, [20.9, 20.35, 0.85], [1.65, 1.2, 1.2]), 0.7); h = smin(h, egg(x, y, z, [20.2, 19.1, 0], [1.3, 0.9, 1.2]), 0.7); h = max(h, -egg(x, y, z, [22.2, 19.72, 0], [1.0, 0.07, 1.2]));
  // أذنان مثلثتان مجوّفتان من الأمام
  const ex = 15.8 + (x - 15.8) * 1.75; let e = limb(ex, y, z, [15.6, 25, 2.75], [15.8, 29.3, 4.1], 2.55, 0.3); e = max(e * 0.62, -egg(x, y, z, [17.2, 27.3, 3.35], [1.35, 2.7, 1.35])); h = smin(h, e, 0.7); d = smin(d, h, 2.2);
  for (let i = 0; i < 6; i++) { const r = 2.05 - i * 0.11; d = smin(d, limb(x, y, zz, TAIL[i], TAIL[i + 1], i ? r : 2.7, r - 0.11), 0.9); }
  return max(d, -y);
}
/**
 * العين: كرة نصف قطرها 1.45 سم في محجر يميل 15 درجة إلى الخارج، لكن محوري النظر شبه متوازيين كما عند القطط،
 * فالجفن يتبع المحجر والبؤبؤ يتبع هدفًا واحدًا للعينين. خلط الاثنين يجعلها حولاء.
 */
const SPLAY = 0.27, BALL = 1.45, EYE: P = [0, 22.85, 0];
{ let x = 23; while (bare(x, EYE[1], 2.15) > 0) x -= 0.02; EYE[0] = x - Math.cos(SPLAY) * 1.0; EYE[2] = 2.15 - Math.sin(SPLAY) * 1.0; }
function field(x: number, y: number, z: number) { const d = bare(x, y, z); return x < 15 || y < 19 ? d : smin(d, sqrt((x - EYE[0]) ** 2 + (y - EYE[1]) ** 2 + (abs(z) - EYE[2]) ** 2) - BALL + 0.09, 0.8); }
const v3 = (a: P) => `vec3(${a.map((x) => x.toFixed(4)).join(",")})`;
/** بُعد الاتجاه d عن حافة فتحة الجفن: سالب داخلها. الزاوية الخارجية أعلى من الداخلية. */
const LID = `float lids(vec3 d,float shut){float u=dot(d,${v3([-Math.sin(SPLAY), 0, Math.cos(SPLAY)])}),v=d.y-u*.15;if(dot(d,${v3([Math.cos(SPLAY), 0, Math.sin(SPLAY)])})<0.)return 1.;float k=u/.80,bow=1.-pow(abs(k),2.5);float top=mix(.55,-.36,shut),bot=mix(.56,.38,shut);return max(max(v-top*bow,-v-bot*bow),abs(u)-.80);}`;
/** استخراج السطح بطريقة الشبكة الناعمة، مع تخطي الكتل البعيدة عن السطح. */
function sculpt(s: number) {
  const o: P = [-31, -0.6, -11.5], n: P = [Math.ceil(56 / s), Math.ceil(33 / s), Math.ceil(30 / s)], [nx, ny, nz] = n, at = (i: number, j: number, k: number) => i + nx * (j + ny * k), f = new Float32Array(nx * ny * nz).fill(9), B = 6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const q = (B / 2) * s; if (abs(field(o[0] + i * s + q, o[1] + j * s + q, o[2] + k * s + q)) > q * 3.2) { const v = field(o[0] + i * s + q, o[1] + j * s + q, o[2] + k * s + q) > 0 ? 9 : -9; for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) f[at(a, b, c)] = v; continue; } for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) f[at(a, b, c)] = field(o[0] + a * s, o[1] + b * s, o[2] + c * s); }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v: number[] = []; let m = 0; for (let c = 0; c < 8; c++) { v[c] = f[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++; } id[at(i, j, k)] = pos.length / 3; pos.push(o[0] + (i + x / q) * s, o[1] + (j + y / q) * s, o[2] + (k + z / q) * s); }
  const face = (a: number, b: number, c: number, d: number, flip: boolean) => { if (min(a, b, c, d) < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = f[at(i, j, k)] < 0; if (a !== f[at(i + 1, j, k)] < 0) face(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a); if (a !== f[at(i, j + 1, k)] < 0) face(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a ? false : true); if (a !== f[at(i, j, k + 1)] < 0) face(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a); }
  const nor = new Float32Array(pos.length), e = 0.18; for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e), l = sqrt(a * a + b * b + c * c) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l;
    // الجلد حول العين مشدود على الكرة، فلا يبقى فراغ بينه وبينها
    if (x > 17 && y > 20 && y < 26) { const S = z < 0 ? -1 : 1, X = x - EYE[0], Y = y - EYE[1], Z = z * S - EYE[2], q = sqrt(X * X + Y * Y + Z * Z), u = (Z * Math.cos(SPLAY) - X * Math.sin(SPLAY)) / q, f = (X * Math.cos(SPLAY) + Z * Math.sin(SPLAY)) / q; if (f > 0) { let w = clamp((1.08 - sqrt((u / 0.8) ** 2 * 0.72 + (Y / q / (Y < 0 ? 0.56 : 0.68)) ** 2 * 0.8)) / 0.3); w = w * w * (3 - 2 * w); const k = 1 + ((BALL + 0.05) / q - 1) * w; pos[i] = EYE[0] + X * k; pos[i + 1] = EYE[1] + Y * k; pos[i + 2] = (EYE[2] + Z * k) * S; nor[i] += (X / q - nor[i]) * w; nor[i + 1] += (Y / q - nor[i + 1]) * w; nor[i + 2] += ((Z / q) * S - nor[i + 2]) * w; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  // حركات صغيرة: تنفّس، وطرف ذيل يتحرك، ورأس يلتفت
  const C = pos.length / 3, br = new Float32Array(C * 3), tl = new Float32Array(C * 3), hc = new Float32Array(C * 3), hs = new Float32Array(C * 3), nap = new Float32Array(C * 3), ear = new Float32Array(C * 3); for (let i = 0; i < C; i++) { const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], w = Math.exp(-(((x + 4) / 9) ** 2)) * clamp((y - 3) / 6); br[i * 3 + 1] = w * 0.45; br[i * 3 + 2] = Math.sign(z) * w * 0.35 * clamp((9.5 - abs(z)) / 2); if (z > 11 && y < 4.5) { const t = clamp((x + 20) / 16) ** 2; tl[i * 3 + 1] = t * 2.6; tl[i * 3 + 2] = t * 1.8; } { const t = clamp((x * 0.45 + y - 21.5) / 5), w = t * t * (3 - 2 * t); hc[i * 3] = (x - 14.5) * w; hc[i * 3 + 2] = z * w; hs[i * 3] = z * w; hs[i * 3 + 2] = (14.5 - x) * w; } { const [a, b, c] = drop(x, y, z); nap[i * 3] = a; nap[i * 3 + 1] = b; nap[i * 3 + 2] = c; } if (x > 12 && y > 25.4) { const w = clamp((y - 25.4) / 3); ear[i * 3] = -1.3 * w; ear[i * 3 + 1] = -0.5 * w; ear[i * 3 + 2] = Math.sign(z) * 1.1 * w; } }
  g.morphAttributes.position = [br, tl, hc, hs, nap, ear].map((a) => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true; return g;
}
/** عند النوم تهبط الرقبة ويستقر الذقن على الكفين الأماميتين. */
const NAP: P = [1.6, -13.4, 0], DIP = 0.16, neck = (x: number, y: number) => { const t = clamp((x * 0.62 + y - 17.6) / 11.5); return x < 2 ? 0 : t * t * (3 - 2 * t); };
function drop(x: number, y: number, z: number): P { const w = neck(x, y), X = x - 14.5, Y = y - 21, c = Math.cos(DIP), s = Math.sin(DIP); return [(NAP[0] + X * (c - 1) + Y * s) * w, (NAP[1] - X * s + Y * (c - 1)) * w, 0 * z]; }
const TURN = 0.42; // أقصى التفاتة للرأس بالراديان، وتُركَّب من جزأي جيب وجيب تمام فتكون دورانًا دقيقًا

const COAT = `uniform vec3 uB,uD;float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 coat(vec3 p){float z=abs(p.z),n=ns(p*.55),m=ns(p*2.6);vec3 base=mix(uB*.8,uB,n);vec3 dark=uD,pale=vec3(.93,.80,.62);
 bool head=p.x*.45+p.y>25.6&&p.x>10.;float tail=step(10.8,p.z)*step(p.y,4.6)+step(p.x,-22.5);float s=0.;vec3 c=base;
 if(tail>.5){float a=atan(p.z-6.,p.x+14.)*9.;s=smoothstep(.1,.5,sin(a*1.9+n*1.2));float tip=smoothstep(-9.,-5.,p.x)*step(10.,p.z);s=max(s,tip);}
 else if(!head){float bend=p.x*.98+(p.y-9.)*.2*sin(p.x*.17)+n*1.9;if(p.x<-3.&&z>3.)bend+=length(vec2(p.x+12.,p.y-5.))*.55;float br=ns(vec3(p.x*.35,p.y*.42,p.z*.42)+9.);s=mix(smoothstep(.28,.62,sin(bend*1.5+n)-smoothstep(.55,.8,br)*.9),smoothstep(.3,.5,sin(p.x*.95+n)),uP)*smoothstep(2.5,6.,p.y);s=max(s,smoothstep(1.7,.8,z+(n-.5)*.9)*smoothstep(12.,14.,p.y)*.9);
  float leg=smoothstep(3.9,2.8,p.y)*step(6.,p.x);s=mix(s,smoothstep(.35,.75,sin(p.x*1.75))*.75,leg);float pw=max(smoothstep(16.2,17.4,p.x),smoothstep(-5.6,-4.6,p.x)*step(p.x,0.)*step(7.,z))*step(p.y,3.6);
  float ch=max(smoothstep(.8,3.2,p.x-9.6-(p.y-9.)*.32-z*.35)*smoothstep(5.2,3.4,z),smoothstep(3.6,1.8,p.y)*step(p.x,5.)*step(z,7.));c=mix(c,pale,max(ch,pw));s*=1.-max(ch,pw);}
 else {float up=p.y-23.;s=smoothstep(.25,.7,sin(z*3.3+up*.22))*smoothstep(1.6,3.,up)*step(p.y,27.2)*step(z,3.4);s=max(s,smoothstep(.5,.85,sin((p.y-z*.55+p.x*.25)*2.5))*smoothstep(2.5,3.3,z)*step(p.y,23.6)*.9);
  float mz=smoothstep(2.6,1.7,length(vec3((p.x-21.2)*.8,(p.y-19.9)*1.05,z*.85)));float jaw=smoothstep(20.1,18.9,p.y+(p.x-19.)*-.12);float ring=smoothstep(1.95,1.5,length(vec2((p.y-22.85)*1.1,(z-2.2)*.95)))*step(18.2,p.x);c=mix(c,pale,max(max(mz,jaw),ring*.3));s*=1.-max(max(mz,jaw),ring);
  float ear=step(25.9,p.y)*step(1.9,z);float inn=smoothstep(16.5,16.05,p.x+(p.y-27.)*.02);if(ear>.5){c=mix(base*.82,vec3(.78,.42,.34),smoothstep(1.5,.9,length(vec2((z-3.35-(p.y-27.3)*.22)*1.05,(p.y-27.2)*.5)))*(vN.x>.12?1.:0.));c=mix(c,dark*1.3,smoothstep(28.2,29.4,p.y));s=0.;}
  float nose=smoothstep(.12,-.06,max(abs(p.y-21.02)-.34,z-.62+(21.1-p.y)*.62))*step(21.5,p.x);c=mix(c,vec3(.66,.25,.2),nose);float mouth=max(smoothstep(.13,.05,abs(p.y-19.78+z*.1))*step(z,1.5),smoothstep(.1,.04,z)*step(p.y,20.7)*step(19.7,p.y))*step(20.6,p.x);c=mix(c,vec3(.2,.07,.05),mouth*.85);
  float pad=smoothstep(.16,.08,length(vec2(fract((p.y-20.)*1.9)-.5,fract(z*1.7+.2)-.5)))*step(.5,z)*step(z,1.7)*step(20.,p.y)*step(p.y,20.9)*step(20.9,p.x);c=mix(c,dark,pad*.55);}
 c=mix(c,dark,s*.86);return c*(.86+.28*m)*(1.+uP*.75);}`;
let shape: THREE.BufferGeometry | null = null;
/** coat: لون الفرو الأساسي؛ وبدونه تكون برتقالية مخططة. الشكل يُنحت مرة واحدة لكل الهررة. */
export function buildCat(coat?: string) {
  const root = new THREE.Group(), trash: { dispose(): void }[] = [], g = (shape ??= sculpt(0.36)), LAYERS = 9, tone = coat && coat !== "#d98a4e" ? new THREE.Color(coat) : new THREE.Color(0.74, 0.37, 0.13), pale = tone.r + tone.g + tone.b > 1.9, uB = { value: tone }, uD = { value: pale ? new THREE.Color(0.62, 0.4, 0.24) : tone.clone().multiply(new THREE.Color(0.34, 0.23, 0.18)) };
  const bold = { value: 0 }, skin = (h: number) => { const m = new THREE.MeshLambertMaterial({ side: h ? THREE.DoubleSide : THREE.FrontSide }); m.customProgramCacheKey = () => `cat${h ? 1 : 0}`; m.onBeforeCompile = (q) => { q.uniforms.uH = { value: h }; q.uniforms.uP = bold; q.uniforms.uB = uB; q.uniforms.uD = uD;
    q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vC,vN;uniform float uH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvC=position;vN=normal;").replace("#include <project_vertex>", "{vec3 comb=vec3(-.75,-.38,0.);if(position.y>19.&&position.x>17.5)comb=vec3(-.4,.25,sign(position.z)*.5);comb-=normal*dot(comb,normal);float len=mix(.95,.34,smoothstep(16.,19.,position.x))*mix(.55,1.,smoothstep(2.,5.,position.y));transformed+=(normal*.62+comb*uH*.95)*uH*len;}\n#include <project_vertex>");
    q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vC,vN;uniform float uH,uP;${COAT}${LID}`).replace("#include <color_fragment>", `#include <color_fragment>
${`if(vC.x>18.&&vC.y>20.&&lids(normalize(vec3(vC.xy,abs(vC.z))-${v3(EYE)}),0.)<${h ? "(.02+uH*.07)" : "0."})discard;`}
${h ? `if(vC.x>21.4&&abs(vC.z)<.62&&vC.y>20.5&&vC.y<21.6)discard;vec3 k=vC*vec3(5.2,7.5,7.5);float hair=hs(floor(k)),w=length((fract(k)-.5)*(1.-abs(vN)*.75));if(hair<uH*.82||w>.62-uH*.42)discard;` : ""}
diffuseColor.rgb=coat(vC)*${h ? "(.74+.44*uH)" : ".8"};`); }; trash.push(m); return m; };
  const body = new THREE.Mesh(g, skin(0)); body.castShadow = body.receiveShadow = true; root.add(body); const fur: THREE.Mesh[] = []; for (let i = 1; i <= LAYERS; i++) { const f = new THREE.Mesh(g, skin(i / LAYERS)); f.receiveShadow = true; f.userData.fur = true; f.layers.set(1); fur.push(f); root.add(f); }
  // الرأس الملتفت يحمل العينين والشوارب
  const head = new THREE.Group(); head.position.set(14.5, 21, 0); root.add(head); let turn = 0.65; const eg = new THREE.SphereGeometry(BALL, 40, 30); trash.push(eg);
  const lid = { value: 0 }, look2 = { value: new THREE.Vector2() }, balls = [-1, 1].map((side) => { const m = new THREE.MeshLambertMaterial(); m.customProgramCacheKey = () => "catEye"; m.onBeforeCompile = (q) => { Object.assign(q.uniforms, { uL: lid, uP: bold, uG: look2, uS: { value: side } }); q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vC;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvC=position;");
    q.fragmentShader = q.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vC;uniform float uL,uP,uS;uniform vec2 uG;${LID}`).replace("#include <color_fragment>", `vec3 d=normalize(vC),m=vec3(d.xy,d.z*uS);if(lids(m,0.)>.10)discard;float al=lids(m,uL);
     // محور النظر: هدف مشترك، مع تباعد طفيف طبيعي (زاوية كابا)
     vec3 g=normalize(vec3(1.,uG.y,uG.x+uS*.13)),gt=normalize(vec3(-g.z,0.,g.x)),gb=cross(gt,g);if(gb.y<0.)gb=-gb;vec2 e=vec2(dot(d,gt),dot(d,gb));float r=length(e),a=atan(e.y,e.x);
     float fib=.5+.5*sin(a*52.+sin(a*19.)*2.4);vec3 iris=mix(vec3(.72,.40,.07),vec3(.47,.55,.17),smoothstep(.36,.70,r));iris*=.82+.3*fib*smoothstep(.3,.5,r);iris*=.78+.4*smoothstep(.35,-.6,e.y);iris*=1.-.8*smoothstep(.74,.90,r);iris=mix(iris,vec3(.62,.50,.14),uP);
     float pu=smoothstep(.02,-.02,length(e*vec2(.60/mix(.41,.46,uP),1.))-.60);iris=mix(iris,vec3(.006,.005,.009),pu);iris*=1.-.6*smoothstep(-.26,-.0,al)*smoothstep(-.1,.4,d.y);
     float shine=smoothstep(.15,.10,length((e-vec2(.17,.30))*vec2(1.,.85)))+.35*smoothstep(.08,.04,length(e-vec2(-.24,-.26)));
     float in_=smoothstep(.0,-.035,al);vec3 rim=vec3(.05,.02,.014),fur=vec3(.60,.29,.11);diffuseColor.rgb=mix(mix(rim,fur,smoothstep(.10,.2,al)),iris*.55,in_);vec3 glow=in_*(iris*.62+vec3(1.,.95,.86)*shine*(1.-uP));`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=glow;"); }; trash.push(m); const x = new THREE.Mesh(eg, m); x.position.set(EYE[0] - 14.5, EYE[1] - 21, side * EYE[2]); head.add(x); return x; });
  const wp: number[] = []; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const a: P = [6.6, -0.45 - (i % 3) * 0.28, s * (1.25 + (i % 2) * 0.35)], up = 0.25 - (i % 3) * 0.42; let q = a; for (let k = 1; k <= 5; k++) { const t = k / 5, p: P = [a[0] - 0.4 - t * t * 2.2 + (i % 2) * t * 1.6, a[1] + up * t * 3.4 - t * t * 1.5, a[2] + s * t * 5.6]; wp.push(...q, ...p); q = p; } }  }
  const wg = new THREE.BufferGeometry(), wm = new THREE.LineBasicMaterial({ color: "#f3e4cf", transparent: true, opacity: 0.38, depthWrite: false }); wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); trash.push(wg, wm); const whiskers = new THREE.LineSegments(wg, wm); whiskers.layers.set(1); head.add(whiskers);
  const all = [body, ...fur]; all.forEach((x) => { x.morphTargetInfluences = [0, 0, 0, 0, 0, 0]; }); root.scale.setScalar(0.0155);
  return { root, /** الفرو والشوارب أدق من البكسل، فتُرسم في العرض العادي فقط. */ detail(on: boolean) { bold.value = on ? 0 : 1; balls.forEach((x) => x.scale.setScalar(on ? 1 : 1.2)); fur.forEach((f) => { f.visible = on; }); whiskers.visible = on; }, update(t: number, m: { sleep: number; alert: number; purr: number; wind: number; heat: number }) {
    const nap = m.sleep * m.sleep * (3 - 2 * m.sleep), up = Math.min(1, m.alert * 1.6) * (1 - nap), slow = 1.9 - nap * 0.9, b = 0.5 + 0.5 * Math.sin(t * slow) + m.purr * 0.12 * Math.sin(t * 24), tail = max(0, Math.sin(t * (0.9 + up * 2.6))) ** 2 * (1 - nap * 0.85), q = Math.sin(t * 0.23);
    // تلتفت إلى النافذة عند الرعد، وإليك حين تداعبها، وإلى النار في سائر الوقت
    const idle = Math.sign(q) * min(1, abs(q) * 1.4) ** 3 * 0.35 + 0.65, want = up > 0.05 ? -0.9 : m.purr > 0.05 ? 1.0 + 0.12 * Math.sin(t * 2.2) : idle; turn += (want - turn) * 0.3; const look = turn * (1 - nap), bl = (t % 5.3) / 0.34, slowBlink = m.purr > 0.05 ? 0.62 + 0.2 * Math.sin(t * 1.3) : 0, doze = min(1, m.sleep * 1.8), shut = max(0.04 + 0.12 * (1 - m.heat) * (1 - up), doze, slowBlink * (1 - up), bl < 1 && !up ? Math.sin(bl * Math.PI) : 0), tw = (t % 7.7) < 0.3 ? Math.sin(((t % 7.7) / 0.3) * Math.PI) : 0;
    all.forEach((x) => { const w = x.morphTargetInfluences!; w[0] = b; w[1] = tail; w[2] = Math.cos(look * TURN) - 1; w[3] = -Math.sin(look * TURN); w[4] = nap; w[5] = max(tw * 0.8, up * 0.35 * (0.6 + 0.4 * Math.sin(t * 9))); }); head.rotation.set(0, -look * TURN, 0); head.position.set(14.5 + NAP[0] * nap, 21 + NAP[1] * nap, 0); head.rotation.z = -DIP * nap; lid.value = shut; look2.value.set(Math.sin(t * 0.31) * 0.1, Math.sin(t * 0.17) * 0.05 + up * 0.18); }, dispose() { trash.forEach((x) => x.dispose()); } };
}
