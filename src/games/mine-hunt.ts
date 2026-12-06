import { GameDef, fx, shuffle } from "@/sdk/types";
import { bg, circle, pcolor, rrect, text, INK } from "@/sdk/draw";
import { cellAt, sidebar } from "@/sdk/kit";

const W = 960, H = 540, N = 10, C = 46, OX = 370, OY = 40, MINES = 21;
/** open[i]: -1 hidden, 0-8 neighbouring mines, 10 + seat = mine found by that seat */
type S = { ids: string[]; mines: boolean[]; open: number[]; turn: number; found: [number, number] };
const around = (i: number) => { const x = i % N, y = Math.floor(i / N), out: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = x + dx, cy = y + dy; if ((dx || dy) && cx >= 0 && cy >= 0 && cx < N && cy < N) out.push(cy * N + cx); } return out; };
const over = (s: { found: number[] }) => s.found[0] + s.found[1] >= MINES || Math.max(s.found[0], s.found[1]) > MINES / 2;

const game: GameDef<S, any> = {
  meta: {
    id: "mine-hunt", name: "Mine Hunt", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Minesweeper turned upside down: you want to hit the mines. Find more than your rival.",
    modes: ["online"], controls: ["pointer"], difficulty: "medium", minutes: 4,
    howTo: ["Tap a hidden square on your turn.", "Find a mine and you score it and go again. Otherwise the square shows how many mines touch it, and the turn passes.", "There are 21 mines. The first to find 11 wins."],
    style: "Blueprint grid", accent: "#3a86ff",
  },
  W, H,
  init(players, rng) { return { ids: players.map((p) => p.id), mines: shuffle(Array.from({ length: N * N }, (_, i) => i < MINES), rng), open: Array(N * N).fill(-1), turn: 0, found: [0, 0] }; },
  action(s, pid, a) {
    if (over(s) || s.ids[s.turn] !== pid || !Number.isInteger(a.i) || a.i < 0 || a.i >= N * N || s.open[a.i] !== -1) return;
    if (s.mines[a.i]) { s.open[a.i] = 10 + s.turn; s.found[s.turn]++; fx(s, over(s) ? "win" : "boom"); return; }
    const todo = [a.i];
    while (todo.length) { const i = todo.pop()!; if (s.open[i] !== -1) continue; const n = around(i).filter((j) => s.mines[j]).length; s.open[i] = n; if (!n) todo.push(...around(i).filter((j) => s.open[j] === -1)); }
    s.turn = 1 - s.turn; fx(s, "click");
  },
  view: (s) => ({ ids: s.ids, open: s.open, turn: s.turn, found: s.found }),
  turn: (s) => (over(s) ? null : s.ids[s.turn]),
  result: (s) => (over(s) ? { scores: { [s.ids[0]]: s.found[0], [s.ids[1]]: s.found[1] }, winners: s.found[0] === s.found[1] ? [...s.ids] : [s.ids[s.found[0] > s.found[1] ? 0 : 1]] } : null),
  render(g, v, env) {
    bg(g, W, H, "#e0f0ff"); sidebar(g, env, over(v) ? null : v.ids[v.turn], { [v.ids[0]]: v.found[0], [v.ids[1]]: v.found[1] }, `${MINES - v.found[0] - v.found[1]} mines left`);
    (v.open as number[]).forEach((o, i) => {
      const x = OX + (i % N) * C, y = OY + Math.floor(i / N) * C;
      rrect(g, x + 2, y + 2, C - 4, C - 4, 8, o === -1 ? "#3a86ff" : o >= 10 ? pcolor(env.players, v.ids[o - 10]) : "#fff", INK, 2);
      if (o >= 10) { circle(g, x + C / 2, y + C / 2, 10, INK, null); circle(g, x + C / 2 - 3, y + C / 2 - 3, 3, "#fff", null); } else if (o > 0) text(g, String(o), x + C / 2, y + C / 2 + 1, 22, ["", "#3a86ff", "#2a9d8f", "#e63946", "#7209b7", "#bc6c25", "#0077b6", INK, INK][o]);
    });
  },
  pointer(_v, env, ev) { if (ev.type !== "down" || !env.me) return null; const c = cellAt(ev.x, ev.y, OX, OY, C, N); return c ? { i: c[1] * N + c[0] } : null; },
};
export default game;
