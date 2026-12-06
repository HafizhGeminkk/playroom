import { GameDef, fx } from "@/sdk/types";
import { bg, circle, pcolor, rrect, text, INK } from "@/sdk/draw";
import { cellAt, sidebar } from "@/sdk/kit";

const W = 960, H = 540, N = 8, C = 56, OX = 290, OY = 46;
// piece: 0 empty, 1/2 man of player 0/1, 3/4 king. Player 0 starts at the bottom and moves up.
type Move = { from: number; to: number; cap?: number };
type S = { ids: string[]; b: number[]; turn: number; sel: number | null; chain: number | null; done: boolean; idle: number };
const owner = (v: number) => (v ? (v - 1) % 2 : -1);
function movesFrom(b: number[], i: number): Move[] {
  const v = b[i], o = owner(v), c = i % N, r = Math.floor(i / N), out: Move[] = [];
  const dirs = v > 2 ? [-1, 1] : o === 0 ? [-1] : [1];
  for (const dr of dirs) for (const dc of [-1, 1]) {
    const x = c + dc, y = r + dr; if (x < 0 || y < 0 || x >= N || y >= N) continue;
    const t = b[y * N + x];
    if (!t) out.push({ from: i, to: y * N + x });
    else if (owner(t) !== o) { const x2 = x + dc, y2 = y + dr; if (x2 >= 0 && y2 >= 0 && x2 < N && y2 < N && !b[y2 * N + x2]) out.push({ from: i, to: y2 * N + x2, cap: y * N + x }); }
  }
  return out;
}
/** Legal moves for a player: captures are mandatory. */
export function legal(s: Pick<S, "b" | "turn" | "chain">): Move[] {
  const all: Move[] = [];
  s.b.forEach((v, i) => { if (owner(v) === s.turn && (s.chain === null || s.chain === i)) all.push(...movesFrom(s.b, i)); });
  const caps = all.filter((m) => m.cap !== undefined);
  if (s.chain !== null) return caps;
  return caps.length ? caps : all;
}
const game: GameDef<S> = {
  meta: {
    id: "checkers", name: "Checkers", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Classic draughts with forced captures, multi-jumps and kings.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "medium", minutes: 8,
    howTo: ["Tap a piece, then tap a highlighted square.", "Captures are mandatory and can chain.", "Reach the far row to crown a king. Capture or block everything to win."],
    style: "Wooden board", accent: "#9c6644",
  },
  W, H,
  init(players) {
    const b = new Array(N * N).fill(0);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if ((r + c) % 2) { if (r < 3) b[r * N + c] = 2; if (r > 4) b[r * N + c] = 1; }
    return { ids: players.map((p) => p.id), b, turn: 0, sel: null, chain: null, done: false, idle: 0 };
  },
  action(s, pid, a) {
    if (s.done || s.ids[s.turn] !== pid || !Number.isInteger(a.i) || a.i < 0 || a.i >= N * N) return;
    const moves = legal(s), m = s.sel !== null ? moves.find((m) => m.from === s.sel && m.to === a.i) : undefined;
    if (!m) { s.sel = moves.some((m) => m.from === a.i) ? a.i : s.chain; return; }
    s.b[m.to] = s.b[m.from]; s.b[m.from] = 0; s.idle++; fx(s, "drop");
    const row = Math.floor(m.to / N); let crowned = false;
    if (s.b[m.to] < 3 && row === (s.turn === 0 ? 0 : N - 1)) { s.b[m.to] += 2; crowned = true; }
    if (m.cap !== undefined) {
      s.b[m.cap] = 0; s.idle = 0; fx(s, "boom");
      if (!crowned && movesFrom(s.b, m.to).some((x) => x.cap !== undefined)) { s.chain = m.to; s.sel = m.to; return; }
    }
    s.chain = null; s.sel = null; s.turn = 1 - s.turn;
    if (!legal(s).length || s.idle >= 80) { s.done = true; fx(s, "win"); }
  },
  turn: (s) => (s.done ? null : s.ids[s.turn]),
  result(s) {
    if (!s.done) return null; const n = [0, 1].map((o) => s.b.filter((v) => owner(v) === o).length);
    const w = s.idle >= 80 ? null : s.ids[1 - s.turn];
    return { scores: { [s.ids[0]]: n[0], [s.ids[1]]: n[1] }, winners: w ? [w] : s.ids };
  },
  render(g, s, env) {
    bg(g, W, H, "#ede0d4"); const n = [0, 1].map((o) => s.b.filter((v) => owner(v) === o).length);
    sidebar(g, env, s.done ? null : s.ids[s.turn], { [s.ids[0]]: `${n[0]} left`, [s.ids[1]]: `${n[1]} left` }, s.chain !== null ? "Keep jumping!" : undefined);
    rrect(g, OX - 8, OY - 8, N * C + 16, N * C + 16, 14, "#7f5539");
    const mine = env.me === s.ids[s.turn] && !s.done, moves = mine ? legal(s) : [];
    for (let i = 0; i < N * N; i++) {
      const c = i % N, r = Math.floor(i / N), x = OX + c * C, y = OY + r * C, v = s.b[i];
      g.fillStyle = (r + c) % 2 ? "#9c6644" : "#e6ccb2"; g.fillRect(x, y, C, C);
      if (mine && s.sel === i) { g.fillStyle = "#ffe66d"; g.fillRect(x, y, C, C); }
      if (v) { circle(g, x + C / 2, y + C / 2 + 3, 21, INK, null); circle(g, x + C / 2, y + C / 2, 21, pcolor(env.players, s.ids[owner(v)])); if (v > 2) text(g, "♛", x + C / 2, y + C / 2 + 2, 26, "#fff", "center", INK); if (mine && s.sel === null && moves.some((m) => m.from === i)) circle(g, x + C / 2, y + C / 2, 25, undefined, "#ffe66d", 3); }
      if (mine && s.sel !== null && moves.some((m) => m.from === s.sel && m.to === i)) circle(g, x + C / 2, y + C / 2, 9, "#ffe66d");
    }
  },
  pointer(s, env, ev) { if (ev.type !== "down") return null; const c = cellAt(ev.x, ev.y, OX, OY, C, N); return c ? { i: c[1] * N + c[0] } : null; },
};
export default game;
