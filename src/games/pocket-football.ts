import { GameDef, clamp, dist, fx } from "@/sdk/types";
import { bg, blob, circle, label, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, R = 18, BR = 12, TOP = 60, GY1 = 220, GY2 = 380;
type P = { id: string; team: 0 | 1; x: number; y: number; vx: number; vy: number; dash: number };
type S = { cd?: number; time: number; score: [number, number]; ball: { x: number; y: number; vx: number; vy: number }; ps: P[]; flash: number };
const home = (i: number, team: number, n: number) => ({ x: team ? W - 220 - (i > 1 ? 120 : 0) : 220 + (i > 1 ? 120 : 0), y: n > 2 && i > 1 ? 380 : 300 - (n > 2 ? 80 : 0) });
function kickoff(s: S) { s.ball = { x: W / 2, y: (TOP + H) / 2, vx: 0, vy: 0 }; s.ps.forEach((p, i) => Object.assign(p, home(i, p.team, s.ps.length), { vx: 0, vy: 0 })); s.cd = 1.5; }

const game: GameDef<S> = {
  meta: {
    id: "pocket-football", name: "Pocket Football", category: "sports", minPlayers: 2, maxPlayers: 4,
    description: "Bouncy two-team football. First to 3 goals or the lead after two minutes.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["Players 1 & 3 attack right, players 2 & 4 attack left.", "Run into the ball to push it.", "Press A for a short dash to shoot harder."],
    style: "Flat cartoon", accent: "#38b000", buttons: { a: "Dash" },
  },
  W, H,
  init(players) {
    const s: S = { time: 120, score: [0, 0], flash: 0, ball: { x: 0, y: 0, vx: 0, vy: 0 }, ps: players.map((p, i) => ({ id: p.id, team: (i % 2) as 0 | 1, x: 0, y: 0, vx: 0, vy: 0, dash: 0 })) };
    kickoff(s); s.cd = 3; return s;
  },
  tick(s, inputs, dt) {
    s.flash = Math.max(0, s.flash - dt);
    if (counting(s, dt)) return;
    s.time -= dt;
    for (const p of s.ps) {
      const i = inputs[p.id]; const l = Math.hypot(i.x, i.y) || 1; p.dash -= dt;
      if (i.a && p.dash <= -0.8 && (i.x || i.y)) { p.dash = 0.18; p.vx = (i.x / l) * 620; p.vy = (i.y / l) * 620; fx(s, "dash"); }
      if (p.dash <= 0) { p.vx += ((i.x / l) * Math.min(1, l) * 250 - p.vx) * Math.min(1, 10 * dt); p.vy += ((i.y / l) * Math.min(1, l) * 250 - p.vy) * Math.min(1, 10 * dt); }
      p.x = clamp(p.x + p.vx * dt, R, W - R); p.y = clamp(p.y + p.vy * dt, TOP + R, H - R);
    }
    for (let a = 0; a < s.ps.length; a++) for (let b = a + 1; b < s.ps.length; b++) {
      const p = s.ps[a], q = s.ps[b], d = dist(p.x, p.y, q.x, q.y);
      if (d < R * 2 && d > 0) { const o = (R * 2 - d) / 2, nx = (q.x - p.x) / d, ny = (q.y - p.y) / d; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o; }
    }
    const b = s.ball; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 0.9 * dt; b.vy *= 1 - 0.9 * dt;
    for (const p of s.ps) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < R + BR && d > 0) { const nx = (b.x - p.x) / d, ny = (b.y - p.y) / d; b.x = p.x + nx * (R + BR); b.y = p.y + ny * (R + BR); const sp = Math.max(Math.hypot(p.vx, p.vy) * 1.25, 180); b.vx = nx * sp; b.vy = ny * sp; fx(s, "kick"); }
    }
    if (b.y < TOP + BR) { b.y = TOP + BR; b.vy = Math.abs(b.vy); } if (b.y > H - BR) { b.y = H - BR; b.vy = -Math.abs(b.vy); }
    const inGoal = b.y > GY1 && b.y < GY2;
    if (b.x < BR) { if (inGoal) { s.score[1]++; s.flash = 1; fx(s, "win"); kickoff(s); } else { b.x = BR; b.vx = Math.abs(b.vx); } }
    else if (b.x > W - BR) { if (inGoal) { s.score[0]++; s.flash = 1; fx(s, "win"); kickoff(s); } else { b.x = W - BR; b.vx = -Math.abs(b.vx); } }
  },
  result(s) {
    if (s.score[0] < 3 && s.score[1] < 3 && s.time > 0) return null;
    const scores: Record<string, number> = {}; for (const p of s.ps) scores[p.id] = s.score[p.team];
    const best = Math.max(...s.score);
    return { scores, winners: s.ps.filter((p) => s.score[p.team] === best).map((p) => p.id) };
  },
  render(g, s, env) {
    bg(g, W, H, "#2d6a4f");
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#40916c" : "#52b788"; g.fillRect(i * 120, TOP, 120, H - TOP); }
    g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(6, TOP + 4, W - 12, H - TOP - 10); g.beginPath(); g.moveTo(W / 2, TOP + 4); g.lineTo(W / 2, H - 6); g.stroke(); circle(g, W / 2, (TOP + H) / 2, 70, undefined, "#fff", 4);
    rrect(g, -10, GY1, 22, GY2 - GY1, 6, "#ff5a5f"); rrect(g, W - 12, GY1, 22, GY2 - GY1, 6, "#3a86ff");
    for (const p of s.ps) { blob(g, p.x, p.y, R, pcolor(env.players, p.id), Math.sign(p.vx), Math.sign(p.vy)); circle(g, p.x, p.y + R + 3, 5, p.team ? "#3a86ff" : "#ff5a5f", INK, 2); label(g, pname(env.players, p.id), p.x, p.y - R - 10); }
    circle(g, s.ball.x, s.ball.y, BR, "#fff"); circle(g, s.ball.x, s.ball.y, 4, INK, null);
    rrect(g, W / 2 - 90, 8, 180, 40, 12, "#fff"); text(g, `${s.score[0]}`, W / 2 - 50, 29, 28, "#ff5a5f"); text(g, "–", W / 2, 28, 24); text(g, `${s.score[1]}`, W / 2 + 50, 29, 28, "#3a86ff");
    timer(g, s.time, W - 44, 28);
    if (s.flash > 0) text(g, "GOAL!", W / 2, H / 2 - 100, 80, "#ffe66d", "center", INK);
    drawCd(g, s, W, H);
  },
};
export default game;
