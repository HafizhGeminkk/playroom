import { GameDef, byScore, clamp, fx } from "@/sdk/types";
import { bg, blob, circle, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, NEED = 2, MAXR = 5, RT = 20;
type S = { cd?: number; round: number; pos: number; t: number; wins: [number, number]; pause: number; last: number; ps: { id: string; side: 0 | 1; held: boolean; pull: number }[] };

const game: GameDef<S> = {
  meta: {
    id: "tug-of-war", name: "Tug of War", category: "party", minPlayers: 2, maxPlayers: 4,
    description: "Hammer your button to drag the other team over the line.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Tap A as fast as you can to pull. Holding does nothing.", "Players 1 and 3 pull left, 2 and 4 pull right. Smaller teams pull harder to keep it fair.", "Drag the flag past your marker to win a round. First team to 2 rounds."],
    style: "Village fair", accent: "#e76f51", buttons: { a: "Pull!" }, noStick: true,
  },
  W, H,
  init: (players) => ({ round: 1, pos: 0, t: RT, wins: [0, 0], pause: 0, last: -1, ps: players.map((p, k) => ({ id: p.id, side: (k % 2) as 0 | 1, held: true, pull: 0 })) }),
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { s.round++; s.pos = 0; s.t = RT; s.cd = 2; } for (const p of s.ps) p.held = inputs[p.id].a; return; }
    s.t -= dt;
    for (const p of s.ps) {
      const a = inputs[p.id].a; p.pull -= dt;
      if (a && !p.held) { const team = s.ps.filter((q) => q.side === p.side).length; s.pos += ((p.side ? 1 : -1) * 0.04) / team; p.pull = 0.12; fx(s, "kick"); }
      p.held = a;
    }
    s.pos = clamp(s.pos, -1, 1);
    if (Math.abs(s.pos) >= 1 || s.t <= 0) { s.last = s.pos === 0 ? -1 : s.pos > 0 ? 1 : 0; if (s.last >= 0) s.wins[s.last]++; s.pause = 2; fx(s, "win"); }
  },
  result(s) {
    if (s.pause > 0 || (s.wins[0] < NEED && s.wins[1] < NEED && s.round <= MAXR)) return null;
    return byScore(Object.fromEntries(s.ps.map((p) => [p.id, s.wins[p.side]])));
  },
  render(g, s, env) {
    bg(g, W, H, "#d8f3dc"); rrect(g, 0, 360, W, 180, 0, "#95d5b2", null);
    const cx = W / 2 + s.pos * 260; rrect(g, W / 2 - 262, 330, 4, 60, 2, "#e63946", null); rrect(g, W / 2 + 258, 330, 4, 60, 2, "#e63946", null);
    rrect(g, cx - 330, 316, 660, 8, 4, "#bc6c25"); g.fillStyle = "#e63946"; g.beginPath(); g.moveTo(cx, 320); g.lineTo(cx - 14, 350); g.lineTo(cx + 14, 350); g.fill(); circle(g, cx, 320, 6, "#fff");
    for (const side of [0, 1] as const) s.ps.filter((p) => p.side === side).forEach((p, j) => { const x = cx + (side ? 1 : -1) * (200 + j * 80) + (p.pull > 0 ? (side ? 8 : -8) : 0); blob(g, x, 310, 26, pcolor(env.players, p.id), side ? -1 : 1, 0); text(g, pname(env.players, p.id).slice(0, 9), x, 270, 15, INK); });
    text(g, `${s.wins[0]}  –  ${s.wins[1]}`, W / 2, 80, 56, "#fff", "center", INK); text(g, `Round ${Math.min(s.round, MAXR)}`, W / 2, 130, 20, INK); timer(g, s.t, W / 2, 170);
    if (s.pause > 0) text(g, s.last < 0 ? "Dead heat!" : s.last ? "Right team pulls it!" : "Left team pulls it!", W / 2, 460, 40, "#fff", "center", INK);
    drawCd(g, s, W, H);
  },
};
export default game;
