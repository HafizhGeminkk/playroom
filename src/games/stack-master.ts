import { GameDef, fx } from "@/sdk/types";
import { bg, hud, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, BH = 22, BASE = 500;
type Lane = { id: string; stack: { x: number; w: number }[]; x: number; w: number; dir: number; out: boolean; held: boolean; perfect: number };
type S = { cd?: number; time: number; lw: number; ps: Lane[] };

const game: GameDef<S> = {
  meta: {
    id: "stack-master", name: "Stack Master", category: "physics", minPlayers: 1, maxPlayers: 4,
    description: "Drop sliding blocks onto your tower. Overhang gets sliced off. Tallest tower wins.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Press A to drop the sliding block.", "Only the part that overlaps stays.", "Miss completely and your tower is finished. 60 seconds."],
    style: "Pastel blocks", accent: "#b5179e", buttons: { a: "Drop" }, noStick: true,
  },
  W, H,
  init(players) { const lw = W / players.length; return { time: 60, lw, ps: players.map((p) => ({ id: p.id, stack: [{ x: lw / 2 - 60, w: 120 }], x: 0, w: 120, dir: 1, out: false, held: false, perfect: 0 })) }; },
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.time -= dt;
    for (const p of s.ps) {
      p.perfect = Math.max(0, p.perfect - dt); if (p.out) continue;
      const sp = 170 + p.stack.length * 9; p.x += p.dir * sp * dt;
      if (p.x < 4) { p.x = 4; p.dir = 1; } if (p.x + p.w > s.lw - 4) { p.x = s.lw - 4 - p.w; p.dir = -1; }
      const a = inputs[p.id].a;
      if (a && !p.held) {
        const top = p.stack[p.stack.length - 1]; let l = Math.max(p.x, top.x), r = Math.min(p.x + p.w, top.x + top.w);
        if (r - l <= 2) { p.out = true; fx(s, "boom"); }
        else { if (Math.abs(p.x - top.x) < 5) { l = top.x; r = top.x + top.w; p.perfect = 0.6; fx(s, "win"); } else fx(s, "drop"); p.stack.push({ x: l, w: r - l }); p.w = r - l; p.x = p.dir > 0 ? 4 : s.lw - 4 - p.w; }
      }
      p.held = a;
    }
  },
  result(s) {
    if (s.time > 0 && !s.ps.every((p) => p.out)) return null;
    const scores: Record<string, number> = {}; for (const p of s.ps) scores[p.id] = p.stack.length - 1;
    const best = Math.max(...Object.values(scores)); return { scores, winners: Object.keys(scores).filter((k) => scores[k] === best) };
  },
  render(g, s, env) {
    bg(g, W, H, "#fdf0ff");
    s.ps.forEach((p, i) => {
      const ox = i * s.lw, c = pcolor(env.players, p.id); if (i % 2) { g.fillStyle = "#f6dcfb"; g.fillRect(ox, 46, s.lw, H); }
      const n = p.stack.length, off = Math.max(0, n - 15) * BH;
      p.stack.forEach((b, k) => { const y = BASE - k * BH + off; if (y < H + BH) { g.globalAlpha = 0.55 + 0.45 * ((k % 5) / 4); rrect(g, ox + b.x, y - BH, b.w, BH, 5, c); g.globalAlpha = 1; } });
      if (!p.out) rrect(g, ox + p.x, BASE - n * BH + off - BH - 8, p.w, BH, 5, c);
      text(g, p.out ? "TOPPLED" : p.perfect > 0 ? "PERFECT!" : "", ox + s.lw / 2, 90, 26, p.out ? "#ff5a5f" : "#b5179e", "center", "#fff");
      text(g, pname(env.players, p.id), ox + s.lw / 2, H - 16, 18, INK);
    });
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.stack.length - 1])), W, env.me); timer(g, s.time, W - 44, 62); drawCd(g, s, W, H);
  },
};
export default game;
