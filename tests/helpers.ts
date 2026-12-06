import { Match } from "@/sdk/match";
import { SEAT_COLORS } from "@/sdk/colors";
import { GameDef, PlayerInfo, mulberry32 } from "@/sdk/types";

export const mkPlayers = (n: number): PlayerInfo[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i + 1}`, color: SEAT_COLORS[i], avatar: "🦊" }));
/** A canvas context stand-in: every method is a no-op, every property is writable. */
export const fakeCtx = () => new Proxy({} as any, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => ((t[k] = v), true) }) as CanvasRenderingContext2D;
export function findBad(v: unknown, path = "state"): string | null {
  if (typeof v === "number" && !Number.isFinite(v)) return path;
  if (typeof v === "function") return path;
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { const b = findBad(x, `${path}.${k}`); if (b) return b; }
  return null;
}
/** Fuzz a full match with random gamepad input, random taps and (optionally) game-specific bot actions. */
export function fuzz(def: GameDef, n: number, seed: number, bot?: (m: Match, rng: () => number, t: number) => void, maxSecs = 400) {
  const rng = mulberry32(seed), players = mkPlayers(n), m = new Match(def, players, seed), g = fakeCtx();
  let frames = 0;
  for (; frames < maxSecs * 60 && !m.over; frames++) {
    if (frames % 12 === 0) for (const p of players) m.setInput(p.id, { x: Math.round(rng() * 2 - 1), y: Math.round(rng() * 2 - 1), a: rng() < 0.4, b: rng() < 0.1 });
    if (def.pointer && def.action) for (let k = 0; k < 3; k++) {
      const pid = def.turn ? def.turn(m.state) : players[Math.floor(rng() * n)].id; if (!pid) break;
      const a = def.pointer(m.view(pid), { players, me: pid, t: frames / 60 }, { type: "down", x: rng() * def.W, y: rng() * def.H });
      if (a) m.act(pid, a);
    }
    bot?.(m, rng, frames / 60);
    m.step(1 / 60);
    if (frames % 30 === 0) {
      for (const pid of [null, ...players.map((p) => p.id)]) def.render(g, JSON.parse(JSON.stringify(m.view(pid))), { players, me: pid, t: frames / 60 });
      const bad = findBad(m.state); if (bad) throw new Error(`${def.meta.id}: non-serializable value at ${bad}`);
    }
  }
  return { m, players, secs: frames / 60 };
}
