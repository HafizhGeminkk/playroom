import type { Match } from "@/sdk/match";
import { legal } from "@/games/checkers";
/** Game-specific helpers for the fuzz test, for games random tapping/typing cannot finish. */
export const BOTS: Record<string, (m: Match, rng: () => number, t: number) => void> = {
  checkers(m, rng) {
    const s = m.state, moves = legal(s); if (!moves.length) return;
    const mv = moves[Math.floor(rng() * moves.length)], pid = s.ids[s.turn];
    m.act(pid, { i: mv.from }); m.act(pid, { i: mv.to });
  },
};
