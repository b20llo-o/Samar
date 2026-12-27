import type { CharacterSpec } from "./spec";
import { mix } from "./geo";

export const EXPRESSIONS = ["neutral", "happy", "laugh", "sad", "angry", "surprised", "sleepy", "focus", "wink", "shy", "proud", "worried", "sing", "tears"] as const;
export type Expression = (typeof EXPRESSIONS)[number];
type Ex = { open: number; closed?: "up" | "down"; wink?: boolean; brow: number; tilt: number; mouth: "smile" | "open" | "o" | "flat" | "frown" | "wave" | "grin" | "sing"; blush: number; tear?: boolean; lookY?: number };
const EX: Record<Expression, Ex> = {
  neutral: { open: 1, brow: 0, tilt: 0, mouth: "smile", blush: 0.35 }, happy: { open: 0.92, brow: 0.35, tilt: 0, mouth: "open", blush: 0.7 }, laugh: { open: 0, closed: "up", brow: 0.6, tilt: 0, mouth: "open", blush: 0.9 },
  sad: { open: 0.75, brow: 0.2, tilt: -0.5, mouth: "frown", blush: 0.2 }, angry: { open: 0.8, brow: -0.6, tilt: 0.6, mouth: "frown", blush: 0.3 }, surprised: { open: 1.18, brow: 1, tilt: 0, mouth: "o", blush: 0.4 },
  sleepy: { open: 0.4, brow: 0.1, tilt: -0.2, mouth: "flat", blush: 0.4 }, focus: { open: 0.68, brow: -0.2, tilt: 0.12, mouth: "flat", blush: 0.25, lookY: 0.35 }, wink: { open: 1, wink: true, brow: 0.4, tilt: 0, mouth: "grin", blush: 0.7 },
  shy: { open: 0.75, brow: 0.3, tilt: -0.3, mouth: "wave", blush: 1.3, lookY: 0.2 }, proud: { open: 0, closed: "down", brow: 0.3, tilt: 0.1, mouth: "grin", blush: 0.5 }, worried: { open: 0.95, brow: 0.5, tilt: -0.55, mouth: "wave", blush: 0.2 },
  sing: { open: 0, closed: "down", brow: 0.5, tilt: -0.1, mouth: "sing", blush: 0.6 }, tears: { open: 0.7, brow: 0.3, tilt: -0.6, mouth: "wave", blush: 0.8, tear: true },
};
export const FACE_PX = 1024, FACE_M = 0.27;
const K = FACE_PX / FACE_M;
const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return `rgb(${c.join(",")})`;
};
// [ارتفاع الجفن الأعلى، ميل الطرف الخارجي، ميل الداخلي، انحناء أسفل، نسبة الارتفاع، نسبة العرض]
const SHAPES = [[1, 0.1, 0.1, 0.8, 1, 1], [0.85, -0.12, 0.2, 0.7, 0.88, 1.08], [0.72, -0.35, 0.35, 0.5, 0.8, 1.12], [0.62, 0.12, 0.05, 0.75, 0.78, 1.05], [0.95, 0.35, 0, 0.75, 0.95, 1.02], [0.85, -0.5, 0.4, 0.7, 0.9, 1.06], [1.15, 0.05, 0.05, 0.95, 1.1, 1.05], [0.72, 0, 0.1, 0.6, 0.82, 1.1]];

export function drawFace(g: CanvasRenderingContext2D, s: CharacterSpec, exName: Expression, blink: number, noFace = false) {
  const e = EX[exName], W = FACE_PX;
  const chibi = s.style === "chibi", manga = s.style === "manga", retro = s.style === "retro";
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = s.skin.color; g.fillRect(0, 0, W, W);
  if (noFace) return;
  const ink = manga ? "#15131a" : shade(s.brows.color, -0.55);
  const X = (m: number) => W / 2 + m * K, Y = (m: number) => W / 2 - m * K;
  const young = 1 - s.age;
  const ew = mix(0.047, 0.062, s.eyes.size) * (chibi ? 1.25 : 1) * (0.92 + young * 0.12), eh = mix(0.042, 0.064, s.eyes.size) * (chibi ? 1.4 : 1) * (0.88 + young * 0.18) * (retro ? 1.1 : 1);
  const ex = 0.0445 * (chibi ? 1.08 : 1), ey = chibi ? -0.03 : -0.022;

  if (!manga) for (const sd of [-1, 1]) {
    const r = 0.03 * K, bx = X(sd * 0.06), by = Y(ey - 0.036), gr = g.createRadialGradient(bx, by, 0, bx, by, r);
    gr.addColorStop(0, `rgba(235,95,95,${0.34 * e.blush})`); gr.addColorStop(1, "rgba(235,95,95,0)"); g.fillStyle = gr; g.fillRect(bx - r, by - r, r * 2, r * 2);
  }
  if (e.blush > 0.85) { g.strokeStyle = "rgba(200,70,80,.5)"; g.lineWidth = 3; for (const sd of [-1, 1]) for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(X(sd * 0.06 + i * 0.007) + 6, Y(ey - 0.031)); g.lineTo(X(sd * 0.06 + i * 0.007) - 6, Y(ey - 0.04)); g.stroke(); } }
  if (s.skin.freckles > 0.05) { g.fillStyle = shade(s.skin.color, -0.28); for (let i = 0; i < 34 * s.skin.freckles; i++) { const a = Math.sin(i * 91.7) * 0.06, b = Math.sin(i * 47.3) * 0.012; g.globalAlpha = 0.6; g.beginPath(); g.arc(X(a), Y(ey - 0.036 + b), 2.6, 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (s.skin.moles > 0) { g.fillStyle = shade(s.skin.color, -0.7); [[0.052, -0.052], [-0.028, -0.082], [0.03, -0.088]].slice(0, Math.round(s.skin.moles)).forEach(([a, b]) => { g.beginPath(); g.arc(X(a), Y(b), 4, 0, 7); g.fill(); }); }
  if (s.age > 0.8) { g.strokeStyle = shade(s.skin.color, -0.3); g.lineWidth = 3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(X(sd * 0.026), Y(-0.058)); g.quadraticCurveTo(X(sd * 0.034), Y(-0.07), X(sd * 0.036), Y(-0.082)); g.stroke(); } }

  const S = SHAPES[s.eyes.shape] ?? SHAPES[0];
  for (const sd of [-1, 1] as const) {
    const w = (ew / 2) * K * S[5], h = (eh / 2) * K * S[4];
    const open = Math.max(0, (e.wink && sd === 1 ? 0 : e.open) * (1 - blink));
    const tilt = (s.eyes.tilt - 0.5) * 0.35;
    g.save(); g.translate(X(sd * ex), Y(ey)); g.scale(sd, 1); g.rotate(-tilt);
    const oy = S[1] * h, iy = S[2] * h * 0.6;
    if (open < 0.12) {
      const up = (e.wink && sd === 1) || e.closed === "up";
      g.strokeStyle = ink; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(-w, h * 0.25); g.quadraticCurveTo(0, up ? -h * 0.55 : h * 0.75, w * 1.05, h * 0.2); g.stroke();
      if (s.eyes.lashes > 0.3) { g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.95, h * 0.24); g.lineTo(w * 1.25, h * (up ? 0.5 : 0.05)); g.moveTo(w * 0.75, h * 0.35); g.lineTo(w * 1.02, h * (up ? 0.72 : 0.5)); g.stroke(); }
    } else {
      const top = -h * S[0] * open, low = h * S[3];
      const eye = () => { g.beginPath(); g.moveTo(-w, iy); g.bezierCurveTo(-w * 0.75, top * 1.25, w * 0.45, top * 1.35, w, oy); g.bezierCurveTo(w * 0.75, low * 1.05, -w * 0.45, low * 1.15, -w, iy); g.closePath(); };
      g.save(); eye(); g.clip();
      g.fillStyle = "#fdfcff"; g.fillRect(-w * 1.2, -h * 1.6, w * 2.4, h * 3.2);
      const iw = w * (retro ? 0.66 : 0.74), ih = h * (retro ? 1.0 : 0.98), cx = -w * 0.03, cy = h * 0.06 + (e.lookY ?? 0) * h * 0.35;
      const col = sd === 1 ? s.eyes.color : s.eyes.color2 || s.eyes.color;
      const gr = g.createLinearGradient(0, cy - ih, 0, cy + ih);
      if (manga) { gr.addColorStop(0, "#101014"); gr.addColorStop(0.55, "#4a4a52"); gr.addColorStop(1, "#d8d8de"); }
      else { gr.addColorStop(0, shade(col, -0.72)); gr.addColorStop(0.42, shade(col, -0.2)); gr.addColorStop(0.75, shade(col, 0.22)); gr.addColorStop(1, shade(col, 0.6)); }
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, iw, ih, 0, 0, 7); g.fill();
      g.strokeStyle = manga ? "#101014" : shade(col, -0.78); g.lineWidth = 6; g.stroke();
      g.fillStyle = manga ? "#050507" : shade(col, -0.85);
      const P = s.eyes.iris;
      if (P === 1) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? iw * 0.26 : iw * 0.6, a = (i / 10) * 6.283 - 1.57; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.2); } g.fill(); }
      else if (P === 3) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.beginPath(); g.ellipse(cx + Math.cos(a) * iw * 0.3, cy + Math.sin(a) * iw * 0.34, iw * 0.23, iw * 0.23, 0, 0, 7); g.fill(); }
      else if (P === 4) { g.beginPath(); g.arc(cx, cy, iw * 0.52, 0.5, 5.2); g.arc(cx + iw * 0.2, cy - iw * 0.06, iw * 0.38, 4.9, 0.7, true); g.fill(); }
      else { g.beginPath(); g.ellipse(cx, cy - ih * 0.04, iw * 0.4, ih * 0.44, 0, 0, 7); g.fill(); }
      if (P === 2) { g.strokeStyle = shade(col, 0.6); g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, iw * 0.68, ih * 0.7, 0, 0, 7); g.stroke(); }
      if (P === 5) { g.fillStyle = "#fff"; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(cx + Math.sin(i * 5.1) * iw * 0.7, cy + Math.cos(i * 3.7) * ih * 0.65, 2.5 + (i % 3), 0, 7); g.fill(); } }
      // ظل الجفن على بياض العين، ثم اللمعات في الجهة نفسها للعينين
      const sh = g.createLinearGradient(0, top * 1.1, 0, top * 0.35); sh.addColorStop(0, "rgba(40,30,70,.5)"); sh.addColorStop(1, "rgba(40,30,70,0)"); g.fillStyle = sh; g.fillRect(-w * 1.2, -h * 1.6, w * 2.4, h * 3.2);
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(cx - sd * iw * 0.34, cy - ih * 0.42, iw * 0.3, ih * 0.25, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(cx + sd * iw * 0.36, cy + ih * 0.42, iw * 0.14, ih * 0.12, 0, 0, 7); g.fill();
      if (retro || chibi) { g.beginPath(); g.ellipse(cx - sd * iw * 0.1, cy + ih * 0.6, iw * 0.22, ih * 0.1, 0, 0, 7); g.fill(); }
      g.restore();
      // خط الجفن العلوي الثقيل
      const T = mix(7, 15, s.eyes.lashes) * (retro ? 1.15 : 1);
      g.fillStyle = ink; g.beginPath(); g.moveTo(-w * 1.03, iy + 3); g.bezierCurveTo(-w * 0.78, top * 1.25 - T * 0.7, w * 0.42, top * 1.35 - T * 1.5, w * 1.02, oy - T * 0.7);
      g.lineTo(w * (1.08 + s.eyes.lashes * 0.18), oy - T * (0.5 + s.eyes.lashes * 0.9)); g.lineTo(w * 1.02, oy + T * 0.7); g.bezierCurveTo(w * 0.45, top * 1.3 + T * 0.35, -w * 0.72, top * 1.2 + T * 0.5, -w * 1.03, iy + 3); g.fill();
      if (s.eyes.lashes > 0.45) { g.strokeStyle = ink; g.lineCap = "round"; g.lineWidth = 5; for (const [a, b] of [[0.72, 0.6], [0.9, 0.28]]) { g.beginPath(); g.moveTo(w * a, top * b * 1.1 - 4); g.lineTo(w * (a + 0.3), top * b * 1.35 - 12); g.stroke(); } }
      g.strokeStyle = ink; g.globalAlpha = 0.75; g.lineWidth = 4.5; g.beginPath(); g.moveTo(w * 0.98, oy + 4); g.quadraticCurveTo(w * 0.72, low * 0.82, w * 0.12, low * 0.88); g.stroke(); g.globalAlpha = 1;
      if (!chibi) { g.strokeStyle = shade(s.skin.color, -0.42); g.lineWidth = 3.5; g.beginPath(); g.moveTo(-w * 0.62, top * 1.12 - T - 8); g.quadraticCurveTo(w * 0.2, top * 1.28 - T - 14, w * 0.88, oy - T * 1.4 - 12); g.stroke(); }
      if (e.tear) { g.fillStyle = "rgba(160,210,255,.9)"; g.beginPath(); g.ellipse(w * 0.4, low * 1.2, 11, 17, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(w * 0.4 - 3, low * 1.1, 4, 0, 7); g.fill(); }
    }
    g.restore();
    const bt = mix(5, 17, s.brows.thick), by = Y(ey + eh / 2 + 0.0165 + e.brow * 0.006 - 0.002);
    g.save(); g.translate(X(sd * (ex + 0.001)), by); g.scale(sd, 1); g.rotate(-(e.tilt * 0.38)); g.fillStyle = manga ? "#15131a" : shade(s.brows.color, -0.2);
    const bw = 0.0225 * K, ar = mix(4, 26, s.brows.arch);
    g.beginPath(); g.moveTo(-bw, bt * 0.5); g.quadraticCurveTo(-bw * 0.1, -ar - bt * 0.5, bw * 1.1, ar * 0.15); g.quadraticCurveTo(-bw * 0.1, -ar + bt * 0.7, -bw, bt * 0.5 + bt * 0.35); g.fill(); g.restore();
  }
  const ns = shade(s.skin.color, -0.34), nz = mix(3, 7, s.nose.size), ny = -0.052;
  g.strokeStyle = g.fillStyle = ns; g.lineCap = "round"; g.lineWidth = 4;
  if (!chibi) {
    if (s.nose.shape === 0) { g.beginPath(); g.ellipse(X(0.001), Y(ny), nz, nz * 0.7, 0, 0, 7); g.fill(); }
    else if (s.nose.shape === 1) { g.globalAlpha = 0.65; g.beginPath(); g.moveTo(X(0), Y(ny + 0.014)); g.lineTo(X(0.0045) + nz, Y(ny)); g.lineTo(X(-0.001), Y(ny - 0.003)); g.fill(); g.globalAlpha = 1; }
    else { g.beginPath(); g.moveTo(X(0.001), Y(ny + 0.016)); if (s.nose.shape === 3) g.quadraticCurveTo(X(0.007), Y(ny + 0.01), X(0.006), Y(ny)); else g.lineTo(X(0.004), Y(ny)); g.lineTo(X(-0.001), Y(ny - 0.002)); g.stroke(); }
  }
  const my = chibi ? -0.07 : -0.078, mw = mix(0.0105, 0.02, s.mouth.width) * K, cx = X(0), cy = Y(my), sm = mix(-2, 11, s.mouth.smile);
  const line = shade(s.skin.color, -0.62); g.strokeStyle = line; g.lineWidth = 5; g.lineJoin = "round";
  const inside = (d: () => void) => { g.save(); d(); g.fillStyle = manga ? "#1a1a20" : "#8d2f3c"; g.fill(); g.clip(); g.fillStyle = "#fff"; g.fillRect(cx - mw * 2, cy - 14, mw * 4, 14); g.fillStyle = manga ? "#777" : "#ec8088"; g.beginPath(); g.ellipse(cx, cy + mw * 1.15, mw * 0.8, mw * 0.5, 0, 0, 7); g.fill(); g.restore(); d(); g.stroke(); };
  g.beginPath();
  switch (e.mouth) {
    case "smile": g.moveTo(cx - mw, cy - sm * 0.5); g.quadraticCurveTo(cx, cy + sm, cx + mw, cy - sm * 0.5); g.stroke(); break;
    case "flat": g.moveTo(cx - mw * 0.7, cy); g.lineTo(cx + mw * 0.7, cy); g.stroke(); break;
    case "frown": g.moveTo(cx - mw * 0.85, cy + 7); g.quadraticCurveTo(cx, cy - 9, cx + mw * 0.85, cy + 7); g.stroke(); break;
    case "wave": g.moveTo(cx - mw, cy); g.bezierCurveTo(cx - mw * 0.5, cy - 13, cx - mw * 0.2, cy + 13, cx, cy); g.bezierCurveTo(cx + mw * 0.3, cy - 13, cx + mw * 0.5, cy + 13, cx + mw, cy); g.stroke(); break;
    case "o": inside(() => { g.beginPath(); g.ellipse(cx, cy + 5, mw * 0.5, mw * 0.7, 0, 0, 7); }); break;
    case "sing": inside(() => { g.beginPath(); g.ellipse(cx, cy + 5, mw * 0.8, mw * 0.75, 0, 0, 7); }); break;
    case "grin": g.moveTo(cx - mw * 1.1, cy - 9); g.quadraticCurveTo(cx + mw * 0.2, cy + 15, cx + mw * 1.2, cy - 15); g.stroke(); break;
    case "open": inside(() => { g.beginPath(); g.moveTo(cx - mw * 1.15, cy - 7); g.quadraticCurveTo(cx, cy + 3, cx + mw * 1.15, cy - 7); g.bezierCurveTo(cx + mw * 0.9, cy + mw * 1.5, cx - mw * 0.9, cy + mw * 1.5, cx - mw * 1.15, cy - 7); g.closePath(); }); break;
  }
  if (e.mouth === "smile" || e.mouth === "flat") { g.globalAlpha = 0.15 + s.mouth.full * 0.3; g.strokeStyle = s.sex === "female" ? "#c8555f" : line; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - mw * 0.35, cy + 15 + s.mouth.full * 6); g.quadraticCurveTo(cx, cy + 20 + s.mouth.full * 7, cx + mw * 0.35, cy + 15 + s.mouth.full * 6); g.stroke(); g.globalAlpha = 1; }
  if (s.beard.shape === 1 || s.beard.shape === 4 || s.beard.shape === 5) {
    const bg = g.createLinearGradient(0, Y(-0.055), 0, Y(-0.085)), bc = shade(s.hair.color, -0.1).replace('rgb', 'rgba'); bg.addColorStop(0, bc.replace(')', ',0)')); bg.addColorStop(1, bc.replace(')', ',1)')); g.fillStyle = bg; g.globalAlpha = 0.16 + s.beard.density * 0.22; g.beginPath(); g.moveTo(X(-0.12), Y(-0.05)); g.quadraticCurveTo(X(-0.05), Y(-0.07), X(-0.022), Y(-0.066)); g.lineTo(X(0.022), Y(-0.066)); g.quadraticCurveTo(X(0.05), Y(-0.07), X(0.12), Y(-0.05)); g.lineTo(X(0.12), W); g.lineTo(X(-0.12), W); g.fill(); g.globalAlpha = 1;
  }
  if (s.beard.shape >= 2) { // الشارب
    g.fillStyle = shade(s.hair.color, -0.15); g.beginPath(); g.moveTo(X(0), Y(my + 0.012)); g.quadraticCurveTo(X(0.014), Y(my + 0.015), X(0.026), Y(my + 0.002)); g.quadraticCurveTo(X(0.012), Y(my + 0.003), X(0), Y(my + 0.006)); g.quadraticCurveTo(X(-0.012), Y(my + 0.003), X(-0.026), Y(my + 0.002)); g.quadraticCurveTo(X(-0.014), Y(my + 0.015), X(0), Y(my + 0.012)); if (s.beard.shape !== 3 || s.beard.density > 0.5) g.fill();
  }
}

export function drawPattern(g: CanvasRenderingContext2D, id: string, a: string, b: string) {
  const W = 128; g.fillStyle = a; g.fillRect(0, 0, W, W); g.fillStyle = g.strokeStyle = b;
  if (id === "stripes") { g.fillRect(0, 0, 18, W); g.fillRect(64, 0, 18, W); }
  if (id === "plaid") { g.globalAlpha = 0.45; g.fillRect(0, 0, 40, W); g.fillRect(0, 0, W, 40); g.globalAlpha = 0.9; g.fillRect(82, 0, 5, W); g.fillRect(0, 82, W, 5); g.globalAlpha = 1; }
  if (id === "dots") for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  if (id === "stars") for (const [x, y] of [[32, 34], [96, 98]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 17, t = (i / 10) * 6.283 - 1.57; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } g.fill(); }
  if (id === "floral") for (const [x, y] of [[32, 32], [96, 96]]) { for (let i = 0; i < 5; i++) { const t = (i / 5) * 6.283; g.beginPath(); g.ellipse(x + Math.cos(t) * 12, y + Math.sin(t) * 12, 10, 7, t, 0, 7); g.fill(); } g.fillStyle = a; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = b; }
  if (id === "arabesque") { g.lineWidth = 6; for (const r of [0, Math.PI / 4]) { g.save(); g.translate(64, 64); g.rotate(r); g.strokeRect(-34, -34, 68, 68); g.restore(); } g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); } }
  if (id === "waves") { g.lineWidth = 6; for (let y = 0; y <= W; y += 32) for (let x = -32; x < W + 32; x += 32) { g.beginPath(); g.arc(x + ((y / 32) % 2) * 16, y + 20, 15, Math.PI, 0); g.stroke(); } }
}
