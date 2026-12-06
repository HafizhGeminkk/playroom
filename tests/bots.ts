import type { Match } from "@/sdk/match";
import { legal } from "@/games/checkers";
/** Game-specific helpers for the fuzz test, for games random tapping/typing cannot finish. */
export const BOTS: Record<string, (m: Match, rng: () => number, t: number) => void> = {
  checkers(m, rng) {
    const s = m.state, moves = legal(s); if (!moves.length) return;
    const mv = moves[Math.floor(rng() * moves.length)], pid = s.ids[s.turn];
    m.act(pid, { i: mv.from }); m.act(pid, { i: mv.to });
  },
  // Guessers occasionally type the right word, so the scoring path is exercised (odd seeds only; even seeds test timeouts).
  "draw-and-guess"(m, rng, t) { const s = m.state; if (rng() < 0.004) m.act(s.ids[Math.floor(rng() * s.ids.length)], { text: rng() < 0.7 ? ` ${s.word.toUpperCase()} ` : "nope" }); },
  "word-scramble"(m, rng) { const s = m.state; if (rng() < 0.004 && s.i < s.words.length) m.act(s.ids[Math.floor(rng() * s.ids.length)], { text: s.words[s.i] }); },
};
