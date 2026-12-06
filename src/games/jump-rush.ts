import { GameDef, fx } from "@/sdk/types";
import { bg, blob, hud, label, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, R = 15, G = 1500, JUMP = 720;
type P = { id: string; x: number; y: number; vx: number; vy: number; alive: boolean; best: number; at: number };
type S = { cd?: number; t: number; cam: number; top: number; ps: P[]; plats: { x: number; y: number; w: number }[] };
// World y grows upward; screen y = H - (y - cam).

const game: GameDef<S> = {
  meta: {
    id: "jump-rush", name: "Jump Rush", category: "action", minPlayers: 1, maxPlayers: 4,
    description: "Bounce from cloud to cloud while the floor rises faster and faster.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["You bounce automatically. Steer left and right.", "The screen wraps around at the sides.", "Fall off the bottom and you're out. Highest climber wins."],
    style: "Hand-drawn sky", accent: "#4cc9f0",
  },
  W, H,
  init: (players) => ({ t: 0, cam: 0, top: 60, plats: [{ x: W / 2, y: 60, w: W }], ps: players.map((p, i) => ({ id: p.id, x: W / 2 + (i - (players.length - 1) / 2) * 120, y: 80, vx: 0, vy: JUMP, alive: true, best: 0, at: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t += dt;
    const lead = Math.max(...s.ps.filter((p) => p.alive).map((p) => p.y), 0);
    s.cam += (40 + s.t * 2.2) * dt; s.cam = Math.max(s.cam, lead - H * 0.62);
    while (s.top < s.cam + H + 100) { s.top += 80 + rng() * 60; s.plats.push({ x: 80 + rng() * (W - 160), y: s.top, w: Math.max(70, 150 - s.t * 0.8) }); }
    s.plats = s.plats.filter((p) => p.y > s.cam - 40);
    for (const p of s.ps) if (p.alive) {
      const i = inputs[p.id]; p.vx += (i.x * 420 - p.vx) * Math.min(1, 9 * dt); const py = p.y;
      p.vy -= G * dt; p.x = (p.x + p.vx * dt + W) % W; p.y += p.vy * dt;
      if (p.vy < 0) for (const pl of s.plats) if (py - R >= pl.y && p.y - R <= pl.y && Math.abs(p.x - pl.x) < pl.w / 2 + R * 0.6) { p.y = pl.y + R; p.vy = JUMP; fx(s, "jump"); break; }
      p.best = Math.max(p.best, p.y);
      if (p.y < s.cam - 30) { p.alive = false; p.at = s.t; fx(s, "boom"); }
    }
  },
  result(s) {
    const alive = s.ps.filter((p) => p.alive);
    if (alive.length > (s.ps.length > 1 ? 1 : 0)) return null;
    const scores: Record<string, number> = {}; for (const p of s.ps) scores[p.id] = Math.round(p.best / 10) + (p.alive ? 50 : 0);
    const best = Math.max(...Object.values(scores));
    return { scores, winners: alive.length ? alive.map((p) => p.id) : s.ps.filter((p) => scores[p.id] === best).map((p) => p.id) };
  },
  render(g, s, env) {
    bg(g, W, H, "#bde0fe"); const sy = (y: number) => H - (y - s.cam);
    for (let i = 0; i < 9; i++) { const y = ((i * 190 - s.cam * 0.3) % 700 + 700) % 700 - 80; rrect(g, (i * 263) % W - 60, y, 130, 36, 18, "#e2f1ff", null); }
    for (const pl of s.plats) { rrect(g, pl.x - pl.w / 2, sy(pl.y), pl.w, 16, 8, pl.w >= W ? "#80b918" : "#fff"); }
    for (const p of s.ps) if (p.alive) { blob(g, p.x, sy(p.y), R, pcolor(env.players, p.id), Math.sign(p.vx), p.vy > 0 ? -1 : 1); label(g, pname(env.players, p.id), p.x, sy(p.y) - R - 10); }
    g.fillStyle = "#ff5a5f"; for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 12, H - 14); g.lineTo(x + 24, H); g.fill(); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.alive ? `${Math.round(p.best / 10)}m` : "✕"])), W, env.me);
    text(g, `${Math.round(s.cam / 10)} m`, W - 50, 60, 20, INK); drawCd(g, s, W, H);
  },
};
export default game;
