import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, circle, hud, label, pcolor, pname, rrect, timer, banner } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, R = 17, TIME = 80, GOAL = 7, TOP = 46;
const WALLS = [[220, 150, 30, 240], [710, 150, 30, 240], [400, 120, 160, 28], [400, 392, 160, 28], [455, 235, 50, 70]];
const SPAWN = [[90, 110, 0.6], [870, 430, 3.7], [870, 110, 2.5], [90, 430, -0.6]];
type S = { cd?: number; t: number; ps: { id: string; x: number; y: number; a: number; cool: number; dead: number; score: number; k: number }[]; bs: { x: number; y: number; vx: number; vy: number; o: number; b: number }[] };
const hit = (x: number, y: number, r: number) => x < r || x > W - r || y < TOP + r || y > H - r || WALLS.some(([wx, wy, ww, wh]) => x > wx - r && x < wx + ww + r && y > wy - r && y < wy + wh + r);

const game: GameDef<S> = {
  meta: {
    id: "tank-duel", name: "Tank Duel", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Steer, aim and bounce shells off the walls. One hit pops a tank.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["Left and right turn your tank, up drives forward, down reverses.", "Press A to fire. Shells bounce off walls twice.", "First to 7 hits, or the most when time runs out."],
    style: "Top-down toy tanks", accent: "#588157", buttons: { a: "Fire" },
  },
  W, H,
  init: (players) => ({ t: TIME, bs: [], ps: players.map((p, k) => ({ id: p.id, x: SPAWN[k][0], y: SPAWN[k][1], a: SPAWN[k][2], cool: 0, dead: 0, score: 0, k })) }),
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.t -= dt;
    for (const p of s.ps) {
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { [p.x, p.y, p.a] = SPAWN[p.k]; } continue; }
      const i = inputs[p.id]; p.a += i.x * 3.2 * dt; p.cool -= dt;
      const sp = -i.y * (i.y < 0 ? 190 : 110) * dt, nx = p.x + Math.cos(p.a) * sp, ny = p.y + Math.sin(p.a) * sp;
      if (!hit(nx, p.y, R)) p.x = nx; if (!hit(p.x, ny, R)) p.y = ny;
      if (i.a && p.cool <= 0 && s.bs.filter((b) => b.o === p.k).length < 3) { p.cool = 0.45; s.bs.push({ x: p.x + Math.cos(p.a) * (R + 8), y: p.y + Math.sin(p.a) * (R + 8), vx: Math.cos(p.a) * 380, vy: Math.sin(p.a) * 380, o: p.k, b: 2 }); fx(s, "shoot"); }
    }
    for (const b of s.bs) {
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (hit(nx, b.y, 4)) { b.vx = -b.vx; b.b--; } else b.x = nx;
      if (hit(b.x, ny, 4)) { b.vy = -b.vy; b.b--; } else b.y = ny;
      for (const p of s.ps) if (p.dead <= 0 && b.b >= 0 && Math.hypot(p.x - b.x, p.y - b.y) < R + 4 && (p.k !== b.o || b.b < 2)) { b.b = -1; p.dead = 1.5; if (p.k !== b.o) s.ps[b.o].score++; else p.score = Math.max(0, p.score - 1); fx(s, "boom"); }
    }
    s.bs = s.bs.filter((b) => b.b >= 0);
    s.t = clamp(s.t, 0, TIME);
  },
  result: (s) => (s.t <= 0 || s.ps.some((p) => p.score >= GOAL) ? byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.score]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#dad7cd"); for (const [x, y, w, h] of WALLS) rrect(g, x, y, w, h, 6, "#a3b18a");
    for (const p of s.ps) {
      if (p.dead > 0) { circle(g, p.x, p.y, R * (1.6 - p.dead), "#ffbe0b88", null); continue; }
      g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      rrect(g, -R, -R + 2, R * 2, R * 2 - 4, 5, pcolor(env.players, p.id)); rrect(g, 0, -4, R + 10, 8, 3, "#344e41"); circle(g, 0, 0, 8, "#344e41");
      g.restore(); label(g, pname(env.players, p.id), p.x, p.y - R - 12);
    }
    for (const b of s.bs) circle(g, b.x, b.y, 4, pcolor(env.players, s.ps[b.o].id), "#1b1b1f", 2);
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.score])), W, env.me); timer(g, s.t, W - 50, 70); drawCd(g, s, W, H);
    if (s.t <= 0) banner(g, "Time!", W, H);
  },
};
export default game;
