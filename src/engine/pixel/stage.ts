import * as THREE from "three";
import { AnimeActor } from "../character/rig";
import { DEFAULT_CHARACTER } from "../character/spec";
import { life, type Act } from "./life";
import { PixelPipe, WARM } from "./pipe";
import { buildRoom, FX } from "./room";
import type { Expression } from "../character/face";
import type { Pose } from "../character/poses";

/** ما تفعله أثناء الدراسة: كتابة طويلة، ثم تفكير وقراءة ورشفة. */
const ROUTINE: [Pose, number][] = [["think", 16], ["write", 44], ["read", 30], ["write", 36], ["drink", 11], ["read", 34], ["think", 12], ["write", 40], ["listen", 9]];

const TONE = "vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(.4166667))-.055,step(.0031308,c));}vec3 soft(vec3 c){return mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c));}";
const QUAD = "void main(){gl_Position=vec4(position.xy,0.,1.);}";

/**
 * غرفة الدراسة الليلية بعرضيها: البكسل والعادي.
 * الكاميرا متعامدة وموضعها مقرّب إلى شبكة البكسل، والكسر الباقي يُعاد عند التكبير، فتتحرك الصورة ككتلة واحدة ولا ترتجف.
 */
export class PixelStage {
  /** حياة الغرفة: يقرؤها شريط الوقت والأزرار. */
  life = life;
  pixel = true; size = 3; ready: Promise<boolean>;
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); private room = buildRoom(life); private pipe = new PixelPipe(WARM); private actor: AnimeActor;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private col?: THREE.WebGLRenderTarget; private key = "";
  private normal = new THREE.MeshNormalMaterial(); private plain = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.5, 0.5, 1), side: THREE.DoubleSide }); private full: THREE.ShaderMaterial;
  private raf = 0; private last = 0; private t = 0; private held = 0; private pan = new THREE.Vector2(); private aim = new THREE.Vector2(); private box: HTMLElement; private ro: ResizeObserver; private off: (() => void)[] = []; private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(canvas: HTMLCanvasElement) {
    this.box = canvas.parentElement!; this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.toneMapping = THREE.NoToneMapping; this.gl.setPixelRatio(1);
    this.scene.background = new THREE.Color("#0d0a14"); this.scene.add(this.room.root); this.cam.layers.enable(FX); this.quad.frustumCulled = false;
    const S = this.room.seat; this.actor = new AnimeActor({ ...DEFAULT_CHARACTER, id: "pixel", model: "nana", look: {} }, "high"); this.actor.setPose("think", true); this.actor.setExpression("happy"); this.actor.group.position.set(S.x, S.y, S.z); this.actor.group.rotation.y = 0.32; this.scene.add(this.actor.group);
    this.actor.group.scale.setScalar(1.12); const dim = new THREE.Color(0.74, 0.62, 0.56);
    this.ready = this.actor.ready.then(() => { this.actor.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m) for (const z of Array.isArray(m) ? m : [m]) for (const c of [(z as THREE.MeshBasicMaterial).color, (z as unknown as { shadeColorFactor?: THREE.Color }).shadeColorFactor]) c?.multiply(dim); }); return true; }, () => false);
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: "out vec4 o;\n" + fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.full = mk(`uniform sampler2D a;${TONE}void main(){o=vec4(srgb(soft(texelFetch(a,ivec2(gl_FragCoord.xy),0).rgb)),1.);}`, { a: { value: null } });
    let grab: { x: number; y: number } | null = null, went = 0; const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => { canvas.addEventListener(k, f); this.off.push(() => canvas.removeEventListener(k, f)); };
    on("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY }; went = 0; canvas.setPointerCapture(e.pointerId); }); on("pointerup", (e) => { grab = null; if (went < 8) { const a = this.at(e.offsetX, e.offsetY); if (a) life.act(a); } }); on("pointercancel", () => { grab = null; });
    on("pointermove", (e) => { if (!grab) { canvas.style.cursor = this.at(e.offsetX, e.offsetY) ? "pointer" : ""; return; } went += Math.abs(e.clientX - grab.x) + Math.abs(e.clientY - grab.y); const u = this.view().h / this.box.clientHeight; this.aim.x = THREE.MathUtils.clamp(this.aim.x - (e.clientX - grab.x) * u, -1.6, 1.6); this.aim.y = THREE.MathUtils.clamp(this.aim.y + (e.clientY - grab.y) * u, -0.9, 0.9); grab = { x: e.clientX, y: e.clientY }; });
    this.ro = new ResizeObserver(() => { this.key = ""; }); this.ro.observe(this.box); const loop = (n: number) => { this.raf = requestAnimationFrame(loop); this.frame(n); }; this.raf = requestAnimationFrame(loop);
  }
  /** ما تحت الإصبع: أقرب شيء قابل للمس، مع هامش يناسب الشاشات الصغيرة. */
  private at(x: number, y: number): Act | null { let best: Act | null = null, near = 1; const h = this.box.clientHeight, w = this.box.clientWidth, u = this.view().h / h, v = new THREE.Vector3(); for (const [id, p, r] of this.room.spots) { v.set(...p).project(this.cam); const d = Math.hypot(((v.x + 1) / 2) * w - x, ((1 - v.y) / 2) * h - y) / Math.max(24, r / u); if (d < near) { near = d; best = id; } } return best; }
  /** تنتقل بين أعمالها، وتلتفت إلى النافذة عند الرعد، وتبتسم لك حين تلمسها. */
  private live() {
    const a = this.actor, total = ROUTINE.reduce((n, x) => n + x[1], 0); let k = this.t % total, pose: Pose = "write"; for (const [p, n] of ROUTINE) { if (k < n) { pose = p; break; } k -= n; }
    let ex: Expression = pose === "write" || pose === "read" ? "focus" : "happy"; a.lookTarget = null; if (life.smile > 0.1) { pose = "listen"; ex = "laugh"; a.lookTarget = this.eye; } else if (life.glance > 0.1) { pose = "listen"; ex = "surprised"; a.lookTarget = this.pane; }
    if (a.pose !== pose) a.setPose(pose); if (a.expression !== ex) a.setExpression(ex);
  }
  private eye = new THREE.Vector3(2.4, 2.2, 5); private pane = new THREE.Vector3(1.9, 2.3, -1.3);
  /** ارتفاع ما تراه الكاميرا بالمتر؛ في الشاشة الطولية نقترب من المكتب والنار. */
  private view() { const a = this.box.clientWidth / Math.max(1, this.box.clientHeight), h = Math.max(3.95, Math.min(5.6, 5.6 / a)); return { a, h }; }
  private frame(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0); this.last = now; this.t += dt; this.held += dt;
    // في وضع البكسل تتحرك الرسوم 12 مرة في الثانية كما في الأنمي المرسوم باليد
    if (!this.pixel || this.held >= 1 / 12) { const T = this.pixel ? Math.floor(this.t * 12) / 12 : this.t; this.live(); this.room.update(T, Math.min(this.held, 0.25)); this.actor.update(Math.min(this.held, 0.1), T); this.held = 0; }
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.max(1, Math.round(this.box.clientWidth * dpr)), H = Math.max(1, Math.round(this.box.clientHeight * dpr)), px = this.pixel ? Math.max(1, Math.round(this.size * dpr)) : 1, pad = this.pixel ? 2 : 0, w = Math.ceil(W / px) + pad, h = Math.ceil(H / px) + pad, key = [W, H, px, this.pixel].join();
    if (key !== this.key) { this.key = key; this.gl.setSize(W, H, false); this.free(); const f = THREE.NearestFilter; if (!this.pixel) this.col = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: f, magFilter: f, samples: 4 }); }
    const u = this.view().h / (H / px), c = this.cam; this.pan.lerp(this.aim, 1 - Math.exp(-dt * 6)); const dx = this.calm ? 0 : Math.sin(this.t * 0.16) * 0.16, dy = this.calm ? 0 : Math.sin(this.t * 0.11) * 0.05;
    c.left = (-w * u) / 2; c.right = -c.left; c.top = (h * u) / 2; c.bottom = -c.top; c.updateProjectionMatrix();
    const q = new THREE.Vector3(5.6, 4.3, 9.0); c.position.copy(q); c.lookAt(0, 0, 0); c.updateMatrixWorld(); const R = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1), mid = new THREE.Vector3(-0.15, 0.74, -0.3);
    const X = (mid.dot(R) + this.pan.x + dx) / u, Y = (mid.dot(U) + this.pan.y + dy) / u, ix = this.pixel ? Math.floor(X) : X, iy = this.pixel ? Math.floor(Y) : Y; c.position.addScaledVector(R, ix * u).addScaledVector(U, iy * u); c.updateMatrixWorld();
    const g = this.gl, pass = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { this.quad.material = m; g.setRenderTarget(to); g.render(this.quad, this.flat); };
    this.actor.group.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const z of Array.isArray(m) ? m : [m]) if ((z as { isOutline?: boolean }).isOutline || z.side === THREE.BackSide) z.visible = !this.pixel; });
    this.room.dots(this.pixel ? 2 : 2.4 * dpr, !this.pixel); if (!this.pixel) { g.setRenderTarget(this.col!); g.render(this.scene, c); this.full.uniforms.a.value = this.col!.texture; pass(this.full, null); return; }
    // الشخصية في لوحة الاتجاهات قطعة واحدة: يبقى خطها الخارجي، ولا تُخدش ملامح وجهها
    const normals = (draw: () => void) => { const back: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], bg = this.scene.background, swap = (r: THREE.Object3D, to: THREE.Material) => r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { back.push([m, m.material]); m.material = m.userData.flat ? this.plain : to; } }); swap(this.room.root, this.normal); swap(this.actor.group, this.plain); this.scene.background = null; c.layers.set(0); g.shadowMap.autoUpdate = false; g.setClearColor("#000", 1); draw(); g.shadowMap.autoUpdate = true; c.layers.enable(FX); this.scene.background = bg; back.forEach(([m, x]) => { m.material = x; }); };
    this.pipe.render(g, this.scene, c, W, H, { px, pad, normals, gx: ((ix % 4) + 4) % 4, gy: ((iy % 4) + 4) % 4, ox: Math.round((X - ix) * px + (w * px - W) / 2), oy: Math.round((Y - iy) * px + (h * px - H) / 2) });
  }
  private free() { this.col?.dispose(); this.col = undefined; }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.off.forEach((f) => f()); this.free(); this.actor.dispose(); this.room.dispose(); [this.pipe, this.full, this.normal, this.plain, this.quad.geometry].forEach((x) => x.dispose()); this.gl.dispose(); }
}
