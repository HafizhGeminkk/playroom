import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, circle, hud, label, pcolor, pname, text, INK } from "@/sdk/draw";
import { counting, drawCd, ring, scores } from "@/sdk/kit";

const W = 960, H = 540, R = 20, TOP = 50, ROUNDS = 5;
type P = { id: string; x: number; y: number; dx: number; dy: number; score: number };
type S = { cd?: number; round: number; it: number; fuse: number; safe: number; boom: number; ps: P[] };

const game: GameDef<S> = {
  meta: {
    id: "bomb-tag", name: "Bomb Tag", category: "party", minPlayers: 2, maxPlayers: 4,
    description: "Someone is holding a lit bomb. Bump into a friend to hand it over before it blows.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 2,
    howTo: ["If you hold the bomb, touch another player to pass it on.", "If you do not, run. The bomb carrier is slightly faster.", "When it explodes everyone else scores a point. 5 bombs."],
    style: "Cartoon panic", accent: "#ef233c",
  },
  W, H,
  init: (players, rng) => ({ round: 1, it: Math.floor(rng() * players.length), fuse: 9 + rng() * 7, safe: 1, boom: 0, ps: ring(players, W / 2, H / 2 + 20, 190).map((p) => ({ ...p, dx: 0, dy: 1, score: 0 })) }),
  tick(s, inputs, dt, rng) {
    if (counting(s, dt)) return;
    if (s.boom > 0) { s.boom -= dt; if (s.boom <= 0) { s.round++; s.it = Math.floor(rng() * s.ps.length); s.fuse = 9 + rng() * 7; s.safe = 1; } return; }
    s.fuse -= dt; s.safe -= dt;
    s.ps.forEach((p, k) => {
      const i = inputs[p.id], l = Math.hypot(i.x, i.y), sp = k === s.it ? 275 : 245; if (l > 0.1) { p.dx = i.x / l; p.dy = i.y / l; }
      p.x = clamp(p.x + i.x * sp * dt, R, W - R); p.y = clamp(p.y + i.y * sp * dt, TOP + R, H - R);
    });
    const c = s.ps[s.it];
    if (s.safe <= 0) for (let k = 0; k < s.ps.length; k++) if (k !== s.it && Math.hypot(s.ps[k].x - c.x, s.ps[k].y - c.y) < R * 2) { s.it = k; s.safe = 0.7; fx(s, "pass"); break; }
    if (s.fuse <= 0) { s.ps.forEach((p, k) => { if (k !== s.it) p.score++; }); s.boom = 2; fx(s, "boom"); }
  },
  result: (s) => (s.round > ROUNDS ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, s.boom > 0 ? "#ffccd5" : "#edf2f4"); text(g, `Bomb ${Math.min(s.round, ROUNDS)} / ${ROUNDS}`, W / 2, 70, 22, INK);
    s.ps.forEach((p, k) => {
      const it = k === s.it; blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy, it && s.boom > 0); label(g, pname(env.players, p.id), p.x, p.y - R - (it ? 40 : 12));
      if (it && s.boom <= 0) { const pulse = 1 + Math.sin(env.t * (s.fuse < 4 ? 22 : 9)) * 0.12; circle(g, p.x, p.y - R - 12, 13 * pulse, "#2b2d42"); circle(g, p.x + 7, p.y - R - 26, 4, s.fuse < 4 ? "#ef233c" : "#ffb703", null); }
      if (it && s.boom > 0) circle(g, p.x, p.y, 40 + (2 - s.boom) * 70, "#ffb70366", "#ef233c", 5);
    });
    hud(g, env.players, scores(s.ps), W, env.me); drawCd(g, s, W, H);
  },
};
export default game;
