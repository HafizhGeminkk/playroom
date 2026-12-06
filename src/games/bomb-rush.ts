import { GameDef, clamp, dist, fx, pick } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540, R = 18;
type S = { cd?: number; holder: string; fuse: number; cool: number; boom: number; ps: { id: string; x: number; y: number; dx: number; dy: number; alive: boolean; place: number }[] };

const game: GameDef<S> = {
  meta: {
    id: "bomb-rush", name: "Bomb Rush", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Hot potato with a short fuse. Tag someone before it blows.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["If you hold the bomb, bump into another player to pass it.", "The holder runs a little faster.", "Whoever holds it at zero is out. Last one standing wins."],
    style: "Comic pop", accent: "#f77f00",
  },
  W, H,
  init: (players, rng) => ({ holder: pick(players, rng).id, fuse: 12, cool: 0, boom: 0, ps: ring(players, W / 2, H / 2 + 20, 170).map((p) => ({ ...p, dx: 0, dy: 1, alive: true, place: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.boom = Math.max(0, s.boom - dt); s.cool -= dt; s.fuse -= dt;
    const alive = s.ps.filter((p) => p.alive);
    for (const p of alive) {
      const i = inputs[p.id]; const l = Math.hypot(i.x, i.y) || 1; const sp = (p.id === s.holder ? 310 : 265) * Math.min(1, l);
      p.x = clamp(p.x + (i.x / l) * sp * dt, R, W - R); p.y = clamp(p.y + (i.y / l) * sp * dt, 50 + R, H - R);
      if (i.x || i.y) { p.dx = i.x / l; p.dy = i.y / l; }
    }
    const h = alive.find((p) => p.id === s.holder);
    if (h && s.cool <= 0) for (const p of alive) if (p !== h && dist(p.x, p.y, h.x, h.y) < R * 2) { s.holder = p.id; s.cool = 0.6; fx(s, "pass"); break; }
    if (s.fuse <= 0 && h) {
      h.alive = false; h.place = alive.length; s.boom = 0.5; fx(s, "boom");
      const rest = alive.filter((p) => p !== h);
      if (rest.length > 1) { s.holder = pick(rest, rng).id; s.fuse = 7 + rng() * 6; s.cool = 1; }
    }
  },
  result(s) {
    const alive = s.ps.filter((p) => p.alive);
    if (alive.length > 1) return null;
    const scores: Record<string, number> = {};
    for (const p of s.ps) scores[p.id] = p.alive ? s.ps.length : s.ps.length - p.place;
    return { scores, winners: alive.map((p) => p.id) };
  },
  render(g, s, env) {
    bg(g, W, H, "#3d348b"); rrect(g, 4, 46, W - 8, H - 50, 14, "#7678ed");
    for (let i = 0; i < 12; i++) circle(g, 80 + i * 75, 100 + ((i * 97) % 380), 6, "#8f91f5", null);
    for (const p of s.ps) {
      blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy, !p.alive); label(g, pname(env.players, p.id), p.x, p.y + R + 12);
      if (p.alive && p.id === s.holder) {
        const pulse = 1 + 0.15 * Math.sin(env.t * (s.fuse < 4 ? 30 : 12));
        circle(g, p.x, p.y - R - 16, 13 * pulse, INK); circle(g, p.x + 6, p.y - R - 30, 4, "#ffd166");
        text(g, String(Math.ceil(s.fuse)), p.x, p.y - R - 15, 14, "#fff");
      }
    }
    if (s.boom > 0) { g.globalAlpha = s.boom * 1.5; bg(g, W, H, "#ffd166"); g.globalAlpha = 1; }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.alive ? (p.id === s.holder ? "💣" : "●") : "✕"])), W, env.me);
    drawCd(g, s, W, H);
  },
};
export default game;
