import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, timer, text, INK } from "@/sdk/draw";
import { counting, drawCd, ring, scores } from "@/sdk/kit";

const W = 960, H = 540, R = 18, ZR = 75, TIME = 60, TOP = 50;
type P = { id: string; x: number; y: number; vx: number; vy: number; dx: number; dy: number; cool: number; acc: number; score: number; held: boolean };
type S = { cd?: number; t: number; zx: number; zy: number; tx: number; ty: number; move: number; ps: P[] };

const game: GameDef<S> = {
  meta: {
    id: "king-of-the-hill", name: "King of the Hill", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Hold the glowing zone alone to score. Shove everyone else out.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Stand in the zone to score. It only pays out when you are alone in it.", "Press A to shove nearby players away.", "The zone moves every few seconds. Most points after 60 seconds wins."],
    style: "Neon playground", accent: "#9b5de5", buttons: { a: "Shove" },
  },
  W, H,
  init: (players) => ({ t: TIME, zx: W / 2, zy: H / 2 + 20, tx: W / 2, ty: H / 2 + 20, move: 7, ps: ring(players, W / 2, H / 2 + 20, 200).map((p) => ({ ...p, vx: 0, vy: 0, dx: 0, dy: 1, cool: 0, acc: 0, score: 0, held: false })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t -= dt; s.move -= dt;
    if (s.move <= 0) { s.move = 7; s.tx = 120 + rng() * (W - 240); s.ty = TOP + 100 + rng() * (H - TOP - 200); fx(s, "pass"); }
    s.zx += (s.tx - s.zx) * Math.min(1, dt * 2); s.zy += (s.ty - s.zy) * Math.min(1, dt * 2);
    for (const p of s.ps) {
      const i = inputs[p.id], l = Math.hypot(i.x, i.y); p.cool -= dt;
      if (l > 0.1) { p.dx = i.x / l; p.dy = i.y / l; }
      if (i.a && !p.held && p.cool <= 0) {
        p.cool = 0.9; fx(s, "dash");
        for (const q of s.ps) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (q !== p && d < 90) { const k = 520 / (d || 1); q.vx += (q.x - p.x) * k; q.vy += (q.y - p.y) * k; } }
      }
      p.held = i.a;
      p.vx *= Math.pow(0.02, dt); p.vy *= Math.pow(0.02, dt);
      p.x = clamp(p.x + (i.x * 230 + p.vx) * dt, R, W - R); p.y = clamp(p.y + (i.y * 230 + p.vy) * dt, TOP + R, H - R);
    }
    const inside = s.ps.filter((p) => Math.hypot(p.x - s.zx, p.y - s.zy) < ZR);
    if (inside.length === 1) { const p = inside[0]; p.acc += dt; while (p.acc >= 0.25) { p.acc -= 0.25; p.score++; } }
  },
  result: (s) => (s.t <= 0 ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#240046");
    const inside = s.ps.filter((p) => Math.hypot(p.x - s.zx, p.y - s.zy) < ZR);
    circle(g, s.zx, s.zy, ZR + Math.sin(env.t * 4) * 4, inside.length === 1 ? pcolor(env.players, inside[0].id) + "88" : "#ffffff33", "#fee440", 5);
    text(g, inside.length > 1 ? "Contested!" : "", s.zx, s.zy - ZR - 16, 18, "#fee440", "center", INK);
    for (const p of s.ps) { if (p.cool > 0.7) circle(g, p.x, p.y, 90 * (1 - (p.cool - 0.7) / 0.2), undefined, "#fff", 3); blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy); label(g, pname(env.players, p.id), p.x, p.y - R - 12); }
    hud(g, env.players, scores(s.ps), W, env.me); timer(g, s.t, W - 50, 70); drawCd(g, s, W, H);
  },
};
export default game;
