import { DEFAULT_RECIPE, type Recipe } from "@/lib/creations";
import { SOUNDS, type Mix, type SoundId } from "./catalog";

/** محرك صوت توليدي: كل صوت يُصنع في المتصفح، فلا ملفات ولا حقوق تسجيل، ولا يتكرر المقطع نفسه أبدًا. */
type Voice = { out: GainNode; panner: PannerNode; stop: () => void };
type Ctx = AudioContext;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

class SoundEngine {
  ctx?: Ctx; private master!: GainNode; private dry!: GainNode; private wet!: GainNode; private conv!: ConvolverNode; private outside!: BiquadFilterNode; private outGain!: GainNode; private inside!: GainNode;
  private voices = new Map<SoundId, Voice>(); private noise: Record<string, AudioBuffer> = {};
  private mix: Mix = {}; playing = false; private vol = 0.8; private windowOpen = false; private room = 0.25;
  private positions = new Map<SoundId, [number, number, number]>();
  analyser?: AnalyserNode;
  private recipe: Recipe = DEFAULT_RECIPE; private file?: AudioBuffer;
  /** صوت المستخدم: وصفة توليد، أو ملف صوتي من جهازه. */
  async setRecipe(r: Recipe, file?: ArrayBuffer) { this.recipe = r; this.file = undefined; if (file) { this.init(); this.file = await this.ctx!.decodeAudioData(file); } const v = this.voices.get("custom"); if (v && this.ctx) { v.stop(); this.voices.delete("custom"); if (this.playing) this.apply(); } }
  private subs = new Set<() => void>();
  subscribe = (f: () => void) => { this.subs.add(f); return () => void this.subs.delete(f); };
  isPlaying = () => this.playing;

  private init() {
    if (this.ctx) return;
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain(); this.master.gain.value = 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.analyser = c.createAnalyser(); this.analyser.fftSize = 256;
    this.master.connect(comp).connect(this.analyser).connect(c.destination);
    this.dry = c.createGain(); this.wet = c.createGain(); this.conv = c.createConvolver();
    this.inside = c.createGain(); this.outside = c.createBiquadFilter(); this.outside.type = "lowpass"; this.outGain = c.createGain();
    this.outside.connect(this.outGain).connect(this.inside);
    this.inside.connect(this.dry).connect(this.master); this.inside.connect(this.conv).connect(this.wet).connect(this.master);
    for (const k of ["white", "pink", "brown"]) {
      const len = c.sampleRate * 6, b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let br = 0, p0 = 0, p1 = 0, p2 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (k === "white") d[i] = w * 0.6; else if (k === "brown") { br = (br + 0.02 * w) / 1.02; d[i] = br * 3.2; } else { p0 = 0.99765 * p0 + w * 0.099; p1 = 0.963 * p1 + w * 0.2965; p2 = 0.57 * p2 + w * 1.0527; d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.16; } } for (let i = 0; i < 2000; i++) { const t = i / 2000; d[i] = d[i] * t + d[len - 2000 + i] * (1 - t); } }
      this.noise[k] = b;
    }
    this.setRoom(this.room); this.setWindow(this.windowOpen);
  }
  /** صدى الغرفة: 0 خارج مفتوح، 1 قاعة ضخمة. */
  setRoom(size: number) {
    this.room = size; const c = this.ctx; if (!c) return;
    const sec = 0.25 + size * 3.6, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.7 - t * 0.5); d[i] = lp * (1 - t) ** 3; } }
    this.conv.buffer = b; this.wet.gain.setTargetAtTime(0.05 + size * 0.4, c.currentTime, 0.4);
  }
  /** إغلاق النافذة يكتم أصوات الخارج فعليًا بمرشح ترددات منخفضة. */
  setWindow(open: boolean, isOutside = false) {
    this.windowOpen = open || isOutside; const c = this.ctx; if (!c) return;
    this.outside.frequency.setTargetAtTime(this.windowOpen ? 18000 : 620, c.currentTime, 0.35); this.outGain.gain.setTargetAtTime(this.windowOpen ? 1 : 0.62, c.currentTime, 0.35);
  }
  setPosition(id: SoundId, p: [number, number, number]) { this.positions.set(id, p); const v = this.voices.get(id), c = this.ctx; if (v && c) { v.panner.positionX.setTargetAtTime(p[0], c.currentTime, 0.1); v.panner.positionY.setTargetAtTime(p[1], c.currentTime, 0.1); v.panner.positionZ.setTargetAtTime(p[2], c.currentTime, 0.1); } }
  getPosition(id: SoundId) { return this.positions.get(id) ?? SOUNDS.find((s) => s.id === id)!.pos; }
  setListener(p: { x: number; y: number; z: number }, f: { x: number; y: number; z: number }) {
    const l = this.ctx?.listener; if (!l) return; const t = this.ctx!.currentTime;
    if (l.positionX) { l.positionX.setTargetAtTime(p.x, t, 0.05); l.positionY.setTargetAtTime(p.y, t, 0.05); l.positionZ.setTargetAtTime(p.z, t, 0.05); l.forwardX.setTargetAtTime(f.x, t, 0.05); l.forwardY.setTargetAtTime(f.y, t, 0.05); l.forwardZ.setTargetAtTime(f.z, t, 0.05); }
  }
  async play() { this.init(); await this.ctx!.resume(); this.playing = true; this.master.gain.setTargetAtTime(this.vol, this.ctx!.currentTime, 0.5); this.apply(); this.subs.forEach((f) => f()); }
  pause() { if (!this.ctx) return; this.playing = false; this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25); setTimeout(() => { if (!this.playing) { this.voices.forEach((v) => v.stop()); this.voices.clear(); void this.ctx?.suspend(); } }, 1200); this.subs.forEach((f) => f()); }
  setVolume(v: number) { this.vol = v; if (this.playing) this.master.gain.setTargetAtTime(v, this.ctx!.currentTime, 0.1); }
  setMix(m: Mix) { this.mix = m; if (this.playing) this.apply(); }
  private apply() {
    const c = this.ctx!;
    for (const s of SOUNDS) {
      const g = ((this.mix[s.id] ?? 0) / 100) ** 1.6, v = this.voices.get(s.id);
      if (g > 0) { const n = v ?? this.make(s.id, !!s.outside); n.out.gain.setTargetAtTime(g, c.currentTime, 0.12); }
      else if (v) { v.out.gain.setTargetAtTime(0, c.currentTime, 0.15); this.voices.delete(s.id); setTimeout(v.stop, 900); }
    }
  }
  private make(id: SoundId, outside: boolean): Voice {
    const c = this.ctx!, out = c.createGain(); out.gain.value = 0;
    const panner = new PannerNode(c, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 2, rolloffFactor: 0.9 });
    const p = this.getPosition(id); panner.positionX.value = p[0]; panner.positionY.value = p[1]; panner.positionZ.value = p[2];
    out.connect(panner).connect(outside ? this.outside : this.inside);
    const kill: (() => void)[] = []; let alive = true;
    const loop = (kind: string, rate = 1) => { const s = c.createBufferSource(); s.buffer = this.noise[kind]; s.loop = true; s.playbackRate.value = rate; s.start(0, rnd(0, 5)); kill.push(() => s.stop()); return s; };
    const filt = (type: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const gain = (v: number) => { const g = c.createGain(); g.gain.value = v; return g; };
    const lfo = (param: AudioParam, f: number, depth: number, type: OscillatorType = "sine") => { const o = c.createOscillator(), g = gain(depth); o.type = type; o.frequency.value = f; o.connect(g).connect(param); o.start(); kill.push(() => o.stop()); };
    const chain = (...n: AudioNode[]) => n.reduce((a, b) => (a.connect(b), b));
    const every = (min: number, max: number, fn: () => void, first = 0.2) => { let t: ReturnType<typeof setTimeout>; const go = () => { if (!alive) return; if (this.playing) fn(); t = setTimeout(go, rnd(min, max) * 1000); }; t = setTimeout(go, first * 1000); kill.push(() => clearTimeout(t)); };
    const burst = (kind: string, dur: number, vol: number, f: BiquadFilterNode, att = 0.004, to: AudioNode = out) => { const s = c.createBufferSource(), g = gain(0), t = c.currentTime; s.buffer = this.noise[kind]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); chain(s, f, g, to); s.start(t, rnd(0, 5), dur + 0.05); return f; };
    const tone = (f: number, dur: number, vol: number, type: OscillatorType = "sine", att = 0.01, at = 0, to: AudioNode = out) => { const o = c.createOscillator(), g = gain(0), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0004, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.05); return o; };
    /** وتر منقور بخوارزمية Karplus-Strong. */
    const pluck = (f: number, vol: number, at = 0, damp = 0.994, bright = 0.5) => { const sr = c.sampleRate, N = Math.round(sr / f), len = Math.floor(sr * 2.6), b = c.createBuffer(1, len, sr), d = b.getChannelData(0); let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; d[i] = lp; } for (let i = N; i < len; i++) d[i] = damp * 0.5 * (d[i - N] + d[i - N + 1]); const s = c.createBufferSource(); s.buffer = b; chain(s, gain(vol), out); s.start(c.currentTime + at); };

    switch (id) {
      case "rain": { chain(loop("white"), filt("highpass", 900), filt("lowpass", 7500), gain(0.3), out); chain(loop("pink", 0.8), filt("bandpass", 420, 0.4), gain(0.55), out); every(0.02, 0.1, () => burst("white", rnd(0.01, 0.035), rnd(0.08, 0.32), filt("bandpass", rnd(1800, 6500), 5))); break; }
      case "fire": { const g = gain(0.65); chain(loop("brown"), filt("lowpass", 520), g, out); lfo(g.gain, 0.37, 0.16); lfo(g.gain, 2.1, 0.09); every(0.03, 0.32, () => burst("white", rnd(0.008, 0.05), rnd(0.15, 0.85), filt("bandpass", rnd(700, 4200), rnd(1, 5)), 0.001)); every(2, 7, () => { burst("brown", 0.2, 1.4, filt("lowpass", 700), 0.002); burst("white", 0.09, 0.5, filt("bandpass", 1500, 1), 0.001); }); break; }
      case "wind": { const f = filt("bandpass", 420, 1.1), g = gain(1.0); chain(loop("pink"), f, g, out); lfo(f.frequency, 0.07, 210); lfo(f.frequency, 0.19, 90); lfo(g.gain, 0.11, 0.45); const f2 = filt("bandpass", 900, 9), g2 = gain(0.22); chain(loop("pink"), f2, g2, out); lfo(f2.frequency, 0.05, 260); lfo(g2.gain, 0.09, 0.2); break; }
      case "thunder": every(9, 26, () => { const f = filt("lowpass", 900), t = c.currentTime; f.frequency.setValueAtTime(1200, t); f.frequency.exponentialRampToValueAtTime(70, t + 4.5); burst("brown", rnd(4, 7), 3.2, f, rnd(0.02, 0.5)); setTimeout(() => alive && burst("brown", 3, 1.8, filt("lowpass", 130), 0.6), rnd(500, 1400)); }, 1.2); break;
      case "waves": for (const [r, d] of [[0.085, 0.42], [0.058, 0.36]]) { const f = filt("lowpass", 750), g = gain(0.42); chain(loop("pink"), f, g, out); lfo(g.gain, r, d); lfo(f.frequency, r, 480); } chain(loop("brown"), filt("lowpass", 220), gain(0.5), out); break;
      case "cafe": { for (let i = 0; i < 7; i++) { const f = filt("bandpass", rnd(280, 1300), 3), g = gain(0.16); chain(loop("pink", rnd(0.7, 1.2)), f, g, out); lfo(g.gain, rnd(2.4, 5), 0.13, "triangle"); lfo(g.gain, rnd(0.1, 0.4), 0.08); lfo(f.frequency, rnd(1.2, 3.4), 170); } every(2.5, 8, () => { const b = rnd(2100, 3900); tone(b, 0.35, 0.06); tone(b * 1.51, 0.22, 0.035); }); every(16, 40, () => burst("white", 2.2, 0.16, filt("bandpass", 3600, 0.8), 0.4), 9); break; }
      case "pages": every(5, 14, () => { const f = filt("bandpass", 2300, 0.7), t = c.currentTime; f.frequency.setValueAtTime(1500, t); f.frequency.linearRampToValueAtTime(5200, t + 0.32); burst("white", 0.5, 0.65, f, 0.12); setTimeout(() => alive && burst("pink", 0.16, 0.6, filt("bandpass", 850, 0.8), 0.01), 330); }, 0.6); break;
      case "keyboard": { let n = 0; every(0.07, 0.24, () => { if (n-- <= 0) { if (Math.random() < 0.05) n = Math.round(rnd(4, 14)); } if (n > 0) return; burst("white", 0.022, rnd(0.3, 0.6), filt("bandpass", rnd(1900, 3400), 2.4), 0.001); burst("brown", 0.045, rnd(0.6, 1.1), filt("lowpass", rnd(320, 520)), 0.001); }); break; }
      case "birds": every(0.8, 4, () => { const b = rnd(2300, 4300), n = Math.round(rnd(2, 6)); for (let i = 0; i < n; i++) { const at = i * rnd(0.09, 0.16), o = tone(b, 0.1, 0.14, "sine", 0.02, at), t = c.currentTime + at; o.frequency.setValueAtTime(b * rnd(0.9, 1.15), t); o.frequency.linearRampToValueAtTime(b * rnd(1.05, 1.4), t + 0.04); o.frequency.linearRampToValueAtTime(b * 0.9, t + 0.1); } }); break;
      case "train": { chain(loop("brown"), filt("lowpass", 260), gain(1.0), out); chain(loop("pink"), filt("bandpass", 1100, 0.6), gain(0.07), out); every(0.95, 0.99, () => { for (const d of [0, 130]) setTimeout(() => { if (alive) { burst("brown", 0.13, 2.1, filt("lowpass", 340), 0.003); burst("white", 0.04, 0.12, filt("bandpass", 2100, 2), 0.002); } }, d); }); break; }
      case "clock": { let k = 0; every(1, 1, () => { const f = k++ % 2 ? 2500 : 3100; burst("white", 0.018, 1.1, filt("bandpass", f, 7), 0.001); tone(f * 0.42, 0.035, 0.15, "triangle", 0.001); }); break; }
      case "music": case "piano": { const pad = id === "music", ch = [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [53, 60, 65, 69, 72], [48, 55, 60, 64, 67]]; let i = 0; const hz = (m: number) => 440 * 2 ** ((m - 69) / 12); const lp = filt("lowpass", pad ? 1300 : 2600); lp.connect(out); every(pad ? 6.4 : 3.6, pad ? 6.4 : 5.2, () => { const n = ch[i++ % ch.length]; if (pad) n.forEach((m) => { tone(hz(m), 7.2, 0.055, "triangle", 1.6, 0, lp); tone(hz(m) * 1.003, 7.2, 0.035, "sine", 2, 0, lp); }); const s = [...n].sort(() => Math.random() - 0.5); for (let j = 0; j < (pad ? 5 : 4); j++) if (Math.random() < 0.82) { const f = hz(s[j % s.length] + (pad ? 12 : 0)), at = j * (pad ? 1.2 : 0.62) + rnd(0, 0.05); tone(f, 2.8, 0.13, "sine", 0.008, at, lp); tone(f * 2, 1.4, 0.035, "sine", 0.005, at, lp); tone(f * 3, 0.6, 0.013, "sine", 0.004, at, lp); } }); break; }
      case "oud": { const sc = [146.8, 155.6, 185, 196, 220, 233.1, 261.6, 293.7]; let p2 = 3; every(1.6, 4.4, () => { const n = Math.round(rnd(2, 6)); for (let j = 0; j < n; j++) { p2 = Math.max(0, Math.min(7, p2 + Math.round(rnd(-2, 2)))); pluck(sc[p2] / 1, 0.5, j * rnd(0.24, 0.4), 0.992, 0.45); } if (Math.random() < 0.4) pluck(73.4, 0.65, 0, 0.995, 0.3); }); break; }
      case "crickets": for (const f of [4200, 4650, 3900]) { const o = c.createOscillator(), g = gain(0), g2 = gain(0.055); o.frequency.value = f; chain(o, g, g2, out); lfo(g.gain, rnd(15, 21), 0.5, "square"); lfo(g2.gain, rnd(0.6, 1.3), 0.05, "square"); o.start(); kill.push(() => o.stop()); } break;
      case "fountain": case "stream": { chain(loop("white"), filt("bandpass", id === "stream" ? 850 : 1500, 0.5), gain(0.24), out); every(0.03, 0.13, () => { const b = rnd(420, 1500), o = tone(b, 0.07, 0.12, "sine", 0.006); o.frequency.linearRampToValueAtTime(b * 1.7, c.currentTime + 0.06); }); break; }
      case "gulls": every(3, 11, () => { for (let i = 0; i < Math.round(rnd(1, 5)); i++) { const at = i * 0.42, o = tone(1100, 0.34, 0.12, "sawtooth", 0.05, at), t = c.currentTime + at; o.frequency.setValueAtTime(950, t); o.frequency.linearRampToValueAtTime(1500, t + 0.09); o.frequency.linearRampToValueAtTime(820, t + 0.34); } }); break;
      case "hum": for (const [f, v] of [[55, 0.3], [82.4, 0.15], [110.4, 0.09]]) { const o = c.createOscillator(); o.frequency.value = f; chain(o, gain(v), out); o.start(); kill.push(() => o.stop()); } chain(loop("pink"), filt("lowpass", 480), gain(0.22), out); every(7, 19, () => tone(rnd(1200, 1900), 0.2, 0.02)); break;
      case "snow": every(0.62, 0.78, () => { if (Math.random() < 0.8) burst("pink", 0.2, 1.3, filt("bandpass", rnd(700, 1200), 1.2), 0.05); }); break;
      case "leaves": { const g = gain(0.16), f = filt("bandpass", 3600, 0.6); chain(loop("white"), f, g, out); lfo(g.gain, 0.13, 0.13); lfo(g.gain, 0.61, 0.07); break; }
      case "purr": { const g = gain(0.5), g2 = gain(0.7); chain(loop("brown"), filt("lowpass", 230), g, g2, out); lfo(g.gain, 25, 0.5, "sawtooth"); lfo(g2.gain, 0.42, 0.4); break; }
      case "pencil": every(0.09, 0.3, () => burst("white", rnd(0.06, 0.17), rnd(0.15, 0.35), filt("bandpass", rnd(3200, 5600), 1.3), 0.03)); break;
      case "kettle": { const g = gain(0.3); chain(loop("pink"), filt("bandpass", 650, 0.8), g, out); lfo(g.gain, 7, 0.14); every(0.06, 0.2, () => tone(rnd(180, 480), 0.05, 0.12)); break; }
      case "bells": every(1.4, 6, () => { const b = [1046, 1174, 1396, 1568, 1760, 2093][Math.floor(rnd(0, 6))]; tone(b, 3, 0.09, "sine", 0.003); tone(b * 2.76, 1.3, 0.035, "sine", 0.002); }); break;
      case "heartbeat": every(1.12, 1.12, () => { tone(52, 0.2, 0.75, "sine", 0.012); tone(46, 0.22, 0.5, "sine", 0.012, 0.27); }); break;
      case "custom": {
        if (this.file) { const s = c.createBufferSource(); s.buffer = this.file; s.loop = true; chain(s, gain(0.8), out); s.start(); kill.push(() => s.stop()); break; }
        const r = this.recipe, f = filt("bandpass", r.cut, r.q), g = gain(r.noiseLevel); chain(loop(r.noise), f, g, out); if (r.sway > 0) { lfo(g.gain, r.rate, r.noiseLevel * r.sway); lfo(f.frequency, r.rate * 0.7, r.cut * 0.4 * r.sway); }
        if (r.toneLevel > 0) { const o = c.createOscillator(), h = gain(r.toneLevel * 0.25); o.type = r.wave; o.frequency.value = r.tone; chain(o, h, out); if (r.sway > 0) lfo(h.gain, r.rate, r.toneLevel * 0.2 * r.sway); o.start(); kill.push(() => o.stop()); }
        if (r.drops > 0) every(0.5 / r.drops, 2 / r.drops, () => tone(r.dropTone * rnd(0.8, 1.25), 0.4, 0.16, "sine", 0.005)); break;
      }
      case "brown": case "pink": chain(loop(id), gain(id === "pink" ? 0.55 : 0.8), out); break;
    }
    const v = { out, panner, stop: () => { alive = false; kill.forEach((k) => { try { k(); } catch { /* المصدر متوقف أصلًا */ } }); out.disconnect(); panner.disconnect(); } };
    this.voices.set(id, v); return v;
  }
  /** نغمة قصيرة لنهاية الجلسة. */
  chime(up = true) { this.init(); const c = this.ctx!; void c.resume(); (up ? [523.3, 659.3, 784] : [784, 523.3]).forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.16; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.6); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.7); }); }
}
export const sound = new SoundEngine();
