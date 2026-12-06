import { GameDef, byScore, dist, fx } from "@/sdk/types";
import { bg, circle, hud, label, pcolor, pname, timer, INK } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540;
type Ship = { id: string; x: number; y: number; vx: number; vy: number; ang: number; cool: number; dead: number; score: number };
type S = { cd?: number; time: number; ps: Ship[]; shots: { x: number; y: number; vx: number; vy: number; o: string; life: number }[]; rocks: { x: number; y: number; vx: number; vy: number; r: number }[] };
const wrap = (o: { x: number; y: number }) => { o.x = (o.x + W) % W; o.y = (o.y + H) % H; };

const game: GameDef<S> = {
  meta: {
    id: "space-blaster", name: "Space Blaster", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Drift through an asteroid field and out-shoot your friends in 90 seconds.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["Steer with the stick; your ship drifts.", "A fires. A hit scores 1 point.", "Asteroids destroy ships. Space wraps around the edges."],
    style: "Neon vector", accent: "#00f5d4", buttons: { a: "Fire" },
  },
  W, H,
  init: (players, rng) => ({
    time: 90, shots: [],
    ps: ring(players, W / 2, H / 2, 180).map((p, i) => ({ ...p, vx: 0, vy: 0, ang: (i / players.length) * Math.PI * 2 + Math.PI / 2, cool: 0, dead: 0, score: 0 })),
    rocks: Array.from({ length: 5 }, () => ({ x: rng() * W, y: rng() * H, vx: (rng() - 0.5) * 80, vy: (rng() - 0.5) * 80, r: 18 + rng() * 22 })),
  }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.time -= dt;
    for (const p of s.ps) {
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.x = rng() * W; p.y = rng() * H; p.vx = p.vy = 0; } continue; }
      const i = inputs[p.id];
      if (i.x || i.y) { p.ang = Math.atan2(i.y, i.x); p.vx += Math.cos(p.ang) * 420 * dt; p.vy += Math.sin(p.ang) * 420 * dt; }
      p.vx *= 1 - 1.2 * dt; p.vy *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; wrap(p);
      p.cool -= dt;
      if (i.a && p.cool <= 0) { p.cool = 0.28; fx(s, "shoot"); s.shots.push({ x: p.x + Math.cos(p.ang) * 18, y: p.y + Math.sin(p.ang) * 18, vx: Math.cos(p.ang) * 560 + p.vx, vy: Math.sin(p.ang) * 560 + p.vy, o: p.id, life: 0.9 }); }
    }
    for (const r of s.rocks) { r.x += r.vx * dt; r.y += r.vy * dt; wrap(r); for (const p of s.ps) if (p.dead <= 0 && dist(p.x, p.y, r.x, r.y) < r.r + 10) { p.dead = 1.5; fx(s, "boom"); } }
    for (const b of s.shots) {
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; wrap(b);
      for (const r of s.rocks) if (dist(b.x, b.y, r.x, r.y) < r.r) b.life = 0;
      for (const p of s.ps) if (b.life > 0 && p.id !== b.o && p.dead <= 0 && dist(p.x, p.y, b.x, b.y) < 15) { b.life = 0; p.dead = 1.5; fx(s, "boom"); const o = s.ps.find((q) => q.id === b.o); if (o) o.score++; }
    }
    s.shots = s.shots.filter((b) => b.life > 0);
  },
  result: (s) => (s.time > 0 ? null : byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.score])))),
  render(g, s, env) {
    bg(g, W, H, "#0b0b1e");
    for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? "#39396b" : "#8e8ed6"; g.fillRect((i * 173) % W, (i * 311) % H, 2, 2); }
    for (const r of s.rocks) circle(g, r.x, r.y, r.r, "#1a1a3a", "#9d4edd", 3);
    g.shadowBlur = 12;
    for (const b of s.shots) { g.shadowColor = pcolor(env.players, b.o); circle(g, b.x, b.y, 4, "#fff", null); }
    for (const p of s.ps) {
      if (p.dead > 0) continue;
      const c = pcolor(env.players, p.id); g.shadowColor = c;
      g.save(); g.translate(p.x, p.y); g.rotate(p.ang); g.beginPath(); g.moveTo(18, 0); g.lineTo(-12, -11); g.lineTo(-6, 0); g.lineTo(-12, 11); g.closePath();
      g.fillStyle = "#0b0b1e"; g.fill(); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); g.restore();
    }
    g.shadowBlur = 0;
    for (const p of s.ps) if (p.dead <= 0) label(g, pname(env.players, p.id), p.x, p.y - 26, INK);
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.score])), W, env.me); timer(g, s.time, W - 44, 60); drawCd(g, s, W, H);
  },
};
export default game;
