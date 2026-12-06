import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, pname, rrect, text, INK } from "@/sdk/draw";
import { cellAt } from "@/sdk/kit";

const W = 960, H = 540, N = 8, C = 42, LX = 90, RX = 534, OY = 130, FLEET = [4, 3, 2, 2];
type S = { ids: string[]; ships: number[][]; shots: number[][]; turn: number; left: number[]; done: boolean };
function place(rng: () => number): number[] {
  const b = new Array(N * N).fill(0);
  FLEET.forEach((len, k) => { for (let tries = 0; tries < 500; tries++) {
    const hz = rng() < 0.5, x = Math.floor(rng() * (hz ? N - len + 1 : N)), y = Math.floor(rng() * (hz ? N : N - len + 1));
    const cells = Array.from({ length: len }, (_, i) => (y + (hz ? 0 : i)) * N + x + (hz ? i : 0));
    if (cells.every((c) => !b[c])) { cells.forEach((c) => (b[c] = k + 1)); return; }
  } });
  return b;
}
const game: GameDef<S, any> = {
  meta: {
    id: "sea-battle", name: "Sea Battle", category: "strategy", minPlayers: 2, maxPlayers: 2,
    description: "Hidden fleets on an 8×8 sea. Call your shots and sink them all.",
    modes: ["online"], controls: ["pointer"], difficulty: "medium", minutes: 4,
    howTo: ["Fleets are placed for you. Your ships are on the left board.", "On your turn tap a square on the right board to fire.", "A hit gives you another shot. Sink all four ships to win."],
    style: "Naval chart", accent: "#1d4e89",
  },
  W, H,
  init(players, rng) { const ships = [place(rng), place(rng)]; return { ids: players.map((p) => p.id), ships, shots: [new Array(N * N).fill(0), new Array(N * N).fill(0)], turn: 0, left: ships.map((b) => b.filter(Boolean).length), done: false }; },
  action(s, pid, a) {
    const k = s.ids.indexOf(pid);
    if (s.done || k !== s.turn || !Number.isInteger(a.i) || a.i < 0 || a.i >= N * N || s.shots[k][a.i]) return;
    if (s.ships[1 - k][a.i]) { s.shots[k][a.i] = 2; s.left[1 - k]--; fx(s, "boom"); if (!s.left[1 - k]) s.done = true; } else { s.shots[k][a.i] = 1; s.turn = 1 - k; fx(s, "drop"); }
  },
  turn: (s) => (s.done ? null : s.ids[s.turn]),
  // Each player only ever receives their own fleet.
  view(s, pid) { return { ...s, ships: s.ships.map((b, k) => (s.ids[k] === pid || s.done ? b : null)) }; },
  result: (s) => (s.done ? byScore({ [s.ids[0]]: 11 - s.left[1], [s.ids[1]]: 11 - s.left[0] }) : null),
  render(g, v, env) {
    bg(g, W, H, "#14213d");
    const me = env.me ? v.ids.indexOf(env.me) : -1, boards = me < 0 ? [0, 1] : [me, 1 - me];
    text(g, v.done ? "Fleet destroyed!" : `${pname(env.players, v.ids[v.turn])}${v.turn === me ? " — your shot" : " is aiming…"}`, W / 2, 40, 28, "#fff", "center", INK);
    boards.forEach((d, side) => {
      const ox = side ? RX : LX, ships: number[] | null = v.ships[d], shots: number[] = v.shots[1 - d];
      text(g, me < 0 ? `${pname(env.players, v.ids[d])}'s sea` : side ? "Enemy waters" : "Your fleet", ox + (N * C) / 2, 100, 20, "#fca311");
      for (let i = 0; i < N * N; i++) {
        const x = ox + (i % N) * C, y = OY + Math.floor(i / N) * C;
        rrect(g, x + 1, y + 1, C - 2, C - 2, 6, ships && ships[i] ? "#8d99ae" : "#3a6ea5", side && me >= 0 && v.turn === me && !v.done ? "#e5e5e5" : INK, 2);
        if (shots[i] === 2) { text(g, "✸", x + C / 2, y + C / 2 + 1, 30, "#ff5a5f", "center", INK); } else if (shots[i] === 1) { g.fillStyle = "#e5e5e5"; g.beginPath(); g.arc(x + C / 2, y + C / 2, 6, 0, 7); g.fill(); }
      }
      text(g, `${v.left[d]} ship squares left`, ox + (N * C) / 2, OY + N * C + 24, 18, "#e5e5e5");
    });
  },
  pointer(v, env, ev) { if (ev.type !== "down" || !env.me) return null; const c = cellAt(ev.x, ev.y, RX, OY, C, N); return c ? { i: c[1] * N + c[0] } : null; },
};
export default game;
