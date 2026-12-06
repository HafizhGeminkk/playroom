/** PLAYROOM Game SDK — every game implements GameDef. Logic must be pure JS on JSON-serializable state
 *  so the same code runs in the browser (local play) and on the server (authoritative online play). */
export type Mode = "local" | "online" | "phone";
export type Control = "gamepad" | "pointer" | "text";
export type Category = "action" | "sports" | "party" | "strategy" | "physics";

export interface Input { x: number; y: number; a: boolean; b: boolean }
export const NO_INPUT: Input = { x: 0, y: 0, a: false, b: false };

export interface PlayerInfo { id: string; name: string; color: string; avatar: string }
export type Rng = () => number;

export interface GameMeta {
  id: string;
  name: string;
  description: string;
  category: Category;
  minPlayers: number;
  maxPlayers: number;
  /** Only list modes that really work. local = one device, online = one device each, phone = big screen + phone pads. */
  modes: Mode[];
  controls: Control[];
  difficulty: "easy" | "medium" | "hard";
  /** Estimated minutes per match. */
  minutes: number;
  howTo: string[];
  /** Art direction label + accent colour used by cards. */
  style: string;
  accent: string;
  /** Labels for the two gamepad buttons (shown on touch pads / phone controllers). */
  buttons?: { a?: string; b?: string };
  /** One-button games hide the stick on touch pads. */
  noStick?: boolean;
}

export interface Result { scores: Record<string, number>; winners: string[] }
export interface Env { players: PlayerInfo[]; me: string | null; t: number }
export interface PointerEv { type: "down" | "move" | "up"; x: number; y: number }

export interface GameDef<S = any, V = S> {
  meta: GameMeta;
  /** Logical canvas size. */
  W: number;
  H: number;
  /** Lifecycle: create a fresh match state (also used for reset / rematch). */
  init(players: PlayerInfo[], rng: Rng): S;
  /** Fixed-step simulation (60 Hz). Optional for pure turn-based games. */
  tick?(s: S, inputs: Record<string, Input>, dt: number, rng: Rng): void;
  /** Discrete player action (pointer / text games). Must validate everything: it runs on the server. */
  action?(s: S, pid: string, a: any, rng: Rng): void;
  /** Per-player view for hidden information. pid null = spectator / big screen. Defaults to full state. */
  view?(s: S, pid: string | null): V;
  /** Scoring + match completion. Return null while the match is running. */
  result(s: S): Result | null;
  /** Who should act now (used for local hot-seat). */
  turn?(s: S): string | null;
  /** Draw one frame of a view. Pure function of (view, env). */
  render(g: CanvasRenderingContext2D, v: V, env: Env): void;
  /** Translate a pointer event on the logical canvas to an action (or null). */
  pointer?(v: V, env: Env, ev: PointerEv): any;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Queue a sound/visual effect name on the state; clients play each once. */
export function fx(s: any, name: string) {
  s.fxN = (s.fxN || 0) + 1;
  s.fx = [...(s.fx || []).slice(-7), [s.fxN, name]];
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
export const pick = <T,>(arr: T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];
export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Rank helper: winners = everyone tied on the best score. */
export function byScore(scores: Record<string, number>): Result {
  const best = Math.max(...Object.values(scores));
  return { scores, winners: Object.keys(scores).filter((k) => scores[k] === best) };
}
