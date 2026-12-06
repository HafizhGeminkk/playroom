import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, blob, hud, pcolor, pname, text, INK } from "@/sdk/draw";

const W = 960, H = 540, ROUNDS = 5;
type S = { round: number; phase: "wait" | "go" | "show"; t: number; at: number; winner: string | null; ps: { id: string; score: number; foul: boolean; held: boolean; ms: number }[] };
function next(s: S, rng: () => number) { s.phase = "wait"; s.t = 0; s.at = 1.5 + rng() * 3.5; s.winner = null; for (const p of s.ps) { p.foul = false; p.ms = 0; } }

const game: GameDef<S> = {
  meta: {
    id: "quick-draw", name: "Quick Draw", category: "party", minPlayers: 2, maxPlayers: 4,
    description: "Wait for the signal, then hit your button first. Jump the gun and you sit the round out.",
    modes: ["local", "online", "phone"], controls: ["gamepad"], difficulty: "easy", minutes: 1,
    howTo: ["Wait for the screen to turn green.", "First to press A wins the round.", "Press early and you are disqualified for that round. 5 rounds."],
    style: "Bold colour fields", accent: "#2ec4b6", buttons: { a: "NOW!" }, noStick: true,
  },
  W, H,
  init(players, rng) { const s: S = { round: 1, phase: "wait", t: 0, at: 0, winner: null, ps: players.map((p) => ({ id: p.id, score: 0, foul: false, held: true, ms: 0 })) }; next(s, rng); s.at += 1.5; return s; },
  tick(s, inputs, dt, rng) {
    s.t += dt;
    if (s.phase === "show") { if (s.t > 2.2) { s.round++; if (s.round <= ROUNDS) next(s, rng); } for (const p of s.ps) p.held = inputs[p.id].a; return; }
    if (s.phase === "wait" && s.t >= s.at) { s.phase = "go"; s.t = 0; fx(s, "go"); }
    for (const p of s.ps) {
      const a = inputs[p.id].a, pressed = a && !p.held; p.held = a;
      if (!pressed || p.foul || s.phase === "show") continue;
      if (s.phase === "wait") { p.foul = true; fx(s, "boom"); } else { s.winner = p.id; p.score++; p.ms = Math.round(s.t * 1000); s.phase = "show"; s.t = 0; fx(s, "win"); }
    }
    if (s.phase !== "show" && (s.ps.every((p) => p.foul) || (s.phase === "go" && s.t > 4))) { s.phase = "show"; s.t = 0; }
  },
  result: (s) => (s.round > ROUNDS ? byScore(Object.fromEntries(s.ps.map((p) => [p.id, p.score]))) : null),
  render(g, s, env) {
    bg(g, W, H, s.phase === "go" ? "#2ec4b6" : s.phase === "show" ? "#ffbf69" : "#e71d36");
    text(g, `Round ${Math.min(s.round, ROUNDS)} / ${ROUNDS}`, W / 2, 80, 26, "#fff", "center", INK);
    const w = s.ps.find((p) => p.id === s.winner);
    text(g, s.phase === "wait" ? "WAIT…" : s.phase === "go" ? "NOW!" : w ? `${pname(env.players, w.id)} — ${w.ms} ms` : "Nobody!", W / 2, 200, 96, "#fff", "center", INK);
    s.ps.forEach((p, i) => { const x = W / 2 + (i - (s.ps.length - 1) / 2) * 190; blob(g, x, 380, 44, pcolor(env.players, p.id), 0, p.id === s.winner ? -1 : 0, p.foul); text(g, p.foul ? "Too early!" : pname(env.players, p.id), x, 450, 20, "#fff", "center", INK); });
    hud(g, env.players, Object.fromEntries(s.ps.map((p) => [p.id, p.score])), W, env.me);
  },
};
export default game;
