import * as THREE from "three";
import { AnimeActor } from "../character/rig";
import { DEFAULT_CHARACTER } from "../character/spec";
import { buildRoom, FX } from "./room";

/** ألوان المشهد كلها: بنيّات وجمر وكهرمان، مع قليل من زرقة الليل. */
const PALETTE = ["0d0a14", "1a1320", "2a1b2a", "3d2430", "54303a", "6e3f3c", "8c5242", "a9694a", "c58457", "dda26b", "edc08a", "f8dfb0", "fff4d6", "63302c", "94452f", "c4603c", "e2702f", "f58f35", "ffc04f", "ffe58a", "141a33", "1f2a4d", "30426e", "4a6391", "7390b3", "a9c3cf", "1e4a52", "35737a", "5fa8a3", "9fd6c8", "26382c", "47603a", "7d8f4c", "e8b08c", "f9d2b4", "6b5272", "9a7a98"];
const LAB = "vec3 lab(vec3 c){float l=pow(max(dot(c,vec3(.4122215,.5363325,.0514460)),0.),.3333333),m=pow(max(dot(c,vec3(.2119035,.6806995,.1073970)),0.),.3333333),s=pow(max(dot(c,vec3(.0883025,.2817188,.6299787)),0.),.3333333);return vec3(.2104543*l+.7936178*m-.0040720*s,1.9779985*l-2.4285922*m+.4505937*s,.0259040*l+.7827718*m-.8086758*s);}vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(.4166667))-.055,step(.0031308,c));}vec3 soft(vec3 c){return mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c));}";
const QUAD = "void main(){gl_Position=vec4(position.xy,0.,1.);}";

/**
 * خط الرسم: المشهد بدقة منخفضة ← حدود من العمق والاتجاه ← أقرب لون من اللوحة ← تكبير بلا تنعيم.
 * الكاميرا متعامدة وموضعها مقرّب إلى شبكة البكسل، والكسر الباقي يُعاد عند التكبير، فتتحرك الصورة ككتلة واحدة ولا ترتجف.
 */
export class PixelStage {
  pixel = true; size = 3; ready: Promise<boolean>;
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); private room = buildRoom(); private actor: AnimeActor;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private col?: THREE.WebGLRenderTarget; private nrm?: THREE.WebGLRenderTarget; private art?: THREE.WebGLRenderTarget; private key = "";
  private normal = new THREE.MeshNormalMaterial(); private plain = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.5, 0.5, 1), side: THREE.DoubleSide }); private ink: THREE.ShaderMaterial; private blit: THREE.ShaderMaterial; private full: THREE.ShaderMaterial;
  private raf = 0; private last = 0; private t = 0; private held = 0; private pan = new THREE.Vector2(); private aim = new THREE.Vector2(); private box: HTMLElement; private ro: ResizeObserver; private off: (() => void)[] = []; private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(canvas: HTMLCanvasElement) {
    this.box = canvas.parentElement!; this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.toneMapping = THREE.NoToneMapping; this.gl.setPixelRatio(1);
    this.scene.background = new THREE.Color("#0d0a14"); this.scene.add(this.room.root); this.cam.layers.enable(FX); this.quad.frustumCulled = false;
    const S = this.room.seat; this.actor = new AnimeActor({ ...DEFAULT_CHARACTER, id: "pixel", model: "nana", look: {} }, "high"); this.actor.setPose("think", true); this.actor.setExpression("happy"); this.actor.group.position.set(S.x, S.y, S.z); this.actor.group.rotation.y = 0.32; this.scene.add(this.actor.group);
    this.actor.group.scale.setScalar(1.12); const dim = new THREE.Color(0.74, 0.62, 0.56);
    this.ready = this.actor.ready.then(() => { this.actor.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m) for (const z of Array.isArray(m) ? m : [m]) for (const c of [(z as THREE.MeshBasicMaterial).color, (z as unknown as { shadeColorFactor?: THREE.Color }).shadeColorFactor]) c?.multiply(dim); }); return true; }, () => false);
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: "out vec4 o;\n" + fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const pal = PALETTE.map((x) => new THREE.Color(`#${x}`));
    this.ink = mk(`uniform sampler2D c,d,n;uniform vec3 pal[${pal.length}];uniform vec2 grid;uniform float span;${LAB}
    float Z(ivec2 p){return texelFetch(d,clamp(p,ivec2(0),textureSize(d,0)-1),0).r*span;}vec3 N(ivec2 p){return texelFetch(n,clamp(p,ivec2(0),textureSize(n,0)-1),0).rgb*2.-1.;}
    float B(vec2 p){p=mod(p,4.);int i=int(p.x)+int(p.y)*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.-.5;}
    void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 q=soft(texelFetch(c,p,0).rgb);float z=Z(p),e=0.,h=0.;vec3 m=N(p);
     ivec2 D[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
     for(int i=0;i<4;i++){float a=Z(p+D[i]),b=Z(p-D[i]);e=max(e,(a-z)-1.6*max(z-b,0.));vec3 k=N(p+D[i]);float dz=a-z;if(dot(m-k,vec3(1.))>-.01&&dz>-.02)h+=(1.-dot(m,k))*step(abs(dz),.12);}
     float edge=smoothstep(.05,.09,e);if(edge<.5)q*=1.+.5*step(.18,h);q=mix(q,q*q*.35+vec3(.004,.002,.006),edge*.88);
     vec3 L=lab(q);L.x+=B(gl_FragCoord.xy+grid)*.036;float best=9.;vec3 r=pal[0];for(int i=0;i<${pal.length};i++){vec3 g=lab(pal[i])-L;g.yz*=1.35;float f=dot(g,g);if(f<best){best=f;r=pal[i];}}
     o=vec4(srgb(r),1.);}`, { c: { value: null }, d: { value: null }, n: { value: null }, pal: { value: pal }, grid: { value: new THREE.Vector2() }, span: { value: this.cam.far - this.cam.near } });
    this.blit = mk("uniform sampler2D a;uniform vec2 at;uniform float px;void main(){ivec2 p=ivec2(floor((floor(gl_FragCoord.xy)+at)/px));o=texelFetch(a,clamp(p,ivec2(0),textureSize(a,0)-1),0);}", { a: { value: null }, at: { value: new THREE.Vector2() }, px: { value: 4 } });
    this.full = mk(`uniform sampler2D a;${LAB}void main(){o=vec4(srgb(soft(texelFetch(a,ivec2(gl_FragCoord.xy),0).rgb)),1.);}`, { a: { value: null } });
    let grab: { x: number; y: number } | null = null; const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => { canvas.addEventListener(k, f); this.off.push(() => canvas.removeEventListener(k, f)); };
    on("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); }); on("pointerup", () => { grab = null; }); on("pointercancel", () => { grab = null; });
    on("pointermove", (e) => { if (!grab) return; const u = this.view().h / this.box.clientHeight; this.aim.x = THREE.MathUtils.clamp(this.aim.x - (e.clientX - grab.x) * u, -1.6, 1.6); this.aim.y = THREE.MathUtils.clamp(this.aim.y + (e.clientY - grab.y) * u, -0.9, 0.9); grab = { x: e.clientX, y: e.clientY }; });
    this.ro = new ResizeObserver(() => { this.key = ""; }); this.ro.observe(this.box); const loop = (n: number) => { this.raf = requestAnimationFrame(loop); this.frame(n); }; this.raf = requestAnimationFrame(loop);
  }
  /** ارتفاع ما تراه الكاميرا بالمتر؛ في الشاشة الطولية نقترب من المكتب والنار. */
  private view() { const a = this.box.clientWidth / Math.max(1, this.box.clientHeight), h = Math.max(3.95, Math.min(5.6, 5.6 / a)); return { a, h }; }
  private frame(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0); this.last = now; this.t += dt; this.held += dt;
    // في وضع البكسل تتحرك الرسوم 12 مرة في الثانية كما في الأنمي المرسوم باليد
    if (!this.pixel || this.held >= 1 / 12) { const T = this.pixel ? Math.floor(this.t * 12) / 12 : this.t; this.room.update(T); this.actor.update(Math.min(this.held, 0.1), T); this.held = 0; }
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.max(1, Math.round(this.box.clientWidth * dpr)), H = Math.max(1, Math.round(this.box.clientHeight * dpr)), px = this.pixel ? Math.max(1, Math.round(this.size * dpr)) : 1, pad = this.pixel ? 2 : 0, w = Math.ceil(W / px) + pad, h = Math.ceil(H / px) + pad, key = [W, H, px, this.pixel].join();
    if (key !== this.key) { this.key = key; this.gl.setSize(W, H, false); this.free(); const f = THREE.NearestFilter; this.col = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: f, magFilter: f, samples: this.pixel ? 0 : 4 }); if (this.pixel) { this.col.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.nrm = new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f }); this.art = new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f, depthBuffer: false }); } }
    const u = this.view().h / (H / px), c = this.cam; this.pan.lerp(this.aim, 1 - Math.exp(-dt * 6)); const dx = this.calm ? 0 : Math.sin(this.t * 0.16) * 0.16, dy = this.calm ? 0 : Math.sin(this.t * 0.11) * 0.05;
    c.left = (-w * u) / 2; c.right = -c.left; c.top = (h * u) / 2; c.bottom = -c.top; c.updateProjectionMatrix();
    const q = new THREE.Vector3(5.6, 4.3, 9.0); c.position.copy(q); c.lookAt(0, 0, 0); c.updateMatrixWorld(); const R = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1), mid = new THREE.Vector3(-0.2, 0.86, -0.3);
    const X = (mid.dot(R) + this.pan.x + dx) / u, Y = (mid.dot(U) + this.pan.y + dy) / u, ix = this.pixel ? Math.floor(X) : X, iy = this.pixel ? Math.floor(Y) : Y; c.position.addScaledVector(R, ix * u).addScaledVector(U, iy * u); c.updateMatrixWorld();
    const g = this.gl, pass = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { this.quad.material = m; g.setRenderTarget(to); g.render(this.quad, this.flat); };
    this.actor.group.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const z of Array.isArray(m) ? m : [m]) if ((z as { isOutline?: boolean }).isOutline || z.side === THREE.BackSide) z.visible = !this.pixel; });
    this.room.dots(this.pixel ? 1 : 2.4 * dpr, !this.pixel); g.setRenderTarget(this.col!); g.render(this.scene, c); if (!this.pixel) { this.full.uniforms.a.value = this.col!.texture; pass(this.full, null); return; }
    // الشخصية في لوحة الاتجاهات قطعة واحدة: يبقى خطها الخارجي، ولا تُخدش ملامح وجهها
    const back: [THREE.Mesh, THREE.Material | THREE.Material[]][] = []; const bg = this.scene.background; this.room.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { back.push([m, m.material]); m.material = this.normal; } }); this.actor.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { back.push([m, m.material]); m.material = this.plain; } });
    this.scene.background = null; c.layers.set(0); g.shadowMap.autoUpdate = false; g.setClearColor("#000", 1); g.setRenderTarget(this.nrm!); g.render(this.scene, c); g.shadowMap.autoUpdate = true; c.layers.enable(FX); this.scene.background = bg; back.forEach(([m, x]) => { m.material = x; });
    const k = this.ink.uniforms; k.c.value = this.col!.texture; k.d.value = this.col!.depthTexture; k.n.value = this.nrm!.texture; k.grid.value.set(((ix % 4) + 4) % 4, ((iy % 4) + 4) % 4); pass(this.ink, this.art!);
    const b = this.blit.uniforms; b.a.value = this.art!.texture; b.px.value = px; b.at.value.set(Math.round((X - ix) * px + (w * px - W) / 2), Math.round((Y - iy) * px + (h * px - H) / 2)); pass(this.blit, null);
  }
  private free() { for (const x of [this.col, this.nrm, this.art]) { x?.depthTexture?.dispose(); x?.dispose(); } this.col = this.nrm = this.art = undefined; }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.off.forEach((f) => f()); this.free(); this.actor.dispose(); this.room.dispose(); [this.ink, this.blit, this.full, this.normal, this.plain, this.quad.geometry].forEach((x) => x.dispose()); this.gl.dispose(); }
}
