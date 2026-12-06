import { GameDef, fx } from "@/sdk/types";
import { bg, pcolor, rrect, text, INK } from "@/sdk/draw";
import { sidebar } from "@/sdk/kit";

const W = 960, H = 540, START = [3, 5, 7], SX = 300, SW = 80, RY = 130, RH = 120;
type S = { ids: string[]; rows: number[]; turn: number; win: number };

const game: GameDef<S> = {
  meta: {
    id: "last-stick", name: "Last Stick", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Three rows of sticks. Take as many as you like from one row. Whoever takes the very last stick wins.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "medium", minutes: 2,
    howTo: ["On your turn tap a stick: you take it and every stick to its right in that row.", "You must take at least one stick, and only from one row.", "Take the last stick on the table to win."],
    style: "Matchsticks", accent: "#e09f3e",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), rows: [...START], turn: 0, win: -1 }),
  action(s, pid, a) {
    if (s.win >= 0 || s.ids[s.turn] !== pid || !Number.isInteger(a.r) || !Number.isInteger(a.i) || a.r < 0 || a.r > 2 || a.i < 0 || a.i >= s.rows[a.r]) return;
    s.rows[a.r] = a.i; fx(s, "drop");
    if (s.rows.every((n) => n === 0)) { s.win = s.turn; fx(s, "win"); } else s.turn = 1 - s.turn;
  },
  turn: (s) => (s.win >= 0 ? null : s.ids[s.turn]),
  result: (s) => (s.win < 0 ? null : { scores: Object.fromEntries(s.ids.map((id, k) => [id, s.win === k ? 1 : 0])), winners: [s.ids[s.win]] }),
  render(g, s, env) {
    bg(g, W, H, "#fff3b0"); sidebar(g, env, s.win >= 0 ? null : s.ids[s.turn], {}, "Take the last stick");
    const c = s.win >= 0 ? INK : pcolor(env.players, s.ids[s.turn]);
    s.rows.forEach((n, r) => { for (let i = 0; i < START[r]; i++) { const x = SX + i * SW, y = RY + r * RH; if (i < n) { rrect(g, x + 30, y, 16, 86, 6, "#e09f3e"); rrect(g, x + 27, y - 8, 22, 22, 11, "#9e2a2b"); } else rrect(g, x + 30, y + 78, 16, 8, 4, "#00000022", null); } });
    text(g, s.win >= 0 ? "Table cleared!" : "Tap a stick to take it and all sticks right of it", 600, 500, 20, c, "center", "#fff");
  },
  pointer(s, env, ev) {
    if (ev.type !== "down" || !env.me) return null;
    const r = Math.floor((ev.y - RY + 17) / RH), i = Math.floor((ev.x - SX) / SW);
    return r >= 0 && r < 3 && i >= 0 && i < s.rows[r] && ev.y - RY + 17 - r * RH < 112 ? { r, i } : null;
  },
};
export default game;
