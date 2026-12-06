import { GameDef, byScore, clamp, dist, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, timer } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540, COLORS = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"];
type P = { id: string; x: number; y: number; m: number; dx: number; dy: number; eaten: number };
type S = { cd?: number; time: number; ps: P[]; food: { x: number; y: number; c: number; big?: boolean }[] };
const rad = (m: number) => 8 + Math.sqrt(m) * 4;
const spawn = (rng: () => number, big = false) => ({ x: 20 + rng() * (W - 40), y: 70 + rng() * (H - 90), c: Math.floor(rng() * 5), ...(big ? { big } : {}) });

const game: GameDef<S> = {
  meta: {
    id: "blob-feast", name: "Blob Feast", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Eat crumbs to grow. Swallow smaller blobs. Bigger is slower, so pick your fights.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["Move over crumbs to grow.", "Touch a clearly smaller blob to eat it and take half its size.", "Biggest total size after 90 seconds wins."],
    style: "Petri-dish cartoon", accent: "#8ac926",
  },
  W, H,
  init: (players, rng) => ({ time: 90, food: Array.from({ length: 50 }, () => spawn(rng)), ps: ring(players, W / 2, H / 2 + 20, 180).map((p) => ({ ...p, m: 4, dx: 0, dy: 1, eaten: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.time -= dt;
    for (const p of s.ps) {
      if (p.eaten > 0) { p.eaten -= dt; continue; }
      const i = inputs[p.id], l = Math.hypot(i.x, i.y) || 1, r = rad(p.m), sp = 300 / (1 + p.m / 60);
      p.x = clamp(p.x + (i.x / l) * Math.min(1, l) * sp * dt, r, W - r); p.y = clamp(p.y + (i.y / l) * Math.min(1, l) * sp * dt, 50 + r, H - r);
      if (i.x || i.y) { p.dx = i.x / l; p.dy = i.y / l; }
      for (let k = s.food.length - 1; k >= 0; k--) { const f = s.food[k]; if (dist(p.x, p.y, f.x, f.y) < r + 4) { p.m += f.big ? 8 : 1; s.food[k] = spawn(rng, rng() < 0.06); fx(s, "eat"); } }
    }
    for (const p of s.ps) for (const q of s.ps) if (p !== q && p.eaten <= 0 && q.eaten <= 0 && p.m > q.m * 1.2 && dist(p.x, p.y, q.x, q.y) < rad(p.m) - rad(q.m) * 0.3) {
      p.m += q.m / 2; q.m = Math.max(4, q.m / 3); q.eaten = 1.5; q.x = 40 + rng() * (W - 80); q.y = 90 + rng() * (H - 130); fx(s, "boom");
    }
  },
  result: (s) => (s.time > 0 ? null : byScore(Object.fromEntries(s.ps.map((p) => [p.id, Math.round(p.m)])))),
  render(g, s, env) {
    bg(g, W, H, "#f1faee"); g.strokeStyle = "#dcefe0"; g.lineWidth = 2;
    for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 46); g.lineTo(x, H); g.stroke(); } for (let y = 46; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (const f of s.food) circle(g, f.x, f.y, f.big ? 9 : 5, COLORS[f.c], f.big ? "#1b1b1f" : null, 2);
    for (const p of s.ps.slice().sort((a, b) => a.m - b.m)) { if (p.eaten > 0) continue; const r = rad(p.m); blob(g, p.x, p.y, r, pcolor(env.players, p.id), p.dx, p.dy); label(g, pname(env.players, p.id), p.x, p.y - r - 10); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, Math.round(p.m)])), W, env.me); timer(g, s.time, W - 44, 62); drawCd(g, s, W, H);
  },
};
export default game;
