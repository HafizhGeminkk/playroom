import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, circle, hud, pcolor, pname, text, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, C = 10, GW = 96, GH = 49, OY = 50, GOAL = 3;
type P = { id: string; x: number; y: number; dx: number; dy: number; alive: boolean; wins: number; path: number[] };
type S = { cd?: number; acc: number; pause: number; grid?: number[]; ps: P[] };
function reset(s: S) {
  s.grid = new Array(GW * GH).fill(0); s.cd = 2; s.acc = 0;
  const starts = [[12, 24, 1, 0], [83, 24, -1, 0], [48, 6, 0, 1], [48, 42, 0, -1]];
  s.ps.forEach((p, i) => { const [x, y, dx, dy] = starts[i]; Object.assign(p, { x, y, dx, dy, alive: true, path: [x, y] }); s.grid![y * GW + x] = i + 1; });
}

const game: GameDef<S> = {
  meta: {
    id: "light-trails", name: "Light Trails", category: "action", minPlayers: 2, maxPlayers: 4,
    description: "Your bike leaves a wall of light. Box your rivals in before they box you.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 3,
    howTo: ["You never stop moving. Push a direction to turn.", "Touching any trail or the wall crashes you.", "Last rider alive wins the round. First to 3 wins."],
    style: "Neon grid", accent: "#f72585",
  },
  W, H,
  init(players) { const s: S = { acc: 0, pause: 0, ps: players.map((p) => ({ id: p.id, x: 0, y: 0, dx: 1, dy: 0, alive: true, wins: 0, path: [] })) }; reset(s); s.cd = 3; return s; },
  tick(s, inputs, dt) {
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0 && !s.ps.some((p) => p.wins >= GOAL)) reset(s); return; }
    for (const p of s.ps) if (p.alive) {
      const i = inputs[p.id]; let nx = 0, ny = 0;
      if (Math.abs(i.x) > 0.5 && Math.abs(i.x) >= Math.abs(i.y)) nx = Math.sign(i.x); else if (Math.abs(i.y) > 0.5) ny = Math.sign(i.y);
      if ((nx || ny) && !(nx === -p.dx && ny === -p.dy) && !(nx === p.dx && ny === p.dy)) { (p as any).qx = nx; (p as any).qy = ny; }
    }
    if (counting(s, dt)) return;
    s.acc += dt;
    while (s.acc >= 0.045) {
      s.acc -= 0.045;
      for (const p of s.ps) if (p.alive) {
        const q = p as any;
        if (q.qx !== undefined && !(q.qx === -p.dx && q.qy === -p.dy)) { p.dx = q.qx; p.dy = q.qy; p.path.push(p.x, p.y); } q.qx = undefined;
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0 || p.y < 0 || p.x >= GW || p.y >= GH || s.grid![p.y * GW + p.x]) { p.alive = false; p.path.push(p.x - p.dx, p.y - p.dy); fx(s, "boom"); }
      }
      s.ps.forEach((p, i) => { if (p.alive) s.grid![p.y * GW + p.x] = i + 1; });
      const alive = s.ps.filter((p) => p.alive);
      if (alive.length <= 1) { if (alive[0]) { alive[0].wins++; fx(s, "win"); } s.pause = 1.6; break; }
    }
  },
  view: (s) => ({ ...s, grid: undefined }),
  result: (s) => (s.ps.some((p) => p.wins >= GOAL) && s.pause <= 0 ? byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.wins]))) : null),
  render(g, s, env) {
    bg(g, W, H, "#10002b"); g.strokeStyle = "#240046"; g.lineWidth = 1;
    for (let x = 0; x <= GW; x += 4) { g.beginPath(); g.moveTo(x * C, OY); g.lineTo(x * C, OY + GH * C); g.stroke(); }
    for (let y = 0; y <= GH; y += 4) { g.beginPath(); g.moveTo(0, OY + y * C); g.lineTo(W, OY + y * C); g.stroke(); }
    g.lineCap = "round"; g.lineJoin = "round";
    for (const p of s.ps) {
      const c = pcolor(env.players, p.id); g.shadowColor = c; g.shadowBlur = 10; g.strokeStyle = c; g.lineWidth = 6; g.globalAlpha = p.alive ? 1 : 0.35;
      g.beginPath(); for (let i = 0; i < p.path.length; i += 2) g[i ? "lineTo" : "moveTo"](p.path[i] * C + 5, OY + p.path[i + 1] * C + 5);
      if (p.alive) g.lineTo(p.x * C + 5, OY + p.y * C + 5); g.stroke();
      if (p.alive) circle(g, p.x * C + 5, OY + p.y * C + 5, 7, "#fff", null);
    }
    g.globalAlpha = 1; g.shadowBlur = 0;
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.wins])), W, env.me);
    if (s.pause > 0) { const w = s.ps.find((p) => p.alive); text(g, w ? `${pname(env.players, w.id)} survives!` : "Double crash!", W / 2, 110, 36, "#fff", "center", INK); }
    drawCd(g, s, W, H);
  },
};
export default game;
