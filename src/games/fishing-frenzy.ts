import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, circle, hud, label, pcolor, pname, rrect, timer, INK } from "@/sdk/draw";
import { counting, drawCd, scores } from "@/sdk/kit";

const W = 960, H = 540, TIME = 60, SEA = 130, BY = 112;
type F = { x: number; y: number; vx: number; v: number };
type P = { id: string; x: number; score: number; hook: 0 | 1 | 2; hy: number; carry: number; held: boolean };
type S = { cd?: number; t: number; ps: P[]; fish: F[] };
function fish(rng: () => number): F { const deep = rng(), v = deep > 0.8 ? 5 : deep > 0.45 ? 2 : 1, dir = rng() < 0.5 ? 1 : -1; return { x: dir > 0 ? -30 : W + 30, y: SEA + 50 + deep * (H - SEA - 90), vx: dir * (70 + rng() * 90), v }; }
const fr = (f: F) => 10 + f.v * 3;

const game: GameDef<S> = {
  meta: {
    id: "fishing-frenzy", name: "Fishing Frenzy", category: "party", minPlayers: 1, maxPlayers: 4,
    description: "Drop your hook, grab a fish, reel it in. The big ones swim deep.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Move your boat left and right.", "Hold A to lower the hook. Let go, or touch a fish, to reel in.", "Deeper fish are worth more: 1, 2 or 5 points. 60 seconds."],
    style: "Paper-cut sea", accent: "#0096c7", buttons: { a: "Hook" },
  },
  W, H,
  init(players, rng) { const s: S = { t: TIME, fish: [], ps: players.map((p, k) => ({ id: p.id, x: (W * (k + 1)) / (players.length + 1), score: 0, hook: 0, hy: BY, carry: 0, held: false })) }; for (let i = 0; i < 9; i++) { const f = fish(rng); f.x = rng() * W; s.fish.push(f); } return s; },
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t -= dt;
    for (const f of s.fish) f.x += f.vx * dt;
    s.fish = s.fish.filter((f) => f.x > -40 && f.x < W + 40); while (s.fish.length < 9) s.fish.push(fish(rng));
    for (const p of s.ps) {
      const i = inputs[p.id];
      if (p.hook === 0) { p.x = clamp(p.x + i.x * 260 * dt, 40, W - 40); if (i.a && !p.held) { p.hook = 1; fx(s, "drop"); } }
      else if (p.hook === 1) {
        p.hy += 330 * dt; const k = s.fish.findIndex((f) => Math.hypot(f.x - p.x, f.y - p.hy) < fr(f) + 8);
        if (k >= 0) { p.carry = s.fish[k].v; s.fish.splice(k, 1); p.hook = 2; fx(s, "eat"); } else if (!i.a || p.hy > H - 20) p.hook = 2;
      } else { p.hy -= 420 * dt; if (p.hy <= BY) { p.hy = BY; p.hook = 0; if (p.carry) { p.score += p.carry; p.carry = 0; fx(s, "win"); } } }
      p.held = i.a;
    }
  },
  result: (s) => (s.t <= 0 ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#caf0f8"); rrect(g, 0, SEA, W, H - SEA, 0, "#0096c7", null); rrect(g, 0, SEA + 180, W, H - SEA - 180, 0, "#0077b6", null); rrect(g, 0, SEA + 310, W, H, 0, "#023e8a", null);
    const drawFish = (x: number, y: number, v: number, dir: number) => { const r = 10 + v * 3, c = v === 5 ? "#ffd60a" : v === 2 ? "#ff8fab" : "#ade8f4"; g.beginPath(); g.moveTo(x - dir * r, y); g.lineTo(x - dir * (r + 12), y - 9); g.lineTo(x - dir * (r + 12), y + 9); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); circle(g, x, y, r, c, INK, 2); circle(g, x + dir * r * 0.4, y - 3, 2.5, INK, null); };
    for (const f of s.fish) drawFish(f.x, f.y, f.v, Math.sign(f.vx));
    for (const p of s.ps) {
      const c = pcolor(env.players, p.id); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, BY); g.lineTo(p.x, p.hy); g.stroke();
      rrect(g, p.x - 34, BY - 6, 68, 26, 10, c); label(g, pname(env.players, p.id), p.x, BY - 22);
      if (p.carry) drawFish(p.x, p.hy + 8, p.carry, 1); else circle(g, p.x, p.hy, 5, "#fff", INK, 2);
    }
    hud(g, env.players, scores(s.ps), W, env.me); timer(g, s.t, W - 50, 62); drawCd(g, s, W, H);
  },
};
export default game;
