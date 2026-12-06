import { GameDef, fx } from "@/sdk/types";
import { bg, hud, label, pcolor, pname, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, CX = 480, CY = 295, RX = 440, RY = 225, INNER = 0.52, LAPS = 3;
type Car = { id: string; x: number; y: number; ang: number; sp: number; prog: number; last: number; fin: number };
type S = { cd?: number; t: number; end: number; ps: Car[] };
const nr = (x: number, y: number) => Math.hypot((x - CX) / RX, (y - CY) / RY);
const lap = (p: Car) => Math.max(0, Math.floor(p.prog / (Math.PI * 2)));

const game: GameDef<S> = {
  meta: {
    id: "mini-racers", name: "Mini Racers", category: "sports", minPlayers: 1, maxPlayers: 4,
    description: "Three laps around a tiny oval. Stay on the tarmac and hold your line.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["Steer left and right. Cars accelerate on their own.", "Hold B (or down) to brake for corners.", "Grass slows you down. First to finish 3 laps wins."],
    style: "Top-down toy cars", accent: "#06d6a0", buttons: { a: "—", b: "Brake" },
  },
  W, H,
  init: (players) => ({ t: 0, end: 0, ps: players.map((p, i) => ({ id: p.id, x: CX - 10 - (i % 2) * 34, y: CY + RY * (0.62 + Math.floor(i / 2) * 0.16 + (i % 2) * 0.08) + 4, ang: 0, sp: 0, prog: 0, last: Math.PI / 2, fin: 0 })) }),
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.t += dt;
    for (const p of s.ps) {
      if (p.fin) { p.sp *= 1 - 2 * dt; } else {
        const i = inputs[p.id]; const r = nr(p.x, p.y); const on = r > INNER && r < 1;
        const max = (on ? 330 : 120) * (i.b || i.y > 0.5 ? 0.45 : 1);
        p.sp += (max - p.sp) * Math.min(1, 2.2 * dt); p.ang += i.x * 2.9 * dt * Math.min(1, p.sp / 120);
      }
      p.x += Math.cos(p.ang) * p.sp * dt; p.y += Math.sin(p.ang) * p.sp * dt;
      const r = nr(p.x, p.y);
      if (r > 1.12) { const k = 1.12 / r; p.x = CX + (p.x - CX) * k; p.y = CY + (p.y - CY) * k; p.sp *= 0.9; }
      if (r < 0.3) { const k = 0.3 / r; p.x = CX + (p.x - CX) * k; p.y = CY + (p.y - CY) * k; p.sp *= 0.9; }
      // progress = unwrapped angle around the centre, counter-clockwise on screen (start line at the bottom)
      const a = Math.atan2((p.y - CY) / RY, (p.x - CX) / RX); let d = a - p.last;
      if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      p.prog -= d; p.last = a;
      if (!p.fin && p.prog >= LAPS * Math.PI * 2) { p.fin = s.t; fx(s, "win"); if (!s.end) s.end = s.t + 10; }
    }
  },
  result(s) {
    if (!(s.ps.every((p) => p.fin) || (s.end && s.t >= s.end) || s.t > 180)) return null;
    const order = s.ps.slice().sort((a, b) => (a.fin || 1e9) - (b.fin || 1e9) || b.prog - a.prog);
    const scores: Record<string, number> = {}; order.forEach((p, i) => (scores[p.id] = s.ps.length - i));
    return { scores, winners: [order[0].id] };
  },
  render(g, s, env) {
    bg(g, W, H, "#8ecf6b");
    const el = (k: number, fill: string, stroke?: string) => { g.beginPath(); g.ellipse(CX, CY, RX * k, RY * k, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = 6; g.strokeStyle = stroke; g.setLineDash([18, 14]); g.stroke(); g.setLineDash([]); } };
    el(1, "#4a4e69", "#fff"); el(INNER, "#8ecf6b", "#ff595e"); el(0.3, "#6bb04d");
    g.fillStyle = "#fff"; for (let i = 0; i < 9; i++) g.fillRect(CX - 6 + (i % 2) * 6, CY + RY * INNER + 4 + i * 11.5, 6, 11.5);
    text(g, `${LAPS} LAPS`, CX, CY, 34, "#3f7d2a");
    for (const p of s.ps) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.ang);
      g.fillStyle = INK; g.fillRect(-13, -10, 7, 20); g.fillRect(6, -10, 7, 20);
      g.beginPath(); g.roundRect(-15, -8, 30, 16, 5); g.fillStyle = pcolor(env.players, p.id); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "#cfe8ff"; g.fillRect(2, -5, 6, 10); g.restore();
      label(g, pname(env.players, p.id), p.x, p.y - 20);
    }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.fin ? "🏁" : `${Math.min(LAPS, lap(p) + 1)}/${LAPS}`])), W, env.me);
    timer(g, s.end ? s.end - s.t : s.t, W - 44, 60); drawCd(g, s, W, H);
  },
};
export default game;
