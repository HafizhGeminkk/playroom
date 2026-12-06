import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, circle, hud, pcolor, rrect, timer } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, C = 20, COLS = 48, ROWS = 24, OY = 60, STEP = 0.1, TIME = 75;
const START = [[6, 5, 1, 0], [41, 18, -1, 0], [41, 5, -1, 0], [6, 18, 1, 0]];
type P = { id: string; k: number; body: number[][]; dx: number; dy: number; nx: number; ny: number; dead: number; score: number };
type S = { cd?: number; t: number; acc: number; ps: P[]; apples: number[][] };
const spawn = (p: P) => { const [x, y, dx, dy] = START[p.k]; p.body = [[x, y], [x - dx, y - dy], [x - 2 * dx, y - 2 * dy]]; p.dx = p.nx = dx; p.dy = p.ny = dy; };
function apple(s: S, rng: () => number) { for (let k = 0; k < 50; k++) { const a = [Math.floor(rng() * COLS), Math.floor(rng() * ROWS)]; if (!s.ps.some((p) => p.body.some((b) => b[0] === a[0] && b[1] === a[1])) && !s.apples.some((b) => b[0] === a[0] && b[1] === a[1])) { s.apples.push(a); return; } } }

const game: GameDef<S> = {
  meta: {
    id: "snake-clash", name: "Snake Clash", category: "action", minPlayers: 1, maxPlayers: 4,
    description: "Classic snake with rivals. Eat apples, cut people off, do not crash.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["Steer with your stick or keys. You cannot reverse.", "Apples score a point and make you longer.", "Crash into a wall or any snake and you lose 2 points and restart short."],
    style: "Chunky pixels", accent: "#70e000",
  },
  W, H,
  init(players, rng) { const s: S = { t: TIME, acc: 0, apples: [], ps: players.map((p, k) => { const q: P = { id: p.id, k, body: [], dx: 1, dy: 0, nx: 1, ny: 0, dead: 0, score: 0 }; spawn(q); return q; }) }; for (let i = 0; i < 5; i++) apple(s, rng); return s; },
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    s.t -= dt; s.acc += dt;
    for (const p of s.ps) { const i = inputs[p.id]; if (Math.abs(i.x) > Math.abs(i.y) && i.x && !p.dx) { p.nx = Math.sign(i.x); p.ny = 0; } else if (Math.abs(i.y) >= Math.abs(i.x) && i.y && !p.dy) { p.nx = 0; p.ny = Math.sign(i.y); } }
    while (s.acc >= STEP) {
      s.acc -= STEP;
      for (const p of s.ps) { if (p.dead > 0) { p.dead -= STEP; if (p.dead <= 0) spawn(p); continue; } p.dx = p.nx; p.dy = p.ny; p.body.unshift([p.body[0][0] + p.dx, p.body[0][1] + p.dy]); }
      for (const p of s.ps) {
        if (p.dead > 0) continue; const [hx, hy] = p.body[0];
        const ai = s.apples.findIndex((a) => a[0] === hx && a[1] === hy);
        if (ai >= 0) { s.apples.splice(ai, 1); p.score++; fx(s, "eat"); apple(s, rng); } else p.body.pop();
      }
      for (const p of s.ps) {
        if (p.dead > 0) continue; const [hx, hy] = p.body[0];
        if (hx < 0 || hy < 0 || hx >= COLS || hy >= ROWS || s.ps.some((q) => q.dead <= 0 && q.body.some((b, bi) => (q !== p || bi > 0) && b[0] === hx && b[1] === hy))) { p.dead = 1.5; p.score = Math.max(0, p.score - 2); fx(s, "boom"); }
      }
      for (const p of s.ps) if (p.dead > 0 && p.body.length) p.body = [];
    }
  },
  result: (s) => (s.t <= 0 ? byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.score]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#132a13"); rrect(g, 0, OY, W, ROWS * C, 0, "#31572c", null);
    for (const a of s.apples) circle(g, a[0] * C + C / 2, OY + a[1] * C + C / 2, 8, "#ff5a5f");
    for (const p of s.ps) p.body.forEach((b, i) => rrect(g, b[0] * C + 1, OY + b[1] * C + 1, C - 2, C - 2, i ? 5 : 8, pcolor(env.players, p.id), "#1b1b1f", i ? 2 : 3));
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.score])), W, env.me); timer(g, s.t, W - 50, 24); drawCd(g, s, W, H);
  },
};
export default game;
