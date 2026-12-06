import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, timer } from "@/sdk/draw";
import { counting, drawCd, ring } from "@/sdk/kit";

const W = 960, H = 540, R = 16, TIME = 60, TOP = 50;
type S = { cd?: number; t: number; ps: { id: string; x: number; y: number; dx: number; dy: number; stun: number; dash: number; cool: number; score: number }[]; coins: { x: number; y: number; v: number }[]; spikes: { x: number; y: number; vx: number; vy: number }[] };
const coin = (rng: () => number) => ({ x: 40 + rng() * (W - 80), y: TOP + 40 + rng() * (H - TOP - 80), v: rng() < 0.12 ? 5 : 1 });

const game: GameDef<S> = {
  meta: {
    id: "coin-scramble", name: "Coin Scramble", category: "action", minPlayers: 1, maxPlayers: 4,
    description: "Grab coins, dodge the spike balls. Gold coins are worth five.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Run over coins to collect them. Big gold ones are worth 5.", "Press A for a short dash.", "Touch a spike ball and you drop 3 coins and are stunned. 60 seconds."],
    style: "Candy arcade", accent: "#ffb703", buttons: { a: "Dash" },
  },
  W, H,
  init(players, rng) { return { t: TIME, ps: ring(players, W / 2, H / 2 + 20, 150).map((p) => ({ ...p, dx: 0, dy: 1, stun: 0, dash: 0, cool: 0, score: 0 })), coins: Array.from({ length: 10 }, () => coin(rng)), spikes: [0, 1, 2].map((i) => ({ x: W / 2, y: H / 2 + 20, vx: Math.cos(i * 2.1 + 0.5) * 170, vy: Math.sin(i * 2.1 + 0.5) * 170 })) }; },
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t -= dt;
    for (const k of s.spikes) { k.x += k.vx * dt; k.y += k.vy * dt; if (k.x < 22 || k.x > W - 22) { k.vx = -k.vx; k.x = clamp(k.x, 22, W - 22); } if (k.y < TOP + 22 || k.y > H - 22) { k.vy = -k.vy; k.y = clamp(k.y, TOP + 22, H - 22); } }
    for (const p of s.ps) {
      p.cool -= dt; p.dash -= dt;
      if (p.stun > 0) { p.stun -= dt; continue; }
      const i = inputs[p.id], l = Math.hypot(i.x, i.y) || 1; if (i.x || i.y) { p.dx = i.x / l; p.dy = i.y / l; }
      if (i.a && p.cool <= 0) { p.dash = 0.18; p.cool = 1.2; fx(s, "dash"); }
      const sp = p.dash > 0 ? 620 : 250, mx = p.dash > 0 ? p.dx : (i.x / l) * Math.min(1, l), my = p.dash > 0 ? p.dy : (i.y / l) * Math.min(1, l);
      p.x = clamp(p.x + mx * sp * dt, R, W - R); p.y = clamp(p.y + my * sp * dt, TOP + R, H - R);
      for (let c = s.coins.length - 1; c >= 0; c--) if (Math.hypot(s.coins[c].x - p.x, s.coins[c].y - p.y) < R + (s.coins[c].v > 1 ? 14 : 9)) { p.score += s.coins[c].v; s.coins[c] = coin(rng); fx(s, "eat"); }
      if (s.spikes.some((k) => Math.hypot(k.x - p.x, k.y - p.y) < R + 18)) { p.stun = 1.2; p.score = Math.max(0, p.score - 3); fx(s, "boom"); }
    }
  },
  result: (s) => (s.t <= 0 ? byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.score]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#8ecae6");
    for (const c of s.coins) { circle(g, c.x, c.y, c.v > 1 ? 14 : 9, c.v > 1 ? "#ffb703" : "#ffe066"); }
    for (const k of s.spikes) { for (let a = 0; a < 8; a++) { const t = a * 0.785 + env.t * 2; g.beginPath(); g.moveTo(k.x + Math.cos(t - 0.3) * 14, k.y + Math.sin(t - 0.3) * 14); g.lineTo(k.x + Math.cos(t) * 26, k.y + Math.sin(t) * 26); g.lineTo(k.x + Math.cos(t + 0.3) * 14, k.y + Math.sin(t + 0.3) * 14); g.fillStyle = "#023047"; g.fill(); } circle(g, k.x, k.y, 16, "#219ebc"); }
    for (const p of s.ps) { blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy, p.stun > 0); label(g, pname(env.players, p.id), p.x, p.y - R - 12); }
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.score])), W, env.me); timer(g, s.t, W - 50, 70); drawCd(g, s, W, H);
  },
};
export default game;
