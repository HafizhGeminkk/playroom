import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, circle, pcolor, rrect, text, INK } from "@/sdk/draw";
import { sidebar } from "@/sdk/kit";

const W = 960, H = 540, N = 5, C = 84, OX = 330, OY = 62; // N x N boxes
// h[r*N+c]: horizontal edge above box (c,r), r in 0..N; v[r*(N+1)+c]: vertical edge left of box (c,r), c in 0..N
type S = { ids: string[]; h: number[]; v: number[]; box: number[]; turn: number; score: number[] };
const boxDone = (s: S, c: number, r: number) => s.h[r * N + c] && s.h[(r + 1) * N + c] && s.v[r * (N + 1) + c] && s.v[r * (N + 1) + c + 1];

const game: GameDef<S> = {
  meta: {
    id: "dots-and-boxes", name: "Dots & Boxes", category: "strategy", minPlayers: 2, maxPlayers: 4,
    description: "Draw one line at a time. Close a box to claim it and move again.",
    modes: ["local", "online"], controls: ["pointer"], difficulty: "easy", minutes: 5,
    howTo: ["Tap between two dots to draw a line.", "Completing the fourth side of a box claims it and gives you another turn.", "Most boxes wins."],
    style: "Notebook doodle", accent: "#4361ee",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), h: new Array(N * (N + 1)).fill(0), v: new Array(N * (N + 1)).fill(0), box: new Array(N * N).fill(0), turn: 0, score: players.map(() => 0) }),
  action(s, pid, a) {
    if (s.ids[s.turn] !== pid || (a.k !== "h" && a.k !== "v") || !Number.isInteger(a.i) || a.i < 0 || a.i >= N * (N + 1)) return;
    const arr = a.k === "h" ? s.h : s.v; if (arr[a.i]) return;
    arr[a.i] = s.turn + 1; fx(s, "drop"); let got = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!s.box[r * N + c] && boxDone(s, c, r)) { s.box[r * N + c] = s.turn + 1; s.score[s.turn]++; got++; }
    if (got) fx(s, "win"); else s.turn = (s.turn + 1) % s.ids.length;
  },
  turn: (s) => s.ids[s.turn],
  result: (s) => (s.box.every(Boolean) ? byScore(Object.fromEntries(s.ids.map((id, i) => [id, s.score[i]]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#f8f9fa"); g.strokeStyle = "#dbe4ff"; g.lineWidth = 1; for (let y = 20; y < H; y += 24) { g.beginPath(); g.moveTo(250, y); g.lineTo(W, y); g.stroke(); }
    sidebar(g, env, s.ids[s.turn], Object.fromEntries(s.ids.map((id, i) => [id, `${s.score[i]} boxes`])));
    const col = (v: number) => pcolor(env.players, s.ids[v - 1]);
    s.box.forEach((v, i) => { if (v) { g.globalAlpha = 0.45; rrect(g, OX + (i % N) * C + 5, OY + Math.floor(i / N) * C + 5, C - 10, C - 10, 8, col(v), null); g.globalAlpha = 1; } });
    g.lineCap = "round";
    const line = (x1: number, y1: number, x2: number, y2: number, v: number) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = v ? 8 : 3; g.strokeStyle = v ? col(v) : "#ced4da"; g.stroke(); };
    for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) line(OX + c * C, OY + r * C, OX + (c + 1) * C, OY + r * C, s.h[r * N + c]);
    for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) line(OX + c * C, OY + r * C, OX + c * C, OY + (r + 1) * C, s.v[r * (N + 1) + c]);
    for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) circle(g, OX + c * C, OY + r * C, 7, INK, null);
    text(g, "tap between two dots", OX + (N * C) / 2, H - 14, 16, "#868e96");
  },
  pointer(s, env, ev) {
    if (ev.type !== "down") return null; const fx_ = (ev.x - OX) / C, fy = (ev.y - OY) / C;
    if (fx_ < -0.3 || fy < -0.3 || fx_ > N + 0.3 || fy > N + 0.3) return null;
    const dx = Math.abs(fx_ - Math.round(fx_)), dy = Math.abs(fy - Math.round(fy));
    if (dy < dx) { const r = Math.round(fy), c = Math.floor(fx_); return c >= 0 && c < N ? { k: "h", i: r * N + c } : null; }
    const c = Math.round(fx_), r = Math.floor(fy); return r >= 0 && r < N ? { k: "v", i: r * (N + 1) + c } : null;
  },
};
export default game;
