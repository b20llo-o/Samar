/**
 * ما يتغير مع وقت الدراسة وما يستجيب للمس: وقود النار، والمطر والريح والبرق، ونوم الهرة، وانتباه الشخصية.
 * كائن واحد تقرأ منه كل المشاهد، فالرعد الذي يضيء النافذة هو نفسه الذي يرفع رأس الهرة.
 */
export type Sky = "auto" | "calm" | "rain" | "storm";
export type Act = "fire" | "cat" | "rain" | "me" | "lamp";
const { min, max, sin, exp } = Math, clamp = (x: number) => min(1, max(0, x)), go = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - exp(-k * dt));
/** ريح ناعمة تهب ثم تهدأ. */
const gusts = (t: number) => clamp(0.5 + 0.5 * sin(t * 0.21) + 0.35 * sin(t * 0.53 + 2) - 0.25);
export class Life {
  /** تقدم الجلسة من 0 إلى 1: كلما زاد خفتت النار وغفت الهرة واقترب الفجر. */
  progress = 0;
  fuel = 0.85; heat = 0.85; spark = 0; lean = 0; rain = 0.55; wind = 0.3; flash = 0; dawn = 0;
  sleep = 0; alert = 0; purr = 0; glance = 0; smile = 0; lamp = 1; lampOn = true;
  /** يُضبط من طقس المكان. auto: مطر الغرفة يشتد ويهدأ وحده. */
  sky: Sky = "auto"; pick: Sky | null = null;
  private t = 0; private quiet = 0; private bolt = 9; private hit = 99; private boom = false; private until = 0;
  onAct: ((a: Act) => void) | null = null;
  act(a: Act) {
    if (a === "fire") { this.fuel = min(1, this.fuel + 0.45); this.spark = 1; this.alert = max(this.alert, 0.45); this.quiet = min(this.quiet, 45); }
    else if (a === "cat") { this.purr = 1; this.quiet = 0; }
    else if (a === "rain") { const now = this.pick ?? (this.rain > 0.72 ? "storm" : this.rain < 0.3 ? "calm" : "rain"); this.pick = now === "calm" ? "rain" : now === "rain" ? "storm" : "calm"; this.until = this.t + 240; if (this.pick === "storm") this.bolt = this.t + 2.5; }
    else if (a === "me") { this.smile = 1; } else this.lampOn = !this.lampOn;
    this.onAct?.(a);
  }
  /** بداية جلسة أو نهايتها: تُزاد النار حطبًا. */
  kindle() { this.fuel = 1; this.spark = 1; }
  /** قفزة إلى لحظة من الجلسة، يستعملها شريط الوقت. */
  jump(p: number) { this.progress = p; this.fuel = max(0.16, 0.95 - p * 0.85); this.quiet = p * 420; this.alert = this.purr = 0; }
  private last = 0;
  /** تستدعيه كل لوحة في كل إطار؛ ولا يمضي الوقت إلا مرة واحدة. */
  tick(sky: Sky) { const n = performance.now(); this.sky = sky; if (n - this.last < 4) return; if (this.last) this.step((n - this.last) / 1000); this.last = n; }
  step(dt: number) {
    dt = min(dt, 0.25); const t = (this.t += dt), p = this.progress;
    this.fuel = max(0.14, this.fuel - dt / 900); this.heat = go(this.heat, this.fuel, 0.8, dt); this.spark = max(0, this.spark - dt / 1.6);
    if (this.pick && t > this.until) this.pick = null; const s = this.pick ?? this.sky, wave = 0.5 + 0.38 * sin(t * 0.027 + 0.4) + 0.12 * sin(t * 0.11);
    this.rain = go(this.rain, s === "calm" ? 0 : s === "storm" ? 1 : s === "rain" ? 0.5 + wave * 0.2 : 0.22 + wave * 0.7, 0.45, dt); this.wind = go(this.wind, gusts(t) * (0.25 + this.rain * 0.75), 1.4, dt);
    this.lean = this.wind * (0.55 * sin(t * 1.7) + 0.35 * sin(t * 4.1 + 1)); this.dawn = clamp((p - 0.68) / 0.32);
    // برق ثم رعد بعد لحظة، فتنتبه له الهرة والشخصية
    if (s !== "calm" && this.rain > 0.74 && t > this.bolt) { this.bolt = t + 13 + ((t * 7.3) % 17); this.hit = 0; this.boom = false; } this.hit += dt; this.flash = this.hit < 0.09 ? 1 : this.hit < 0.17 ? 0.25 : this.hit < 0.26 ? 0.85 : max(0, 0.85 - (this.hit - 0.26) * 2.6);
    if (!this.boom && this.hit > 0.9) { this.boom = true; if (this.hit < 2) { this.alert = 1; this.glance = 1; this.quiet = 0; } }
    this.quiet += dt; const nap = this.purr > 0.02 ? 0 : clamp((this.quiet - 70) / 25); this.sleep = go(this.sleep, nap, nap > this.sleep ? 0.35 : 1.6, dt);
    this.alert = max(0, this.alert - dt / 4.5); this.purr = max(0, this.purr - dt / 7); this.glance = max(0, this.glance - dt / 3.6); this.smile = max(0, this.smile - dt / 4.5); this.lamp = go(this.lamp, Number(this.lampOn), 9, dt);
  }
}
/** حياة العالم المشتركة بين كل اللوحات في الموقع. */
export const life = new Life();
