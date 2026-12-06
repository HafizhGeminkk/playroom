import { GameDef, clamp, dist, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, rrect, timer } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540, R = 16;
type S = { cd?: number; t: number; next: number; ps: { id: string; x: number; y: number; dx: number; dy: number; alive: boolean; at: number }[]; balls: { x: number; y: number; vx: number; vy: number; r: number; age: number }[] };

const game: GameDef<S> = {
  meta: {
    id: "dodge-arena", name: "Dodge Arena", category: "action", minPlayers: 1, maxPlayers: 4,
    description: "Cannonballs flood the arena. Keep moving, last blob rolling wins.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["Move with your stick or keys.", "New balls blink before they can hurt you.", "Outlast everyone else."],
    style: "Flat cartoon", accent: "#ff5a5f",
  },
  W, H,
  init: (players) => ({ t: 0, next: 1, balls: [], ps: ring(players, W / 2, H / 2, 120).map((p) => ({ ...p, dx: 0, dy: 1, alive: true, at: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t += dt;
    for (const p of s.ps) if (p.alive) {
      const i = inputs[p.id]; const l = Math.hypot(i.x, i.y) || 1; const k = Math.min(1, l);
      p.x = clamp(p.x + (i.x / l) * k * 270 * dt, R, W - R); p.y = clamp(p.y + (i.y / l) * k * 270 * dt, 50 + R, H - R);
      if (i.x || i.y) { p.dx = i.x / l; p.dy = i.y / l; }
    }
    s.next -= dt;
    if (s.next <= 0 && s.balls.length < 45) {
      s.next = Math.max(0.35, 1.6 - s.t / 40);
      const side = Math.floor(rng() * 4), sp = 150 + Math.min(200, s.t * 3), a = rng() * Math.PI * 2;
      s.balls.push({ x: side < 2 ? rng() * W : side === 2 ? 20 : W - 20, y: side === 0 ? 70 : side === 1 ? H - 20 : 60 + rng() * (H - 80), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 9 + rng() * 9, age: 0 });
    }
    for (const b of s.balls) {
      b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < b.r || b.x > W - b.r) { b.vx *= -1; b.x = clamp(b.x, b.r, W - b.r); }
      if (b.y < 50 + b.r || b.y > H - b.r) { b.vy *= -1; b.y = clamp(b.y, 50 + b.r, H - b.r); }
      if (b.age > 1) for (const p of s.ps) if (p.alive && dist(p.x, p.y, b.x, b.y) < R + b.r - 3) { p.alive = false; p.at = s.t; fx(s, "boom"); }
    }
  },
  result(s) {
    const alive = s.ps.filter((p) => p.alive);
    if (alive.length > (s.ps.length > 1 ? 1 : 0)) return null;
    const scores: Record<string, number> = {};
    for (const p of s.ps) scores[p.id] = Math.round(p.alive ? s.t + 5 : p.at);
    const best = Math.max(...Object.values(scores));
    return { scores, winners: alive.length ? alive.map((p) => p.id) : s.ps.filter((p) => scores[p.id] === best).map((p) => p.id) };
  },
  render(g, s, env) {
    bg(g, W, H, "#fff4d6"); rrect(g, 4, 46, W - 8, H - 50, 14, "#ffe9b0");
    for (const b of s.balls) { g.globalAlpha = b.age > 1 ? 1 : 0.35 + 0.3 * Math.sin(b.age * 30); circle(g, b.x, b.y, b.r, "#2b2d42"); circle(g, b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, "#fff", null); }
    g.globalAlpha = 1;
    for (const p of s.ps) { blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy, !p.alive); label(g, pname(env.players, p.id), p.x, p.y - R - 10); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.alive ? "●" : "✕"])), W, env.me);
    timer(g, s.t, W - 44, 24); drawCd(g, s, W, H);
  },
};
export default game;
