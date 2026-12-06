import { GameDef, fx } from "@/sdk/types";
import { bg, circle, pcolor, rrect, text, INK } from "@/sdk/draw";
import { cellAt, sidebar } from "@/sdk/kit";

const W = 960, H = 540, N = 8, C = 56, OX = 290, OY = 46;
type S = { ids: string[]; b: number[]; turn: number; done: boolean; passed: number };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function flips(b: number[], c: number, r: number, v: number): number[] {
  if (b[r * N + c]) return []; const out: number[] = [];
  for (const [dc, dr] of DIRS) { const line: number[] = []; let x = c + dc, y = r + dr; while (x >= 0 && y >= 0 && x < N && y < N && b[y * N + x] === 3 - v) { line.push(y * N + x); x += dc; y += dr; } if (line.length && x >= 0 && y >= 0 && x < N && y < N && b[y * N + x] === v) out.push(...line); }
  return out;
}
const canMove = (b: number[], v: number) => b.some((_, i) => flips(b, i % N, Math.floor(i / N), v).length > 0);
const count = (b: number[], v: number) => b.filter((x) => x === v).length;

const game: GameDef<S> = {
  meta: {
    id: "reversi", name: "Reversi", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Trap your opponent's discs between yours to flip them. Own the board at the end.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "medium", minutes: 6,
    howTo: ["Place a disc so that it sandwiches opponent discs in a line.", "Sandwiched discs flip to your colour. Legal moves are marked.", "If you cannot move, your turn is skipped. Most discs wins."],
    style: "Felt board", accent: "#2d6a4f",
  },
  W, H,
  init(players) { const b = new Array(N * N).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; return { ids: players.map((p) => p.id), b, turn: 0, done: false, passed: 0 }; },
  tick(s, _i, dt) { s.passed = Math.max(0, s.passed - dt); },
  action(s, pid, a) {
    if (s.done || s.ids[s.turn] !== pid || !Number.isInteger(a.c) || !Number.isInteger(a.r) || a.c < 0 || a.r < 0 || a.c >= N || a.r >= N) return;
    const v = s.turn + 1, f = flips(s.b, a.c, a.r, v); if (!f.length) return;
    s.b[a.r * N + a.c] = v; for (const i of f) s.b[i] = v; fx(s, "drop");
    if (canMove(s.b, 3 - v)) s.turn = 1 - s.turn; else if (canMove(s.b, v)) s.passed = 2; else { s.done = true; fx(s, "win"); }
  },
  turn: (s) => (s.done ? null : s.ids[s.turn]),
  result(s) { if (!s.done) return null; const a = count(s.b, 1), b = count(s.b, 2); return { scores: { [s.ids[0]]: a, [s.ids[1]]: b }, winners: a === b ? s.ids : [s.ids[a > b ? 0 : 1]] }; },
  render(g, s, env) {
    bg(g, W, H, "#d8f3dc"); sidebar(g, env, s.done ? null : s.ids[s.turn], { [s.ids[0]]: count(s.b, 1), [s.ids[1]]: count(s.b, 2) }, s.passed > 0 ? "No moves — turn skipped" : undefined);
    rrect(g, OX - 8, OY - 8, N * C + 16, N * C + 16, 14, "#1b4332");
    const mine = env.me === s.ids[s.turn];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = OX + c * C, y = OY + r * C, v = s.b[r * N + c]; rrect(g, x + 2, y + 2, C - 4, C - 4, 6, "#40916c", null);
      if (v) circle(g, x + C / 2, y + C / 2, 21, pcolor(env.players, s.ids[v - 1]));
      else if (!s.done && mine && flips(s.b, c, r, s.turn + 1).length) circle(g, x + C / 2, y + C / 2, 7, "#95d5b2", null);
    }
    if (s.done) text(g, "Board complete", OX + (N * C) / 2, H - 14, 20, INK);
  },
  pointer(s, env, ev) { if (ev.type !== "down") return null; const c = cellAt(ev.x, ev.y, OX, OY, C, N); return c ? { c: c[0], r: c[1] } : null; },
};
export default game;
