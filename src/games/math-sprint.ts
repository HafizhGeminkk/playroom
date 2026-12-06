import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, hud, pname, rrect, text, timer, INK } from "@/sdk/draw";

const W = 960, H = 540, ROUNDS = 10, ASK = 12, SHOW = 2;
type S = { ids: string[]; i: number; a: number; b: number; op: "+" | "-" | "×"; t: number; phase: "ask" | "show"; winner: string | null; scores: Record<string, number> };
const answer = (s: S) => (s.op === "+" ? s.a + s.b : s.op === "-" ? s.a - s.b : s.a * s.b);
function next(s: S, rng: () => number) { const k = Math.floor(rng() * 3), r = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1)); s.op = (["+", "-", "×"] as const)[k]; if (k === 2) { s.a = r(3, 12); s.b = r(3, 9); } else { s.a = r(12, 99); s.b = r(3, k === 1 ? s.a : 99); } s.t = 0; s.phase = "ask"; s.winner = null; }

const game: GameDef<S> = {
  meta: {
    id: "math-sprint", name: "Math Sprint", category: "party", minPlayers: 1, maxPlayers: 8,
    description: "Ten quick sums. The first right answer takes each one.",
    modes: ["online"], controls: ["text"], difficulty: "medium", minutes: 2,
    howTo: ["Work out the sum and type the answer, then press Send.", "The first correct answer scores, and faster is worth more.", "A wrong answer costs 3 points. 10 sums."],
    style: "Graph paper", accent: "#4361ee",
  },
  W, H,
  init(players, rng) { const ids = players.map((p) => p.id); const s: S = { ids, i: 0, a: 0, b: 0, op: "+", t: 0, phase: "ask", winner: null, scores: Object.fromEntries(ids.map((id) => [id, 0])) }; next(s, rng); return s; },
  tick(s, _i, dt, rng) {
    s.t += dt;
    if (s.phase === "ask" && s.t >= ASK) { s.phase = "show"; s.t = 0; fx(s, "wrong"); }
    else if (s.phase === "show" && s.t >= SHOW) { s.i++; if (s.i < ROUNDS) next(s, rng); }
  },
  action(s, pid, a) {
    if (s.phase !== "ask" || s.i >= ROUNDS || typeof a.text !== "string" || !(pid in s.scores) || !/^-?\d{1,5}$/.test(a.text.trim())) return;
    if (Number(a.text.trim()) === answer(s)) { s.winner = pid; s.scores[pid] += 20 - Math.floor(s.t); s.phase = "show"; s.t = 0; fx(s, "win"); }
    else { s.scores[pid] = Math.max(0, s.scores[pid] - 3); fx(s, "wrong"); }
  },
  result: (s) => (s.i >= ROUNDS ? byScore(s.scores) : null),
  render(g, s, env) {
    bg(g, W, H, "#edf2fb"); g.strokeStyle = "#c1d3fe"; g.lineWidth = 1; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    hud(g, env.players, s.scores, W, env.me); text(g, `Sum ${Math.min(s.i + 1, ROUNDS)} / ${ROUNDS}`, 60, 80, 22, INK, "left"); if (s.phase === "ask") timer(g, ASK - s.t, W - 80, 80);
    rrect(g, 180, 170, 600, 170, 24, "#fff"); text(g, `${s.a} ${s.op} ${s.b} = ${s.phase === "show" ? answer(s) : "?"}`, W / 2, 258, 84, "#4361ee", "center", INK);
    text(g, s.phase === "ask" ? "Type the answer below" : s.winner ? `${pname(env.players, s.winner)} got it!` : "Nobody got it", W / 2, 410, 30, INK);
  },
};
export default game;
