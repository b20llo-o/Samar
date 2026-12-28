import * as THREE from "three";
/** لوحة الغرفة: بنيّات وجمر وكهرمان، مع قليل من زرقة الليل وخضرة النبات. */
export const WARM = ["0d0a14", "1a1320", "2a1b2a", "3d2430", "54303a", "6e3f3c", "8c5242", "a9694a", "c58457", "dda26b", "edc08a", "f8dfb0", "fff4d6", "63302c", "94452f", "c4603c", "e2702f", "f58f35", "ffc04f", "ffe58a", "141a33", "1f2a4d", "30426e", "4a6391", "7390b3", "a9c3cf", "1e4a52", "35737a", "5fa8a3", "9fd6c8", "1c2a24", "2f4531", "47603a", "64803f", "8a9c50", "b3b86a", "e8b08c", "f9d2b4", "4a2d5c", "744a86", "a07aa8", "8c2a34", "b83f38", "b07a2c", "d99a36", "2c4a8c"];
/** لوحة العالم: ثمانية سلالم لونية تنتقل ظلالها نحو البنفسجي وأضواؤها نحو الدفء، فتخدم الليل والنهار والفصول كلها. */
export const WORLD = ["0b0912", "17131f", "272132", "3d3548", "5a5063", "7d7282", "a499a3", "cbc0c2", "ebe3dc", "fffaf0", "2a171f", "472730", "6b3a37", "935441", "b77654", "d59d6d", "ecc391", "fae2ba", "5a1f30", "8a2f3a", "ba4a40", "dc6e50", "f29a78", "d9601f", "f58f35", "ffc04f", "ffe58a", "14241f", "20392c", "315337", "4b7341", "709348", "9bb45b", "c8d384", "12333a", "1d5156", "327777", "57a096", "8fcbb3", "0f1430", "19234c", "293a72", "3d5796", "597bba", "80a5d6", "afcdea", "d9ebf6", "39245a", "5a3b80", "8460ad", "b08bd0", "d8b8e4", "9c3d66", "d1678c", "ee9db2", "f9cbd6", "ffe9d6", "f7cdb0", "e4ab8a", "c48469"];
/** المملكة تمر بالغروب والشفق، فتحتاج إلى درجات بنفسجية ووردية بين النهار والليل. */
export const DUSK = [...WORLD, "4a2a5a", "6e3f72", "8f5583", "b5708f", "d6919a", "a8607a", "6a5296", "f0b08a", "2c1c44", "7b6bb0"];
const { cbrt } = Math;
const lab = (c: THREE.Color) => { const l = cbrt(0.4122215 * c.r + 0.5363325 * c.g + 0.051446 * c.b), m = cbrt(0.2119035 * c.r + 0.6806995 * c.g + 0.107397 * c.b), s = cbrt(0.0883025 * c.r + 0.2817188 * c.g + 0.6299787 * c.b); return new THREE.Vector3(0.2104543 * l + 0.7936178 * m - 0.004072 * s, 1.9779985 * l - 2.4285922 * m + 0.4505937 * s, 0.025904 * l + 0.7827718 * m - 0.8086758 * s); };
const QUAD = "void main(){gl_Position=vec4(position.xy,0.,1.);}";
const TONE = "vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(.4166667))-.055,step(.0031308,c));}vec3 soft(vec3 c){return mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c));}";
/** أقرب لون من اللوحة لكل بكسل في صورة صغيرة؛ للصور المصغرة والبطاقات التي تُرسم خارج العالم. */
export function toPalette(d: ImageData, palette = WORLD) {
  const cs = palette.map((x) => { const v = parseInt(x, 16); return [v >> 16, (v >> 8) & 255, v & 255]; }), ls = palette.map((x) => lab(new THREE.Color(`#${x}`))), c = new THREE.Color(), { data: a, width: w, height: h } = d, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 110, edge = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && ((x > 0 && !solid(x - 1, y)) || (x < w - 1 && !solid(x + 1, y)) || (y > 0 && !solid(x, y - 1)))) edge[y * w + x] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (a[i + 3] <= 110) { a[i + 3] = 0; continue; } const k = 255 / a[i + 3] > 1.6 ? 1.2 : 1; c.setRGB(Math.min(1, (a[i] / 255) * k), Math.min(1, (a[i + 1] / 255) * k), Math.min(1, (a[i + 2] / 255) * k), THREE.SRGBColorSpace); const e = edge[y * w + x]; if (e) c.multiplyScalar(0.2); const L = lab(c); L.x += ((B[(x % 4) + (y % 4) * 4] + 0.5) / 16 - 0.5) * (e ? 0 : 0.026); let best = 9, n = 0; for (let j = 0; j < ls.length; j++) { const f = (ls[j].x - L.x) ** 2 + ((ls[j].y - L.y) * 1.35) ** 2 + ((ls[j].z - L.z) * 1.35) ** 2; if (f < best) { best = f; n = j; } } a[i] = cs[n][0]; a[i + 1] = cs[n][1]; a[i + 2] = cs[n][2]; a[i + 3] = 255; }
}
export type Look = { px: number; ox?: number; oy?: number; gx?: number; gy?: number; pad?: number; normals?: (draw: () => void) => void };
const SS = 2; // كل بكسل متوسط أربع عينات، فتبقى الوجوه وكعوب الكتب نظيفة
/**
 * خط الرسم المشترك لكل مشاهد سَمَر: المشهد بدقة منخفضة ← حدود من العمق ← أقرب لون من اللوحة ← تكبير بلا تنعيم.
 * يعمل بالكاميرا المتعامدة وبالمنظور؛ وفي المنظور يكبر حد الفصل مع البعد فلا تمتلئ الأشجار البعيدة بالخطوط.
 */
export class PixelPipe {
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private key = "";
  private col?: THREE.WebGLRenderTarget; private nrm?: THREE.WebGLRenderTarget; private art?: THREE.WebGLRenderTarget; private ink: THREE.ShaderMaterial; private blit: THREE.ShaderMaterial; private blank = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  constructor(palette: string[]) {
    this.quad.frustumCulled = false; this.blank.needsUpdate = true; const n = palette.length, cs = palette.map((x) => new THREE.Color(`#${x}`)), labs = cs.map(lab), out = palette.map((x) => { const v = parseInt(x, 16); return new THREE.Vector3((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255); });
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: "precision highp float;out vec4 o;\n" + fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    this.ink = mk(`uniform highp sampler2D c,d,n;uniform vec3 pl[${n}],pc[${n}];uniform vec2 grid,nf,far;uniform float persp,texel,useN,vig,dith;${TONE}
    vec3 lab(vec3 c){float l=pow(max(dot(c,vec3(.4122215,.5363325,.0514460)),0.),.3333333),m=pow(max(dot(c,vec3(.2119035,.6806995,.1073970)),0.),.3333333),s=pow(max(dot(c,vec3(.0883025,.2817188,.6299787)),0.),.3333333);return vec3(.2104543*l+.7936178*m-.0040720*s,1.9779985*l-2.4285922*m+.4505937*s,.0259040*l+.7827718*m-.8086758*s);}
    ivec2 S;float lin(float q){return persp>.5?nf.x*nf.y/(nf.y-q*(nf.y-nf.x)):nf.x+q*(nf.y-nf.x);}
    float Z(ivec2 p){p=clamp(p,ivec2(0),S-1)*${SS};float m=1.;for(int y=0;y<${SS};y++)for(int x=0;x<${SS};x++)m=min(m,texelFetch(d,p+ivec2(x,y),0).r);return lin(m);}
    vec3 N(ivec2 p){return texelFetch(n,clamp(p,ivec2(0),S-1),0).rgb*2.-1.;}
    float B(vec2 p){p=mod(p,4.);int i=int(p.x)+int(p.y)*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.-.5;}
    void main(){S=textureSize(c,0)/${SS};ivec2 p=ivec2(gl_FragCoord.xy);vec3 q=vec3(0.);float al=0.;for(int y=0;y<${SS};y++)for(int x=0;x<${SS};x++){vec4 s=texelFetch(c,p*${SS}+ivec2(x,y),0);q+=soft(max(s.rgb,0.));al+=min(s.a,1.);}if(al<${SS * SS / 2}.-.01){o=vec4(0.);return;}q/=al;
     float z=Z(p),e=0.,h=0.,th=persp>.5?max(.04,3.6*texel*z):.05;ivec2 D[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));vec3 m=useN>.5?N(p):vec3(0.);
     for(int i=0;i<4;i++){float a=Z(p+D[i]),b=Z(p-D[i]);e=max(e,(a-z)-1.6*max(z-b,0.));if(useN>.5){vec3 k=N(p+D[i]);float dz=a-z;if(dot(m-k,vec3(1.))>-.01&&dz>-.02)h+=(1.-dot(m,k))*step(abs(dz),.12);}}
     if(useN<.5){for(int i=0;i<4;i+=2){float a=Z(p+D[i])-z,b=Z(p+D[i+1])-z;if(max(abs(a),abs(b))<th)h=max(h,(a+b)/(texel*z));}h=smoothstep(.55,1.1,h)*.2*step(z,9.);}
     float edge=smoothstep(1.,1.8,e/th)*(persp>.5?smoothstep(far.x,far.y,z):1.);edge*=1.-smoothstep(.74,.82,q.r);if(edge<.5)q*=1.+(useN>.5?.5*step(.18,h):h);q=mix(q,q*q*.35+vec3(.004,.002,.006),edge*(persp>.5?.8:.88));
     vec2 v=gl_FragCoord.xy/vec2(S)-.5;q*=1.-vig*smoothstep(.25,.85,length(v));
     vec3 L=lab(q);L.x+=B(gl_FragCoord.xy+grid)*dith;float best=9.;vec3 r=pc[0];for(int i=0;i<${n};i++){vec3 g=pl[i]-L;g.yz*=1.35;float f=dot(g,g);if(f<best){best=f;r=pc[i];}}o=vec4(r,1.);}`, { c: { value: null }, d: { value: null }, n: { value: this.blank }, pl: { value: labs }, pc: { value: out }, grid: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, persp: { value: 0 }, texel: { value: 0 }, useN: { value: 0 }, vig: { value: 0 }, dith: { value: 0.026 }, far: { value: new THREE.Vector2(26, 9) } });
    this.blit = mk("uniform sampler2D a;uniform vec2 at;uniform float px;void main(){ivec2 p=ivec2(floor((floor(gl_FragCoord.xy)+at)/px));o=texelFetch(a,clamp(p,ivec2(0),textureSize(a,0)-1),0);}", { a: { value: null }, at: { value: new THREE.Vector2() }, px: { value: 4 } });
  }
  /** أبعد مسافة تُرسم عندها حدود الأشياء. */
  reach(end: number, full: number) { this.ink.uniforms.far.value.set(end, full); }
  /** حبيبات المزج بين لونين متجاورين؛ أقل = مساحات أنظف. */
  dither(k: number) { this.ink.uniforms.dith.value = k; }
  vignette(k: number) { this.ink.uniforms.vig.value = k; }
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.OrthographicCamera | THREE.PerspectiveCamera, W: number, H: number, o: Look) {
    const { px, pad = 0 } = o, w = Math.ceil(W / px) + pad, h = Math.ceil(H / px) + pad, key = [w, h, !!o.normals].join(), f = THREE.NearestFilter;
    if (key !== this.key) { this.free(); this.key = key; this.col = new THREE.WebGLRenderTarget(w * SS, h * SS, { type: THREE.HalfFloatType, minFilter: f, magFilter: f, depthTexture: new THREE.DepthTexture(w * SS, h * SS, THREE.UnsignedIntType) }); this.art = new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f, depthBuffer: false }); if (o.normals) this.nrm = new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f }); }
    const persp = (cam as THREE.PerspectiveCamera).isPerspectiveCamera, k = this.ink.uniforms, pass = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { this.quad.material = m; gl.setRenderTarget(to); gl.render(this.quad, this.flat); };
    // اللوحة أكبر من الشاشة بكسر بكسل؛ تُوسَّع زاوية الرؤية بالقدر نفسه فلا تتمدد الصورة
    let fov = 0, asp = 0; if (persp) { const c = cam as THREE.PerspectiveCamera; fov = c.fov; asp = c.aspect; c.fov = THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(fov) / 2) * h * px) / H)); c.aspect = w / h; c.updateProjectionMatrix(); k.texel.value = (2 * Math.tan(THREE.MathUtils.degToRad(c.fov) / 2)) / h; }
    gl.setRenderTarget(this.col!); gl.render(scene, cam); if (o.normals) o.normals(() => { gl.setRenderTarget(this.nrm!); gl.render(scene, cam); });
    if (persp) { const c = cam as THREE.PerspectiveCamera; c.fov = fov; c.aspect = asp; c.updateProjectionMatrix(); }
    k.c.value = this.col!.texture; k.d.value = this.col!.depthTexture; k.n.value = this.nrm?.texture ?? this.blank; k.useN.value = o.normals ? 1 : 0; k.persp.value = persp ? 1 : 0; k.nf.value.set(cam.near, cam.far); k.grid.value.set(o.gx ?? 0, o.gy ?? 0); pass(this.ink, this.art!);
    const b = this.blit.uniforms; b.a.value = this.art!.texture; b.px.value = px; b.at.value.set(o.ox ?? Math.floor((w * px - W) / 2), o.oy ?? Math.floor((h * px - H) / 2)); pass(this.blit, null);
  }
  private free() { for (const x of [this.col, this.nrm, this.art]) { x?.depthTexture?.dispose(); x?.dispose(); } this.col = this.nrm = this.art = undefined; this.key = ""; }
  dispose() { this.free(); [this.ink, this.blit, this.blank, this.quad.geometry].forEach((x) => x.dispose()); }
}
/** خطوط MToon السوداء تُرسم للعرض العادي فقط؛ في البكسل يرسم الخط من العمق. */
export const outlines = (root: THREE.Object3D, on: boolean) => root.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const z of Array.isArray(m) ? m : [m]) if ((z as { isOutlineMaterial?: boolean; isOutline?: boolean }).isOutline) z.visible = on; });
