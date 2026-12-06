import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, pcolor, rrect, text, INK } from "@/sdk/draw";
import { cellAt, sidebar } from "@/sdk/kit";

const W = 960, H = 540, OX = 300, OY = 70, C = 130, GOAL = 3;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
type S = { ids: string[]; b: number[]; turn: number; wins: number[]; line: number[] | null; pause: number; first: number };

const game: GameDef<S> = {
  meta: {
    id: "tic-tac-toe", name: "Tic Tac Toe", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "The classic, as a race: first to win 3 boards takes the match.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "easy", minutes: 2,
    howTo: ["Tap an empty square on your turn.", "Three in a row wins the board.", "The starting player alternates. First to 3 boards wins."],
    style: "Chalkboard", accent: "#577590",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), b: new Array(9).fill(0), turn: 0, wins: [0, 0], line: null, pause: 0, first: 0 }),
  tick(s, _i, dt) { if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0 && Math.max(...s.wins) < GOAL) { s.b = new Array(9).fill(0); s.line = null; s.first = 1 - s.first; s.turn = s.first; } } },
  action(s, pid, a) {
    if (s.pause > 0 || s.ids[s.turn] !== pid || !Number.isInteger(a.i) || a.i < 0 || a.i > 8 || s.b[a.i]) return;
    s.b[a.i] = s.turn + 1; fx(s, "drop");
    const l = LINES.find((l) => l.every((k) => s.b[k] === s.turn + 1));
    if (l) { s.line = l; s.wins[s.turn]++; s.pause = 1.6; fx(s, "win"); } else if (s.b.every(Boolean)) s.pause = 1.2; else s.turn = 1 - s.turn;
  },
  turn: (s) => (s.pause > 0 ? null : s.ids[s.turn]),
  result: (s) => (Math.max(...s.wins) >= GOAL && s.pause <= 0 ? byScore({ [s.ids[0]]: s.wins[0], [s.ids[1]]: s.wins[1] }) : null),
  render(g, s, env) {
    bg(g, W, H, "#2f3e46"); sidebar(g, env, s.pause > 0 ? null : s.ids[s.turn], { [s.ids[0]]: `✕  ${s.wins[0]}`, [s.ids[1]]: `◯  ${s.wins[1]}` }, `First to ${GOAL}`);
    g.strokeStyle = "#cad2c5"; g.lineWidth = 8; g.lineCap = "round";
    for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(OX + i * C, OY + 6); g.lineTo(OX + i * C, OY + 3 * C - 6); g.moveTo(OX + 6, OY + i * C); g.lineTo(OX + 3 * C - 6, OY + i * C); g.stroke(); }
    s.b.forEach((v, i) => { if (!v) return; const x = OX + (i % 3) * C + C / 2, y = OY + Math.floor(i / 3) * C + C / 2; if (s.line?.includes(i)) rrect(g, x - 56, y - 56, 112, 112, 16, "#52796f", null); text(g, v === 1 ? "✕" : "◯", x, y + 4, 84, pcolor(env.players, s.ids[v - 1]), "center", INK); });
    if (s.pause > 0 && !s.line) text(g, "Draw!", OX + 1.5 * C, OY + 3 * C + 40, 30, "#fff");
  },
  pointer(s, env, ev) { if (ev.type !== "down") return null; const c = cellAt(ev.x, ev.y, OX, OY, C, 3); return c ? { i: c[1] * 3 + c[0] } : null; },
};
export default game;
