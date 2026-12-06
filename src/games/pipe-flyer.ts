import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, blob, hud, pcolor, rrect, timer, INK } from "@/sdk/draw";
import { counting, drawCd, scores } from "@/sdk/kit";

const W = 960, H = 540, TIME = 60, PX = 220, SP = 210, GAP = 88, PW = 64, EVERY = 280, FIRST = 760, TOP = 46, R = 15;
type P = { id: string; y: number; vy: number; score: number; held: boolean; down: number; safe: number };
type S = { cd?: number; t: number; d: number; passed: number; gaps: number[]; ps: P[] };
const pipeX = (s: S, i: number) => FIRST + i * EVERY - s.d;

const game: GameDef<S> = {
  meta: {
    id: "pipe-flyer", name: "Pipe Flyer", category: "action", minPlayers: 1, maxPlayers: 4,
    description: "Everyone flaps through the same pipes at once. Crash and you sit out the next ones.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "hard", minutes: 1,
    howTo: ["Press A to flap. Gravity does the rest.", "Each pipe you fly through is a point.", "Hit a pipe, the ground or the ceiling and you are out for 2 seconds. 60 seconds."],
    style: "Retro sky", accent: "#80ed99", buttons: { a: "Flap" }, noStick: true,
  },
  W, H,
  init: (players, rng) => ({ t: TIME, d: 0, passed: 0, gaps: Array.from({ length: 60 }, () => Math.round(TOP + 120 + rng() * (H - TOP - 240))), ps: players.map((p, k) => ({ id: p.id, y: 200 + k * 40, vy: 0, score: 0, held: false, down: 0, safe: 0 })) }),
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.t -= dt; s.d += SP * dt;
    if (s.passed < s.gaps.length && pipeX(s, s.passed) + PW / 2 < PX - R) { for (const p of s.ps) if (p.down <= 0) { p.score++; } s.passed++; fx(s, "pass"); }
    for (const p of s.ps) {
      const a = inputs[p.id].a, flap = a && !p.held; p.held = a; p.safe -= dt;
      if (p.down > 0) { p.down -= dt; if (p.down <= 0) { p.y = s.gaps[Math.min(s.passed, s.gaps.length - 1)]; p.vy = -200; p.safe = 1.2; } continue; }
      if (flap) { p.vy = -390; fx(s, "jump"); }
      p.vy += 1150 * dt; p.y += p.vy * dt;
      let hit = p.y < TOP + R || p.y > H - R;
      for (let i = s.passed; i < Math.min(s.passed + 2, s.gaps.length) && !hit && p.safe <= 0; i++) hit = Math.abs(pipeX(s, i) - PX) < PW / 2 + R && Math.abs(p.y - s.gaps[i]) > GAP - R;
      if (hit) { p.down = 2; fx(s, "boom"); }
    }
  },
  result: (s) => (s.t <= 0 ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#a2d2ff");
    for (let i = Math.max(0, s.passed - 2); i < s.gaps.length; i++) { const x = pipeX(s, i); if (x > W + PW) break; rrect(g, x - PW / 2, TOP - 10, PW, s.gaps[i] - GAP - TOP + 10, 8, "#57cc99"); rrect(g, x - PW / 2, s.gaps[i] + GAP, PW, H, 8, "#57cc99"); }
    for (const p of s.ps) { if (p.down > 0) continue; g.globalAlpha = p.safe > 0 ? 0.5 : 1; blob(g, PX, p.y, R, pcolor(env.players, p.id), 1, Math.max(-1, Math.min(1, p.vy / 400))); g.globalAlpha = 1; }
    g.strokeStyle = INK; hud(g, env.players, scores(s.ps), W, env.me); timer(g, s.t, W - 50, 70); drawCd(g, s, W, H);
  },
};
export default game;
