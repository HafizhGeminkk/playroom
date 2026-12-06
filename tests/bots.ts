import type { Match } from "@/sdk/match";
import { legal } from "@/games/checkers";
/** Game-specific helpers for the fuzz test, for games random tapping/typing cannot finish. */
export const BOTS: Record<string, (m: Match, rng: () => number) => void> = {
  checkers(m, rng) {
    const s = m.state, moves = legal(s); if (!moves.length) return;
    const mv = moves[Math.floor(rng() * moves.length)], pid = s.ids[s.turn];
    m.act(pid, { i: mv.from }); m.act(pid, { i: mv.to });
  },
  // Guessers occasionally type the right word, so the scoring path is exercised (odd seeds only; even seeds test timeouts).
  "draw-and-guess"(m, rng) { const s = m.state; if (rng() < 0.004) m.act(s.ids[Math.floor(rng() * s.ids.length)], { text: rng() < 0.7 ? ` ${s.word.toUpperCase()} ` : "nope" }); },
  "word-scramble"(m, rng) { const s = m.state; if (rng() < 0.004 && s.i < s.words.length) m.act(s.ids[Math.floor(rng() * s.ids.length)], { text: s.words[s.i] }); },
  "letter-hunt"(m, rng) { if (rng() < 0.01) m.act(m.state.ids[Math.floor(rng() * m.state.ids.length)], { text: rng() < 0.05 && m.state.i < m.state.words.length ? m.state.words[m.state.i] : "abcdefghijklmnopqrstuvwxyz"[Math.floor(rng() * 26)] }); },
  "math-sprint"(m, rng) { const s = m.state; if (rng() < 0.005) m.act(s.ids[Math.floor(rng() * s.ids.length)], { text: String(rng() < 0.6 ? (s.op === "+" ? s.a + s.b : s.op === "-" ? s.a - s.b : s.a * s.b) : 1) }); },
};
