import { GameDef, fx } from "@/sdk/types";
import { bg, circle, pcolor, rrect, INK } from "@/sdk/draw";
import { cellAt, sidebar } from "@/sdk/kit";

const W = 960, H = 540, N = 13, C = 36, OX = 290, OY = 36;
type S = { ids: string[]; b: number[]; turn: number; win: number; line: number[]; moves: number };
function check(b: number[], i: number): number[] {
  const x = i % N, y = Math.floor(i / N), v = b[i];
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const line = [i];
    for (const d of [1, -1]) for (let k = 1; k < 5; k++) { const cx = x + dx * k * d, cy = y + dy * k * d; if (cx < 0 || cy < 0 || cx >= N || cy >= N || b[cy * N + cx] !== v) break; line.push(cy * N + cx); }
    if (line.length >= 5) return line;
  }
  return [];
}

const game: GameDef<S> = {
  meta: {
    id: "five-in-a-row", name: "Five in a Row", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Place stones on a big board. Five in an unbroken line wins.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "medium", minutes: 5,
    howTo: ["Take turns tapping an empty point to place a stone.", "Line up five of your stones across, down or diagonally to win.", "Block your rival's open rows of three before they grow."],
    style: "Wood and stones", accent: "#dda15e",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), b: Array(N * N).fill(-1), turn: 0, win: -1, line: [], moves: 0 }),
  action(s, pid, a) {
    if (s.win >= 0 || s.moves >= N * N || s.ids[s.turn] !== pid || !Number.isInteger(a.i) || a.i < 0 || a.i >= N * N || s.b[a.i] !== -1) return;
    s.b[a.i] = s.turn; s.moves++; fx(s, "drop");
    const line = check(s.b, a.i); if (line.length) { s.win = s.turn; s.line = line; fx(s, "win"); } else s.turn = 1 - s.turn;
  },
  turn: (s) => (s.win >= 0 || s.moves >= N * N ? null : s.ids[s.turn]),
  result(s) {
    if (s.win < 0 && s.moves < N * N) return null;
    return { scores: Object.fromEntries(s.ids.map((id, k) => [id, s.win === k ? 1 : 0])), winners: s.win >= 0 ? [s.ids[s.win]] : [...s.ids] };
  },
  render(g, s, env) {
    bg(g, W, H, "#fefae0"); sidebar(g, env, s.win >= 0 ? null : s.ids[s.turn], {}, "5 in a line wins");
    rrect(g, OX - 10, OY - 10, N * C + 20, N * C + 20, 12, "#dda15e"); g.strokeStyle = INK; g.lineWidth = 1.5;
    for (let k = 0; k < N; k++) { g.beginPath(); g.moveTo(OX + C / 2, OY + k * C + C / 2); g.lineTo(OX + N * C - C / 2, OY + k * C + C / 2); g.moveTo(OX + k * C + C / 2, OY + C / 2); g.lineTo(OX + k * C + C / 2, OY + N * C - C / 2); g.stroke(); }
    s.b.forEach((v, i) => { if (v >= 0) circle(g, OX + (i % N) * C + C / 2, OY + Math.floor(i / N) * C + C / 2, 15, pcolor(env.players, s.ids[v]), s.line.includes(i) ? "#fff" : INK, s.line.includes(i) ? 5 : 3); });
  },
  pointer(_s, env, ev) { if (ev.type !== "down" || !env.me) return null; const c = cellAt(ev.x, ev.y, OX, OY, C, N); return c ? { i: c[1] * N + c[0] } : null; },
};
export default game;
