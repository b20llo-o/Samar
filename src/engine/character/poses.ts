import type { CharacterSpec } from "./spec";
export type Pose = "stand" | "walk" | "sit" | "write" | "read" | "type" | "drink" | "think" | "wave" | "heart" | "bow" | "celebrate" | "stretch" | "sleep" | "open" | "floor" | "warm" | "listen" | "float" | "carry" | "salute" | "clap" | "point";
export const POSES: Pose[] = ["stand", "walk", "sit", "write", "read", "type", "drink", "think", "wave", "heart", "bow", "celebrate", "stretch", "sleep", "open", "floor", "warm", "listen", "float", "carry", "salute", "clap", "point"];
export const SEATED = new Set<Pose>(["sit", "write", "read", "type", "drink", "think", "sleep", "floor", "warm", "listen"]);
type R = Record<string, [number, number, number]>;
/** زوايا المفاصل بالراديان من وضعية T. اليسار +x، والوجه نحو +z. */
export function poseAngles(p: Pose, t: number, s: CharacterSpec): { r: R; y: number } {
  const br = Math.sin(t * 1.6) * 0.012, lean = [0, 0.12, -0.1][s.motion.sit] ?? 0;
  const r: R = { spine: [0.02 + br, 0, 0], chest: [br, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], lUp: [0.04, 0, -1.38], rUp: [0.04, 0, 1.38], lLo: [0, -0.18, 0], rLo: [0, 0.18, 0], lHand: [0, 0, 0], rHand: [0, 0, 0], lLeg: [0, 0, 0.02], rLeg: [0, 0, -0.02], lKnee: [0.03, 0, 0], rKnee: [0.03, 0, 0], lFoot: [0, 0, 0], rFoot: [0, 0, 0] };
  let y = 0;
  const arms = (l: [number, number, number], le: number, rr: [number, number, number], re: number, inn = 0.4) => { r.lUp = l; r.lLo = [0, -le, -inn]; r.rUp = rr; r.rLo = [0, re, inn]; };
  if (SEATED.has(p) && p !== "floor") {
    r.lLeg = [-1.48, -0.06, 0.05]; r.rLeg = [-1.48, 0.06, -0.05]; r.lKnee = [1.42, 0, 0]; r.rKnee = [1.5, 0, 0]; r.lFoot = [0.05, 0, 0]; r.rFoot = [0, 0, 0]; r.spine[0] += lean;
    arms([-0.42, 0, -1.22], 0.75, [-0.42, 0, 1.22], 0.75);
  }
  switch (p) {
    case "walk": { const v = [1, 1.35, 1.1, 0.8][s.motion.walk] ?? 1, k = Math.sin(t * 4.6 * v), a = [0.42, 0.6, 0.5, 0.3][s.motion.walk] ?? 0.42; r.lLeg[0] = k * a; r.rLeg[0] = -k * a; r.lKnee[0] = Math.max(0, -Math.cos(t * 4.6 * v)) * a * 1.5; r.rKnee[0] = Math.max(0, Math.cos(t * 4.6 * v)) * a * 1.5; r.lUp[0] = -k * a * 0.8; r.rUp[0] = k * a * 0.8; r.lLo[1] = -0.4; r.rLo[1] = 0.4; y = Math.abs(Math.cos(t * 4.6 * v)) * 0.015; if (s.motion.walk === 3) r.head[0] = 0.22; if (s.motion.walk === 2) r.chest[0] = -0.08; break; }
    case "write": { const j = Math.sin(t * 7) * 0.02 + Math.sin(t * 11.3) * 0.012, look = Math.sin(t * 0.21) > 0.93 ? -0.3 : 0; r.spine[0] = 0.13; r.chest[0] = 0.1; r.neck[0] = 0.14; r.head = [0.3 + look, 0.03, 0.03]; arms([-0.62, 0.15, -1.1], 1.15, [-0.62 + j * 0.4, -0.2, 1.1], 1.05 + j); r.rHand = [0, 0.2, j * 3]; break; }
    case "type": { const j = Math.sin(t * 13) * 0.03; r.spine[0] = 0.08; r.head[0] = 0.12; arms([-0.6 + j * 0.3, 0.1, -1.12], 1.0, [-0.6 - j * 0.3, -0.1, 1.12], 1.0); r.lHand = [j, 0, 0]; r.rHand = [-j, 0, 0]; break; }
    case "read": { r.spine[0] = 0.05; r.neck[0] = 0.12; r.head = [0.28, Math.sin(t * 0.7) * 0.05, 0]; arms([-0.55, 0.25, -1.12], 1.3, [-0.55, -0.25, 1.12], 1.3); break; }
    case "drink": { const c = Math.max(0, Math.sin(t * 0.55)); r.head[0] = -0.08 * c; arms([-0.42, 0, -1.2], 0.8, [-0.72 - c * 0.28, -0.3 - c * 0.25, 1.1], 1.4 + c * 0.75); break; }
    case "think": r.head = [0.05, 0.12, 0.1]; r.spine[0] = 0.12; arms([-0.5, 0.3, -1.2], 1.2, [-0.8, -0.2, 1.25], 2.05, 0.45); break;
    case "sleep": r.spine[0] = 0.34; r.chest[0] = 0.24; r.neck[0] = 0.25; r.head = [0.35, 0.25, 0.2]; arms([-1.0, 0.5, -1.1], 1.4, [-1.0, -0.5, 1.1], 1.4); break;
    case "listen": r.head = [0.05 + Math.sin(t * 2.2) * 0.05, 0.1, Math.sin(t * 1.1) * 0.08]; break;
    case "warm": r.spine[0] = 0.18; r.head[0] = 0.05; arms([-0.95, 0.12, -1.18], 0.55, [-0.95, -0.12, 1.18], 0.55); break;
    case "floor": r.lLeg = [-1.5, 0.75, 0.15]; r.rLeg = [-1.5, -0.75, -0.15]; r.lKnee = [2.35, 0, 0]; r.rKnee = [2.35, 0, 0]; arms([-0.45, 0.1, -1.15], 0.8, [-0.45, -0.1, 1.15], 0.8); r.spine[0] = 0.1; break;
    case "wave": r.rUp = [-0.15, 0, -0.55]; r.rLo = [0, 0.3, -0.75 + Math.sin(t * 7) * 0.28]; r.head = [0, 0, -0.08]; break;
    case "heart": r.rUp = [-0.5, -0.35, 1.18]; r.rLo = [0, 1.5, 1.0]; r.head[0] = 0.12; break;
    case "bow": { const k = (1 - Math.cos(Math.min(t * 1.6, 6.283))) / 2; r.spine[0] = 0.1 + 0.42 * k; r.chest[0] = 0.18 * k; r.head[0] = 0.25 * k; break; }
    case "celebrate": { const k = Math.abs(Math.sin(t * 5)); y = k * 0.07; r.lUp = [-0.1, 0, 0.95 + k * 0.2]; r.rUp = [-0.1, 0, -0.95 - k * 0.2]; r.lLo = [0, -0.3, 0.2]; r.rLo = [0, 0.3, -0.2]; r.head[0] = -0.15; r.lKnee[0] = r.rKnee[0] = 0.25 * (1 - k); r.lLeg[0] = r.rLeg[0] = -0.13 * (1 - k); break; }
    case "stretch": r.lUp = [0, 0, 1.3]; r.rUp = [0, 0, -1.3]; r.lLo = [0, 0, 0.35]; r.rLo = [0, 0, -0.35]; r.spine = [-0.06, 0, Math.sin(t) * 0.12]; r.head[0] = -0.2; break;
    case "open": r.lUp = [-1.45, 0.2, -1.0]; r.rUp = [-1.45, -0.2, 1.0]; r.lLo[1] = -0.35; r.rLo[1] = 0.35; break;
    case "float": y = Math.sin(t) * 0.04; r.lUp = [-0.4, 0, -0.7]; r.rUp = [-0.3, 0, 0.7]; r.lLeg = [-0.5, 0, 0.05]; r.rLeg = [-0.2, 0, -0.05]; r.lKnee[0] = 0.9; r.rKnee[0] = 0.6; break;
    case "carry": arms([-0.6, 0.35, -1.15], 1.35, [-0.6, -0.35, 1.15], 1.35); break;
    case "salute": r.rUp = [-0.2, -0.1, -0.1]; r.rLo = [0, 0.6, -2.0]; break;
    case "clap": { const k = Math.abs(Math.sin(t * 8)) * 0.16; arms([-0.8, 0.45 - k, -1.1], 1.25, [-0.8, -0.45 + k, 1.1], 1.25); break; }
    case "point": r.rUp = [-1.35, -0.2, 0.9]; r.rLo[1] = 0.1; break;
  }
  return { r, y };
}
