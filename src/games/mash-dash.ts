import { GameDef, fx } from "@/sdk/types";
import { bg, blob, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";
import { counting, drawCd } from "@/sdk/kit";

const W = 960, H = 540, LEN = 100, TIME = 40, STEP = 1.25;
type P = { id: string; m: number; want: "a" | "b"; ha: boolean; hb: boolean; done: number; bob: number };
type S = { cd?: number; t: number; ps: P[] };

const game: GameDef<S> = {
  meta: {
    id: "mash-dash", name: "Mash Dash", category: "sports", minPlayers: 1, maxPlayers: 4,
    description: "A 100 metre sprint powered by your thumbs. Left, right, left, right.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Press A and B in turn to run. Each correct step moves you forward.", "Pressing the same button twice in a row does nothing.", "First across the 100 m line wins. The race stops after 40 seconds."],
    style: "Track day", accent: "#e63946", buttons: { a: "Left", b: "Right" }, noStick: true,
  },
  W, H,
  init: (players) => ({ t: 0, ps: players.map((p) => ({ id: p.id, m: 0, want: "a", ha: true, hb: true, done: 0, bob: 0 })) }),
  tick(s, inputs, dt) {
    if (counting(s, dt)) return;
    s.t += dt;
    for (const p of s.ps) {
      const i = inputs[p.id], pa = i.a && !p.ha, pb = i.b && !p.hb; p.ha = i.a; p.hb = i.b; p.bob -= dt;
      if (p.done) continue;
      if ((p.want === "a" && pa) || (p.want === "b" && pb)) { p.m += STEP; p.want = p.want === "a" ? "b" : "a"; p.bob = 0.1; if (p.m >= LEN) { p.m = LEN; p.done = Math.round(s.t * 100) / 100; fx(s, "win"); } else fx(s, "kick"); }
    }
  },
  result(s) {
    if (s.t < TIME && s.ps.some((p) => !p.done)) return null;
    // finishers rank by time (score above 100), everyone else by distance
    const sc = Object.fromEntries(s.ps.map((p) => [p.id, p.done ? 100 + Math.round((TIME - p.done) * 10) : Math.floor(p.m)])), best = Math.max(...Object.values(sc));
    return { scores: sc, winners: Object.keys(sc).filter((id) => sc[id] === best) };
  },
  render(g, s, env) {
    bg(g, W, H, "#2d6a4f"); const n = s.ps.length, lh = Math.min(100, 400 / n), y0 = 290 - (n * lh) / 2, X0 = 90, X1 = W - 90;
    s.ps.forEach((p, k) => {
      const y = y0 + k * lh, x = X0 + (p.m / LEN) * (X1 - X0), c = pcolor(env.players, p.id); rrect(g, 30, y, W - 60, lh - 8, 10, "#d62828", "#fff", 3);
      rrect(g, X1 + 20, y, 8, lh - 8, 0, "#fff", null); blob(g, x, y + lh / 2 - 4 - (p.bob > 0 ? 6 : 0), Math.min(24, lh / 2 - 10), c, 1, 0);
      text(g, `${pname(env.players, p.id).slice(0, 9)}${p.id === env.me ? " (you)" : ""}`, 44, y + 14, 14, "#fff", "left");
      text(g, p.done ? `${p.done.toFixed(2)} s` : `${Math.floor(p.m)} m · press ${p.want === "a" ? "A" : "B"}`, W - 44, y + 14, 14, "#fff", "right");
    });
    timer(g, TIME - s.t, W / 2, 40); drawCd(g, s, W, H); g.strokeStyle = INK;
  },
};
export default game;
