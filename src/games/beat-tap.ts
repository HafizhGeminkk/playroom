import { GameDef, byScore, fx, pick } from "@/sdk/types";
import { bg, circle, hud, pcolor, pname, rrect, text, INK } from "@/sdk/draw";
import { scores } from "@/sdk/kit";

const W = 960, H = 540, LINE = 440, SPEED = 260, GOOD = 0.2, PERFECT = 0.09, LEAD = 3;
type P = { id: string; score: number; next: number; combo: number; held: boolean; flash: number; last: string };
type S = { t: number; beat: number; notes: number[]; ps: P[] };

const game: GameDef<S> = {
  meta: {
    id: "beat-tap", name: "Beat Tap", category: "party", minPlayers: 1, maxPlayers: 4,
    description: "Notes fall down every lane at once. Hit your button exactly on the line.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "medium", minutes: 1,
    howTo: ["Press A when a note reaches the line in your lane.", "Perfect timing is 3 points, close is 1. Streaks of 5 add a bonus point per hit.", "Pressing with no note nearby costs a point."],
    style: "Arcade rhythm", accent: "#f15bb5", buttons: { a: "Tap" }, noStick: true,
  },
  W, H,
  init(players, rng) { const notes: number[] = []; let t = LEAD; while (t < 48) { notes.push(Math.round(t * 1000) / 1000); t += pick([0.4, 0.4, 0.8, 0.8, 0.8, 1.2], rng); } return { t: 0, beat: 0, notes, ps: players.map((p) => ({ id: p.id, score: 0, next: 0, combo: 0, held: true, flash: 0, last: "" })) }; },
  tick(s, inputs, dt) {
    s.t += dt;
    while (s.beat < s.notes.length && s.notes[s.beat] <= s.t) { s.beat++; fx(s, "tick"); }
    for (const p of s.ps) {
      const a = inputs[p.id].a, press = a && !p.held; p.held = a; p.flash -= dt;
      if (p.next < s.notes.length && s.t - s.notes[p.next] > GOOD) { p.next++; p.combo = 0; p.last = "Miss"; p.flash = 0.4; }
      if (!press) continue;
      const d = p.next < s.notes.length ? Math.abs(s.t - s.notes[p.next]) : 9;
      if (d <= GOOD) { p.combo++; p.score += (d <= PERFECT ? 3 : 1) + (p.combo >= 5 ? 1 : 0); p.last = d <= PERFECT ? "Perfect" : "Good"; p.next++; }
      else { p.score = Math.max(0, p.score - 1); p.combo = 0; p.last = "Too early"; }
      p.flash = 0.4;
    }
  },
  result: (s) => (s.t > s.notes[s.notes.length - 1] + 1.5 ? byScore(scores(s.ps)) : null),
  render(g, s, env) {
    bg(g, W, H, "#10002b"); const n = s.ps.length, lw = Math.min(200, (W - 80) / n), x0 = W / 2 - (n * lw) / 2;
    s.ps.forEach((p, k) => {
      const x = x0 + k * lw, c = pcolor(env.players, p.id); rrect(g, x + 6, 50, lw - 12, H - 60, 14, "#240046", p.id === env.me ? "#fff" : INK, p.id === env.me ? 4 : 2);
      rrect(g, x + 6, LINE - 5, lw - 12, 10, 5, "#ffffff55", null);
      for (let j = p.next; j < s.notes.length; j++) { const y = LINE - (s.notes[j] - s.t) * SPEED; if (y < 40) break; if (y < H - 10) circle(g, x + lw / 2, y, 22, c); }
      circle(g, x + lw / 2, LINE, 28, undefined, p.flash > 0.25 ? "#fff" : c, 5);
      if (p.flash > 0) text(g, p.last, x + lw / 2, LINE - 60, 22, p.last === "Perfect" ? "#fee440" : p.last === "Good" ? "#b9fbc0" : "#ff8fab", "center", INK);
      text(g, pname(env.players, p.id).slice(0, 10), x + lw / 2, H - 46, 16, "#fff"); if (p.combo >= 2) text(g, `${p.combo} streak`, x + lw / 2, H - 24, 14, "#fee440");
    });
    hud(g, env.players, scores(s.ps), W, env.me);
    if (s.t < LEAD - 0.5) text(g, "Get ready…", W / 2, 200, 44, "#fff", "center", INK);
  },
};
export default game;
