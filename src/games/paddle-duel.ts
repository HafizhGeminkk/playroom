import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, circle, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, PH = 96, PW = 16, GOAL = 7, BR = 10;
type S = { cd?: number; ids: string[]; y: number[]; score: number[]; b: { x: number; y: number; vx: number; vy: number }; rally: number };
function serve(s: S, dir: number, rng: () => number) { const a = (rng() - 0.5) * 0.9; s.b = { x: W / 2, y: H / 2, vx: Math.cos(a) * 380 * dir, vy: Math.sin(a) * 380 }; s.rally = 0; s.cd = 1.2; }

const game: GameDef<S> = {
  meta: {
    id: "paddle-duel", name: "Paddle Duel", category: "sports", minPlayers: 2, maxPlayers: 2,
    description: "Table tennis stripped to the essentials. The ball gets faster with every return.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["Move your paddle up and down.", "Hit the ball with the paddle edge to add angle.", "First to 7 points wins."],
    style: "Minimalist", accent: "#ffbe0b",
  },
  W, H,
  init(players, rng) { const s: S = { ids: players.map((p) => p.id), y: [H / 2, H / 2], score: [0, 0], b: { x: 0, y: 0, vx: 0, vy: 0 }, rally: 0 }; serve(s, rng() < 0.5 ? 1 : -1, rng); s.cd = 3; return s; },
  tick(s, inputs, dt, rng) {
    for (let i = 0; i < 2; i++) s.y[i] = clamp(s.y[i] + (inputs[s.ids[i]]?.y || 0) * 460 * dt, PH / 2 + 4, H - PH / 2 - 4);
    if (counting(s, dt)) return;
    const b = s.b; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < BR) { b.y = BR; b.vy = Math.abs(b.vy); } if (b.y > H - BR) { b.y = H - BR; b.vy = -Math.abs(b.vy); }
    for (let i = 0; i < 2; i++) {
      const px = i ? W - 40 : 40, toward = i ? b.vx > 0 : b.vx < 0;
      if (toward && Math.abs(b.x - px) < PW / 2 + BR && Math.abs(b.y - s.y[i]) < PH / 2 + BR) {
        s.rally++; const sp = Math.min(900, 380 + s.rally * 28), off = clamp((b.y - s.y[i]) / (PH / 2), -1, 1) * 1.0;
        b.vx = Math.cos(off) * sp * (i ? -1 : 1); b.vy = Math.sin(off) * sp; b.x = px + (i ? -1 : 1) * (PW / 2 + BR); fx(s, "kick");
      }
    }
    if (b.x < -20) { s.score[1]++; fx(s, "win"); serve(s, -1, rng); } else if (b.x > W + 20) { s.score[0]++; fx(s, "win"); serve(s, 1, rng); }
  },
  result: (s) => (Math.max(...s.score) >= GOAL ? byScore({ [s.ids[0]]: s.score[0], [s.ids[1]]: s.score[1] }) : null),
  render(g, s, env) {
    bg(g, W, H, "#1b1b1f"); g.strokeStyle = "#3a3a44"; g.lineWidth = 6; g.setLineDash([16, 18]); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 2; i++) {
      text(g, String(s.score[i]), W / 2 + (i ? 110 : -110), 80, 96, "#33333d");
      text(g, pname(env.players, s.ids[i]), W / 2 + (i ? 110 : -110), 150, 20, "#55555f");
      rrect(g, (i ? W - 40 : 40) - PW / 2, s.y[i] - PH / 2, PW, PH, 8, pcolor(env.players, s.ids[i]), "#fff", 2);
    }
    circle(g, s.b.x, s.b.y, BR, "#ffbe0b", null); drawCd(g, s, W, H);
    if (s.rally > 4) text(g, `rally ${s.rally}`, W / 2, H - 24, 18, "#ffbe0b", "center", INK);
  },
};
export default game;
