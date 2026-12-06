import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, hud, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { cellAt } from "@/sdk/kit";

const W = 960, H = 540, N = 4, C = 100, OX = 280, OY = 100, TARGETS = 20, LIFE = 2.5;
type S = { ids: string[]; n: number; cell: number; t: number; gap: number; last: { cell: number; by: string | null } | null; scores: Record<string, number> };

const game: GameDef<S> = {
  meta: {
    id: "tap-rush", name: "Tap Rush", category: "party", minPlayers: 1, maxPlayers: 8,
    description: "One tile lights up. Whoever taps it first takes the point.",
    modes: ["online"], controls: ["pointer"], difficulty: "easy", minutes: 1,
    howTo: ["Wait for a tile to light up, then tap it on your own screen.", "The first player to hit it scores a point.", "Tapping a dark tile costs a point. 20 tiles."],
    style: "Light-up tiles", accent: "#ffd60a",
  },
  W, H,
  init(players) { const ids = players.map((p) => p.id); return { ids, n: 0, cell: -1, t: 0, gap: 2.5, last: null, scores: Object.fromEntries(ids.map((id) => [id, 0])) }; },
  tick(s, _i, dt, rng) {
    if (s.n >= TARGETS && s.cell < 0) { s.gap -= dt; return; }
    if (s.cell < 0) { s.gap -= dt; if (s.gap <= 0) { s.cell = Math.floor(rng() * N * N); s.t = 0; s.n++; fx(s, "tick"); } }
    else { s.t += dt; if (s.t > LIFE) { s.last = { cell: s.cell, by: null }; s.cell = -1; s.gap = 0.6 + rng() * 1.4; } }
  },
  action(s, pid, a, rng) {
    if (!(pid in s.scores) || !Number.isInteger(a.i) || a.i < 0 || a.i >= N * N) return;
    if (s.cell < 0) return;
    if (a.i === s.cell) { s.scores[pid]++; s.last = { cell: s.cell, by: pid }; s.cell = -1; s.gap = 0.6 + rng() * 1.4; fx(s, "win"); }
    else { s.scores[pid] = Math.max(0, s.scores[pid] - 1); fx(s, "wrong"); }
  },
  result: (s) => (s.n >= TARGETS && s.cell < 0 && s.gap < -1 ? byScore(s.scores) : null),
  render(g, s, env) {
    bg(g, W, H, "#001d3d"); hud(g, env.players, s.scores, W, env.me);
    for (let i = 0; i < N * N; i++) { const x = OX + (i % N) * C, y = OY + Math.floor(i / N) * C, on = i === s.cell, was = s.cell < 0 && s.last?.cell === i; rrect(g, x + 5, y + 5, C - 10, C - 10, 16, on ? "#ffd60a" : was && s.last!.by ? pcolor(env.players, s.last!.by) : "#003566", on ? "#fff" : INK, on ? 6 : 3); }
    text(g, `${Math.min(s.n, TARGETS)} / ${TARGETS}`, 140, 270, 40, "#fff", "center", INK);
    if (s.cell < 0 && s.last) text(g, s.last.by ? `${pname(env.players, s.last.by).slice(0, 10)}!` : "Too slow", 820, 270, 28, "#ffd60a", "center", INK);
  },
  pointer(_s, env, ev) { if (ev.type !== "down" || !env.me) return null; const c = cellAt(ev.x, ev.y, OX, OY, C, N); return c ? { i: c[1] * N + c[0] } : null; },
};
export default game;
