import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, circle, hud, pcolor, timer, text, INK } from "@/sdk/draw";
import { counting, drawCd, ring, scores } from "@/sdk/kit";

const W = 960, H = 540, TIME = 45, TOP = 46;
type B = { x: number; y: number; vy: number; r: number; k: 0 | 1 | 2 };
type S = { cd?: number; t: number; spawn: number; bs: B[]; ps: { id: string; x: number; y: number; score: number; held: boolean; pop: number }[] };
const COL = ["#ff595e", "#ffca3a", "#2b2d42"], VAL = [1, 3, -2];

const game: GameDef<S> = {
  meta: {
    id: "balloon-pop", name: "Balloon Pop", category: "party", minPlayers: 1, maxPlayers: 4,
    description: "Move your pin, pop balloons before your friends do, and leave the black ones alone.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Move your crosshair over a balloon and press A to pop it.", "Red is 1 point, gold is 3.", "Black balloons cost 2 points. 45 seconds."],
    style: "Fairground", accent: "#ff595e", buttons: { a: "Pop" },
  },
  W, H,
  init: (players) => ({ t: TIME, spawn: 0, bs: [], ps: ring(players, W / 2, H / 2, 120).map((p) => ({ ...p, score: 0, held: false, pop: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t -= dt; s.spawn -= dt;
    if (s.spawn <= 0) { s.spawn = 0.32; const u = rng(), k = u < 0.14 ? 2 : u < 0.3 ? 1 : 0; s.bs.push({ x: 50 + rng() * (W - 100), y: H + 40, vy: 90 + rng() * 110 + (k === 1 ? 70 : 0), r: k === 1 ? 22 : 30, k }); }
    for (const b of s.bs) b.y -= b.vy * dt;
    s.bs = s.bs.filter((b) => b.y > TOP - 40);
    for (const p of s.ps) {
      const i = inputs[p.id]; p.pop -= dt;
      p.x = clamp(p.x + i.x * 430 * dt, 10, W - 10); p.y = clamp(p.y + i.y * 430 * dt, TOP + 10, H - 10);
      if (i.a && !p.held) { p.pop = 0.15; const k = s.bs.findIndex((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r + 6); if (k >= 0) { p.score = Math.max(0, p.score + VAL[s.bs[k].k]); fx(s, s.bs[k].k === 2 ? "wrong" : "eat"); s.bs.splice(k, 1); } }
      p.held = i.a;
    }
  },
  result: (s) => (s.t <= 0 ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#bde0fe");
    for (const b of s.bs) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, b.y + b.r); g.lineTo(b.x + Math.sin(b.y / 20) * 6, b.y + b.r + 34); g.stroke(); circle(g, b.x, b.y, b.r, COL[b.k]); if (b.k === 2) text(g, "✕", b.x, b.y, 24, "#fff"); circle(g, b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.18, "#ffffffaa", null); }
    for (const p of s.ps) { const c = pcolor(env.players, p.id), r = p.pop > 0 ? 10 : 16; circle(g, p.x, p.y, r, undefined, c, 5); circle(g, p.x, p.y, r + 3, undefined, INK, 2); circle(g, p.x, p.y, 3, c, INK, 1); }
    hud(g, env.players, scores(s.ps), W, env.me); timer(g, s.t, W - 50, 70); drawCd(g, s, W, H);
  },
};
export default game;
