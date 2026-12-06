import { GameDef, byScore, dist, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, text, INK } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540, CX = 480, CY = 290, R = 20, GOAL = 3;
type P = { id: string; x: number; y: number; vx: number; vy: number; alive: boolean; dash: number; wins: number };
type S = { cd?: number; rad: number; ps: P[]; pause: number };
function reset(s: S) { s.rad = 230; s.cd = 2; const n = s.ps.length; s.ps.forEach((p, i) => { const a = (i / n) * Math.PI * 2; Object.assign(p, { x: CX + Math.cos(a) * 130, y: CY + Math.sin(a) * 130, vx: 0, vy: 0, alive: true, dash: 0 }); }); }

const game: GameDef<S> = {
  meta: {
    id: "knockout-arena", name: "Knockout Arena", category: "physics", minPlayers: 2, maxPlayers: 4,
    description: "Sumo on a shrinking ice disc. Shove everyone else over the edge.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 3,
    howTo: ["Slide around — the ice has momentum.", "Press A to dash and bump rivals hard.", "Last blob on the disc wins the round. First to 3 rounds wins."],
    style: "Icy physics toy", accent: "#48cae4", buttons: { a: "Dash" },
  },
  W, H,
  init(players) { const s: S = { rad: 230, pause: 0, ps: ring(players, CX, CY, 130).map((p) => ({ ...p, vx: 0, vy: 0, alive: true, dash: 0, wins: 0 })) }; s.cd = 3; return s; },
  tick(s, inputs, dt) {
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0 && !s.ps.some((p) => p.wins >= GOAL)) reset(s); return; }
    if (counting(s, dt)) return;
    s.rad = Math.max(90, s.rad - 5 * dt);
    for (const p of s.ps) if (p.alive) {
      const i = inputs[p.id]; const l = Math.hypot(i.x, i.y) || 1; p.dash -= dt;
      p.vx += (i.x / l) * Math.min(1, l) * 620 * dt; p.vy += (i.y / l) * Math.min(1, l) * 620 * dt;
      if (i.a && p.dash <= 0 && (i.x || i.y)) { p.dash = 1.2; p.vx += (i.x / l) * 380; p.vy += (i.y / l) * 380; fx(s, "dash"); }
      p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let a = 0; a < s.ps.length; a++) for (let b = a + 1; b < s.ps.length; b++) {
      const p = s.ps[a], q = s.ps[b]; if (!p.alive || !q.alive) continue; const d = dist(p.x, p.y, q.x, q.y);
      if (d < R * 2 && d > 0) {
        const nx = (q.x - p.x) / d, ny = (q.y - p.y) / d, o = (R * 2 - d) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
        const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (rel < 0) { const j = -rel * 1.25; p.vx -= nx * j; p.vy -= ny * j; q.vx += nx * j; q.vy += ny * j; fx(s, "kick"); }
      }
    }
    for (const p of s.ps) if (p.alive && dist(p.x, p.y, CX, CY) > s.rad + 4) { p.alive = false; fx(s, "boom"); }
    const alive = s.ps.filter((p) => p.alive);
    if (alive.length <= 1) { if (alive[0]) { alive[0].wins++; fx(s, "win"); } s.pause = 1.5; }
  },
  result: (s) => (s.ps.some((p) => p.wins >= GOAL) && s.pause <= 0 ? byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.wins]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#023e8a");
    for (let i = 0; i < 14; i++) circle(g, (i * 211) % W, 60 + ((i * 137) % 460), 14 + (i % 3) * 8, "#0353a4", null);
    circle(g, CX, CY + 8, s.rad, "#90e0ef", INK); circle(g, CX, CY, s.rad, "#caf0f8", INK); circle(g, CX, CY, s.rad * 0.55, undefined, "#ade8f4", 6);
    for (const p of s.ps) if (p.alive) { blob(g, p.x, p.y, R, pcolor(env.players, p.id), Math.sign(p.vx), Math.sign(p.vy)); label(g, pname(env.players, p.id), p.x, p.y - R - 10); if (p.dash <= 0) circle(g, p.x, p.y, R + 5, undefined, "#fff", 2); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.wins])), W, env.me);
    if (s.pause > 0) { const w = s.ps.find((p) => p.alive); text(g, w ? `${pname(env.players, w.id)} takes the round!` : "Nobody survived!", W / 2, 80, 36, "#fff", "center", INK); }
    drawCd(g, s, W, H);
  },
};
export default game;
