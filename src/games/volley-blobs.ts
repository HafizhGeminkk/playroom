import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, circle, label, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, GY = 480, PR = 34, BR = 22, NET = 130, GOAL = 7, TIME = 120;
type P = { id: string; side: 0 | 1; x: number; y: number; vy: number; vx: number };
type S = { cd?: number; t: number; pts: [number, number]; ps: P[]; b: { x: number; y: number; vx: number; vy: number }; wait: number; serve: 0 | 1 };
const serve = (s: S) => { s.b = { x: s.serve ? W * 0.75 : W * 0.25, y: 140, vx: 0, vy: 0 }; s.wait = 1; };

const game: GameDef<S> = {
  meta: {
    id: "volley-blobs", name: "Volley Blobs", category: "physics", minPlayers: 2, maxPlayers: 4,
    description: "Beach volleyball with round heads. Keep the ball off your sand.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["Move left and right, press A to jump.", "Bounce the ball off your head over the net. Players 1 and 3 share the left side, 2 and 4 the right.", "If it lands on your side the other team scores. First to 7."],
    style: "Sunny beach", accent: "#ffb703", buttons: { a: "Jump" },
  },
  W, H,
  init(players) {
    const s: S = { t: TIME, pts: [0, 0], wait: 1, serve: 0, b: { x: 0, y: 0, vx: 0, vy: 0 }, ps: players.map((p, k) => { const side = (k % 2) as 0 | 1, back = k >= 2 ? 110 : 0; return { id: p.id, side, x: side ? W * 0.75 + back : W * 0.25 - back, y: GY - PR, vy: 0, vx: 0 }; }) };
    serve(s); return s;
  },
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.t -= dt;
    for (const p of s.ps) {
      const i = inputs[p.id]; p.vx = i.x * 330; p.x = clamp(p.x + p.vx * dt, p.side ? W / 2 + 8 + PR : PR, p.side ? W - PR : W / 2 - 8 - PR);
      if (i.a && p.y >= GY - PR) { p.vy = -640; fx(s, "jump"); }
      p.vy += 1600 * dt; p.y = Math.min(GY - PR, p.y + p.vy * dt); if (p.y >= GY - PR) p.vy = 0;
    }
    if (s.wait > 0) { s.wait -= dt; return; }
    const b = s.b; b.vy += 720 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < BR || b.x > W - BR) { b.vx = -b.vx; b.x = clamp(b.x, BR, W - BR); }
    if (b.y < BR) { b.y = BR; b.vy = Math.abs(b.vy); }
    if (b.y > GY - NET - BR && Math.abs(b.x - W / 2) < BR + 6) { if (b.y < GY - NET && b.vy > 0) { b.vy = -Math.abs(b.vy) * 0.8; b.y = GY - NET - BR; } else { const left = b.x < W / 2; b.x = W / 2 + (left ? -1 : 1) * (BR + 6); b.vx = (left ? -1 : 1) * Math.abs(b.vx) * 0.8; } }
    for (const p of s.ps) {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
      if (d < PR + BR && d > 0) { const sp = clamp(Math.hypot(b.vx, b.vy) * 0.9 + 160, 460, 820); b.vx = (dx / d) * sp + p.vx * 0.35; b.vy = (dy / d) * sp + Math.min(0, p.vy) * 0.3 - 80; b.x = p.x + (dx / d) * (PR + BR + 1); b.y = p.y + (dy / d) * (PR + BR + 1); fx(s, "kick"); }
    }
    b.vx = clamp(b.vx, -850, 850); b.vy = clamp(b.vy, -850, 850);
    if (b.y >= GY - BR) { const lost = (b.x < W / 2 ? 0 : 1) as 0 | 1; s.pts[1 - lost]++; s.serve = lost; fx(s, "win"); serve(s); }
  },
  result(s) {
    if (s.t > 0 && s.pts[0] < GOAL && s.pts[1] < GOAL) return null;
    return byScore(Object.fromEntries(s.ps.map((p) => [p.id, s.pts[p.side]])));
  },
  render(g, s, env) {
    bg(g, W, H, "#8ecae6"); circle(g, 820, 110, 46, "#ffb703"); rrect(g, 0, GY, W, H - GY, 0, "#f4d58d", null); rrect(g, W / 2 - 6, GY - NET, 12, NET, 4, "#fff");
    for (const p of s.ps) { blob(g, p.x, p.y, PR, pcolor(env.players, p.id), Math.sign(s.b.x - p.x) * 0.8, -0.5); label(g, pname(env.players, p.id), p.x, p.y - PR - 12); }
    circle(g, s.b.x, s.b.y, BR, "#fff"); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(s.b.x, s.b.y, BR * 0.6, s.b.x / 40, s.b.x / 40 + 2); g.stroke();
    text(g, `${s.pts[0]}  –  ${s.pts[1]}`, W / 2, 46, 48, "#fff", "center", INK); timer(g, s.t, W / 2, 96); drawCd(g, s, W, H);
  },
};
export default game;
