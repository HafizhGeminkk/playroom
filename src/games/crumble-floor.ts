import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, hud, label, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { counting, drawCd, scores } from "@/sdk/kit";

const W = 960, H = 540, C = 70, COLS = 12, ROWS = 6, OX = 60, OY = 84, R = 16, ROUNDS = 5, FALL = 0.75;
/** tile: 0 solid, >0 seconds until it falls, -1 gone */
type P = { id: string; x: number; y: number; out: boolean; score: number; dx: number; dy: number };
type S = { cd?: number; round: number; tiles: number[]; ps: P[]; pause: number; won: string | null };
const START = [[1, 1], [10, 4], [10, 1], [1, 4]];
function reset(s: S) { s.tiles = Array(COLS * ROWS).fill(0); s.ps.forEach((p, k) => { p.x = OX + START[k][0] * C + C / 2; p.y = OY + START[k][1] * C + C / 2; p.out = false; }); s.won = null; s.pause = 0; }

const game: GameDef<S> = {
  meta: {
    id: "crumble-floor", name: "Crumble Floor", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Every tile you touch falls away a moment later. Be the last one with ground to stand on.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 2,
    howTo: ["Keep moving. A tile drops shortly after anyone steps on it.", "Step on a hole or off the edge and you are out for the round.", "Last player standing wins the round. 5 rounds."],
    style: "Floating tiles", accent: "#fb8500",
  },
  W, H,
  init(players) { const s: S = { round: 1, tiles: [], pause: 0, won: null, ps: players.map((p) => ({ id: p.id, x: 0, y: 0, out: false, score: 0, dx: 0, dy: 1 })) }; reset(s); return s; },
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { s.round++; if (s.round <= ROUNDS) { reset(s); s.cd = 2; } } return; }
    for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i] > 0) { s.tiles[i] -= dt; if (s.tiles[i] <= 0) s.tiles[i] = -1; }
    for (const p of s.ps) {
      if (p.out) continue;
      const i = inputs[p.id], l = Math.hypot(i.x, i.y); if (l > 0.1) { p.dx = i.x / l; p.dy = i.y / l; }
      p.x = clamp(p.x + i.x * 240 * dt, OX - 10, OX + COLS * C + 10); p.y = clamp(p.y + i.y * 240 * dt, OY - 10, OY + ROWS * C + 10);
      const c = Math.floor((p.x - OX) / C), r = Math.floor((p.y - OY) / C), k = r * COLS + c;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || s.tiles[k] === -1) { p.out = true; fx(s, "boom"); } else if (s.tiles[k] === 0) s.tiles[k] = FALL;
    }
    const alive = s.ps.filter((p) => !p.out);
    if (alive.length <= 1) { if (alive[0]) { alive[0].score++; s.won = alive[0].id; fx(s, "win"); } s.pause = 2; }
  },
  result: (s) => (s.round > ROUNDS ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#023047"); text(g, `Round ${Math.min(s.round, ROUNDS)} / ${ROUNDS}`, W / 2, 62, 20, "#fff");
    s.tiles.forEach((t, i) => { if (t < 0) return; const x = OX + (i % COLS) * C, y = OY + Math.floor(i / COLS) * C, k = t > 0 ? t / FALL : 1, sh = t > 0 ? Math.sin(env.t * 50 + i) * 2 : 0; rrect(g, x + 3 + sh + (1 - k) * 8, y + 3 + (1 - k) * 8, (C - 6) * (0.75 + k * 0.25), (C - 6) * (0.75 + k * 0.25), 10, t > 0 ? "#fb8500" : (i + Math.floor(i / COLS)) % 2 ? "#8ecae6" : "#a8dadc"); });
    for (const p of s.ps) { if (p.out) continue; blob(g, p.x, p.y, R, pcolor(env.players, p.id), p.dx, p.dy); label(g, pname(env.players, p.id), p.x, p.y - R - 12); }
    if (s.pause > 0) text(g, s.won ? `${pname(env.players, s.won)} survives!` : "Nobody survives!", W / 2, H / 2, 48, "#fff", "center", INK);
    hud(g, env.players, scores(s.ps), W, env.me); drawCd(g, s, W, H);
  },
};
export default game;
