import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, circle, hud, pcolor, rrect, timer, INK } from "@/sdk/draw";
import { counting, drawCd, scores } from "@/sdk/kit";

const W = 960, H = 540, TIME = 60, HY = 170, PY = 470, G = 900;
type P = { id: string; x: number; score: number; aim: number; charge: number; held: boolean; ball: { x: number; y: number; vx: number; vy: number } | null };
type S = { cd?: number; t: number; ps: P[] };
const hoopX = (t: number) => W / 2 + Math.sin(t * 0.9) * 300;

const game: GameDef<S> = {
  meta: {
    id: "hoop-battle", name: "Hoop Battle", category: "sports", minPlayers: 1, maxPlayers: 4,
    description: "Charge, aim and sink shots into a hoop that will not stay still.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 1,
    howTo: ["Tilt left or right to aim.", "Hold A to charge your shot and let go to throw.", "A ball dropping through the hoop is 2 points. 60 seconds."],
    style: "Street court", accent: "#f77f00", buttons: { a: "Shoot" },
  },
  W, H,
  init: (players) => ({ t: TIME, ps: players.map((p, k) => ({ id: p.id, x: (W * (k + 1)) / (players.length + 1), score: 0, aim: 0, charge: 0, held: false, ball: null })) }),
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.t -= dt; const hx = hoopX(s.t);
    for (const p of s.ps) {
      const i = inputs[p.id]; p.aim = clamp(p.aim + i.x * 1.4 * dt, -0.7, 0.7);
      if (!p.ball) {
        if (i.a) p.charge = Math.min(1, p.charge + dt * 0.9);
        else if (p.held && p.charge > 0.05) { const v = 520 + p.charge * 520; p.ball = { x: p.x, y: PY - 30, vx: Math.sin(p.aim) * v, vy: -Math.cos(p.aim) * v }; p.charge = 0; fx(s, "jump"); }
        else p.charge = 0;
      } else {
        const b = p.ball, py = b.y; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 12 || b.x > W - 12) { b.vx = -b.vx * 0.8; b.x = clamp(b.x, 12, W - 12); }
        if (b.vy > 0 && py < HY && b.y >= HY && Math.abs(b.x - hx) < 36) { p.score += 2; fx(s, "win"); }
        if (b.y > H + 20) p.ball = null;
      }
      p.held = i.a;
    }
  },
  result: (s) => (s.t <= 0 ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#ffe8d6"); rrect(g, 0, PY + 22, W, H - PY, 0, "#cb997e", null);
    const hx = hoopX(s.t); rrect(g, hx - 50, HY - 80, 100, 66, 6, "#fff"); rrect(g, hx - 40, HY - 4, 80, 8, 4, "#e63946");
    g.strokeStyle = INK; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(hx + k * 18, HY + 4); g.lineTo(hx + k * 12, HY + 44); g.stroke(); }
    for (const p of s.ps) {
      const c = pcolor(env.players, p.id); blob(g, p.x, PY, 22, c, Math.sin(p.aim), -1);
      g.strokeStyle = c; g.lineWidth = 5; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(p.x, PY - 30); g.lineTo(p.x + Math.sin(p.aim) * 90, PY - 30 - Math.cos(p.aim) * 90); g.stroke(); g.setLineDash([]);
      rrect(g, p.x - 30, PY + 30, 60, 10, 5, "#fff", INK, 2); if (p.charge > 0) rrect(g, p.x - 30, PY + 30, 60 * p.charge, 10, 5, c, INK, 2);
      if (p.ball) circle(g, p.ball.x, p.ball.y, 13, "#f77f00"); else circle(g, p.x, PY - 30, 13, "#f77f00");
    }
    hud(g, env.players, scores(s.ps), W, env.me); timer(g, s.t, W - 50, 70); drawCd(g, s, W, H);
  },
};
export default game;
