import { GameDef, byScore, clamp, dist, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540, C = 30, GW = 32, GH = 16, OY = 54, R = 14;
type P = { id: string; x: number; y: number; dx: number; dy: number };
type S = { cd?: number; time: number; grid: number[]; ps: P[]; bomb: { x: number; y: number } | null; nb: number };
const count = (s: S) => { const c = s.ps.map(() => 0); for (const v of s.grid) if (v) c[v - 1]++; return c; };

const game: GameDef<S> = {
  meta: {
    id: "paint-party", name: "Paint Party", category: "party", minPlayers: 2, maxPlayers: 4,
    description: "Roll around and paint the floor your colour. Most tiles after 60 seconds wins.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Every tile you roll over turns your colour.", "Paint over your rivals' tiles to steal them.", "Grab a paint bucket to splash a big area at once."],
    style: "Messy paint", accent: "#ff006e",
  },
  W, H,
  init: (players) => ({ time: 60, grid: new Array(GW * GH).fill(0), bomb: null, nb: 5, ps: ring(players, W / 2, OY + (GH * C) / 2, 170).map((p) => ({ ...p, dx: 0, dy: 1 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.time -= dt; s.nb -= dt;
    if (!s.bomb && s.nb <= 0) s.bomb = { x: 60 + rng() * (W - 120), y: OY + 40 + rng() * (GH * C - 80) };
    s.ps.forEach((p, idx) => {
      const i = inputs[p.id], l = Math.hypot(i.x, i.y) || 1;
      p.x = clamp(p.x + (i.x / l) * Math.min(1, l) * 290 * dt, R, W - R); p.y = clamp(p.y + (i.y / l) * Math.min(1, l) * 290 * dt, OY + R, OY + GH * C - R);
      if (i.x || i.y) { p.dx = i.x / l; p.dy = i.y / l; }
      const cx = Math.floor(p.x / C), cy = Math.floor((p.y - OY) / C); s.grid[cy * GW + cx] = idx + 1;
      if (s.bomb && dist(p.x, p.y, s.bomb.x, s.bomb.y) < R + 16) {
        const bx = Math.floor(s.bomb.x / C), by = Math.floor((s.bomb.y - OY) / C);
        for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) if (x >= 0 && y >= 0 && x < GW && y < GH && Math.hypot(x - bx, y - by) < 3.6) s.grid[y * GW + x] = idx + 1;
        s.bomb = null; s.nb = 5 + rng() * 4; fx(s, "boom");
      }
    });
  },
  result(s) { if (s.time > 0) return null; const c = count(s); return byScore(Object.fromEntries(s.ps.map((p, i) => [p.id, c[i]]))); },
  render(g, s, env) {
    bg(g, W, H, "#fffcf2"); const cols = s.ps.map((p) => pcolor(env.players, p.id));
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = s.grid[y * GW + x]; g.fillStyle = v ? cols[v - 1] : (x + y) % 2 ? "#f3eee0" : "#ebe5d3"; g.globalAlpha = v ? 0.85 : 1; g.fillRect(x * C, OY + y * C, C + 0.5, C + 0.5); }
    g.globalAlpha = 1;
    if (s.bomb) { circle(g, s.bomb.x, s.bomb.y, 15 + Math.sin(env.t * 6) * 2, "#fff"); text(g, "🪣", s.bomb.x, s.bomb.y + 1, 20); }
    for (const p of s.ps) { blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy); label(g, pname(env.players, p.id), p.x, p.y - R - 10); }
    const c = count(s); hud(g, env.players, Object.fromEntries(s.ps.map((p, i) => [p.id, c[i]])), W, env.me); timer(g, s.time, W - 44, 28); drawCd(g, s, W, H);
    if (s.time < 10 && s.time > 0) text(g, "HURRY!", W / 2, 80, 28, "#ff006e", "center", INK);
  },
};
export default game;
