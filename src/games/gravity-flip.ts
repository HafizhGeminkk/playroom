import { GameDef, fx } from "@/sdk/types";
import { bg, blob, hud, label, pcolor, pname, text, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, TOP = 90, BOT = 490, R = 15;
type P = { id: string; x: number; y: number; vy: number; g: 1 | -1; alive: boolean; at: number; held: boolean };
type S = { cd?: number; t: number; d: number; next: number; ps: P[]; obs: { x: number; w: number; h: number; top: boolean }[] };

const game: GameDef<S> = {
  meta: {
    id: "gravity-flip", name: "Gravity Flip", category: "physics", minPlayers: 1, maxPlayers: 4,
    description: "A one-button runner where the ceiling is also the floor. Flip to dodge the spikes.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "hard", minutes: 1,
    howTo: ["You run automatically.", "Press A to flip gravity between floor and ceiling.", "Touch a block and you're out. Longest run wins."],
    style: "Futuristic minimal", accent: "#7209b7", buttons: { a: "Flip" }, noStick: true,
  },
  W, H,
  init: (players) => ({ t: 0, d: 0, next: 500, obs: [], ps: players.map((p, i) => ({ id: p.id, x: 130 + i * 56, y: BOT - R, vy: 0, g: 1, alive: true, at: 0, held: false })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t += dt; const sp = 300 + s.t * 9, dx = sp * dt; s.d += dx; s.next -= dx;
    if (s.next <= 0) { s.next = 260 + rng() * 260; s.obs.push({ x: W + 40, w: 36 + rng() * 50, h: 60 + rng() * 130, top: rng() < 0.5 }); }
    for (const o of s.obs) o.x -= dx; s.obs = s.obs.filter((o) => o.x + o.w > -20);
    for (const p of s.ps) if (p.alive) {
      const a = inputs[p.id].a; const grounded = p.g > 0 ? p.y >= BOT - R - 0.5 : p.y <= TOP + R + 0.5;
      if (a && !p.held && grounded) { p.g = -p.g as 1 | -1; p.vy = 0; fx(s, "jump"); } p.held = a;
      p.vy += p.g * 3400 * dt; p.y += p.vy * dt;
      if (p.y > BOT - R) { p.y = BOT - R; p.vy = 0; } if (p.y < TOP + R) { p.y = TOP + R; p.vy = 0; }
      for (const o of s.obs) { const oy = o.top ? TOP : BOT - o.h; if (p.x + R - 4 > o.x && p.x - R + 4 < o.x + o.w && p.y + R - 4 > oy && p.y - R + 4 < oy + o.h) { p.alive = false; p.at = s.d; fx(s, "boom"); } }
    }
  },
  result(s) {
    const alive = s.ps.filter((p) => p.alive);
    if (alive.length > (s.ps.length > 1 ? 1 : 0)) return null;
    const scores: Record<string, number> = {}; for (const p of s.ps) scores[p.id] = Math.round((p.alive ? s.d + 300 : p.at) / 30);
    const best = Math.max(...Object.values(scores)); return { scores, winners: alive.length ? alive.map((p) => p.id) : Object.keys(scores).filter((k) => scores[k] === best) };
  },
  render(g, s, env) {
    bg(g, W, H, "#f8f7ff"); g.fillStyle = "#3a0ca3"; g.fillRect(0, 44, W, TOP - 44); g.fillRect(0, BOT, W, H - BOT);
    g.strokeStyle = "#e0defa"; g.lineWidth = 2; for (let x = -(s.d % 80); x < W; x += 80) { g.beginPath(); g.moveTo(x, TOP); g.lineTo(x, BOT); g.stroke(); }
    for (const o of s.obs) { g.fillStyle = "#f72585"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.roundRect(o.x, o.top ? TOP - 6 : BOT - o.h, o.w, o.h + 6, 6); g.fill(); g.stroke(); }
    for (const p of s.ps) if (p.alive) { blob(g, p.x, p.y, R, pcolor(env.players, p.id), 1, p.g); label(g, pname(env.players, p.id), p.x, p.y - p.g * (R + 11)); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.alive ? "●" : "✕"])), W, env.me);
    text(g, `${Math.round(s.d / 30)} m`, W - 60, 66, 22, "#fff"); drawCd(g, s, W, H);
  },
};
export default game;
