import { GameDef, fx } from "@/sdk/types";
import { bg, circle, pcolor, rrect, text, INK } from "@/sdk/draw";
import { sidebar } from "@/sdk/kit";

const W = 960, H = 540, COLS = 7, ROWS = 6, C = 68, OX = 300, OY = 100;
type S = { ids: string[]; b: number[]; turn: number; win: number[] | null; done: boolean; hover?: number };
function findWin(b: number[], v: number): number[] | null {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const cells = [0, 1, 2, 3].map((k) => [c + dc * k, r + dr * k]);
    if (cells.every(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS && b[y * COLS + x] === v)) return cells.map(([x, y]) => y * COLS + x);
  }
  return null;
}
const game: GameDef<S> = {
  meta: {
    id: "four-in-a-row", name: "Four in a Row", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Drop discs into the frame. Line up four before your opponent does.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "easy", minutes: 3,
    howTo: ["Tap a column to drop a disc.", "Connect four in a row: across, down or diagonally.", "A full board is a draw."],
    style: "Toy plastic", accent: "#1d4ed8",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), b: new Array(COLS * ROWS).fill(0), turn: 0, win: null, done: false }),
  action(s, pid, a) {
    if (s.done || s.ids[s.turn] !== pid || !Number.isInteger(a.c) || a.c < 0 || a.c >= COLS) return;
    let r = ROWS - 1; while (r >= 0 && s.b[r * COLS + a.c]) r--; if (r < 0) return;
    s.b[r * COLS + a.c] = s.turn + 1; fx(s, "drop");
    s.win = findWin(s.b, s.turn + 1);
    if (s.win) { s.done = true; fx(s, "win"); } else if (s.b.every(Boolean)) s.done = true; else s.turn = 1 - s.turn;
  },
  turn: (s) => (s.done ? null : s.ids[s.turn]),
  result(s) { if (!s.done) return null; const w = s.win ? s.ids[s.turn] : null; return { scores: { [s.ids[0]]: w === s.ids[0] ? 1 : 0, [s.ids[1]]: w === s.ids[1] ? 1 : 0 }, winners: w ? [w] : s.ids }; },
  render(g, s, env) {
    bg(g, W, H, "#fef9c3"); sidebar(g, env, s.done ? null : s.ids[s.turn], {});
    rrect(g, OX - 12, OY - 12, COLS * C + 24, ROWS * C + 24, 22, "#1d4ed8");
    s.b.forEach((v, i) => { const x = OX + (i % COLS) * C + C / 2, y = OY + Math.floor(i / COLS) * C + C / 2; circle(g, x, y, 27, v ? pcolor(env.players, s.ids[v - 1]) : "#fef9c3", INK, s.win?.includes(i) ? 6 : 3); if (s.win?.includes(i)) text(g, "★", x, y + 2, 26, "#fff"); });
    if (!s.done) text(g, "▼ tap a column", OX + (COLS * C) / 2, OY - 40, 22, INK);
  },
  pointer(s, env, ev) { if (ev.type !== "down") return null; const c = Math.floor((ev.x - OX) / C); return c >= 0 && c < COLS && ev.y > 40 ? { c } : null; },
};
export default game;
