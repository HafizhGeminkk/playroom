import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, blob, hud, label, pcolor, pname, rrect, timer } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, R = 16, G = 1900;
const PL = [[0, 500, 960, 40], [120, 390, 200, 18], [640, 390, 200, 18], [380, 300, 200, 18], [80, 210, 180, 18], [700, 210, 180, 18], [400, 130, 160, 18]];
type P = { id: string; x: number; y: number; vx: number; vy: number; on: boolean; held: boolean; dead: number; score: number; face: number; safe: number };
type S = { cd?: number; time: number; ps: P[] };

const game: GameDef<S> = {
  meta: {
    id: "platform-battle", name: "Platform Battle", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "A stomp-on-heads platform brawl. Land on a rival to score.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["Run left and right, press A to jump (you can jump up through platforms).", "Land on top of another player to stomp them for 1 point.", "Most stomps in 90 seconds wins."],
    style: "2D platformer", accent: "#fb5607", buttons: { a: "Jump" },
  },
  W, H,
  init: (players) => ({ time: 90, ps: players.map((p, i) => ({ id: p.id, x: 160 + i * 210, y: 480, vx: 0, vy: 0, on: false, held: false, dead: 0, score: 0, face: 1, safe: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.time -= dt;
    for (const p of s.ps) {
      if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { const pl = PL[1 + Math.floor(rng() * 6)]; p.x = pl[0] + pl[2] / 2; p.y = pl[1] - R; p.vx = p.vy = 0; p.safe = 1.2; } continue; }
      const i = inputs[p.id]; p.safe -= dt; p.vx += (i.x * 330 - p.vx) * Math.min(1, 12 * dt); if (i.x) p.face = Math.sign(i.x);
      const jump = i.a || i.y < -0.6; if (jump && !p.held && p.on) { p.vy = -760; fx(s, "jump"); } p.held = jump;
      const py = p.y; p.vy += G * dt; p.x = (p.x + p.vx * dt + W) % W; p.y += p.vy * dt; p.on = false;
      if (p.vy >= 0) for (const [x, y, w] of PL) if (py + R <= y + 1 && p.y + R >= y && p.x > x - 8 && p.x < x + w + 8 && !(i.y > 0.6 && y < 500)) { p.y = y - R; p.vy = 0; p.on = true; break; }
    }
    for (const p of s.ps) for (const q of s.ps) if (p !== q && p.dead <= 0 && q.dead <= 0 && q.safe <= 0 && p.vy > 80 && Math.abs(p.x - q.x) < R * 1.7 && p.y < q.y - R * 0.5 && q.y - p.y < R * 2.1) { q.dead = 1.3; p.score++; p.vy = -520; fx(s, "boom"); }
  },
  result: (s) => (s.time > 0 ? null : byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.score])))),
  render(g, s, env) {
    bg(g, W, H, "#ffd6a5"); for (let i = 0; i < 6; i++) rrect(g, i * 180 - 20, 330 - (i % 3) * 50, 150, 300, 20, "#ffc078", null);
    for (const [x, y, w, h] of PL) { rrect(g, x, y, w, h, 8, "#7f4f24"); rrect(g, x, y, w, 8, 4, "#80b918"); }
    for (const p of s.ps) if (p.dead <= 0) { g.globalAlpha = p.safe > 0 ? 0.5 : 1; blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.face, Math.sign(p.vy) * 0.6); g.globalAlpha = 1; label(g, pname(env.players, p.id), p.x, p.y - R - 10); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.score])), W, env.me); timer(g, s.time, W - 44, 62); drawCd(g, s, W, H);
  },
};
export default game;
