import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, hud, pname, rrect, text, INK } from "@/sdk/draw";

const W = 960, H = 540, ROUNDS = 8, STEP = 0.6;
const PADS = [[250, 110, "#ef476f"], [490, 110, "#ffd166"], [250, 310, "#06d6a0"], [490, 310, "#118ab2"]] as const, PS = 220, PH = 180;
/** prog: how many steps a player has repeated this round; -1 = made a mistake */
type S = { ids: string[]; seq: number[]; phase: "show" | "input" | "score"; t: number; round: number; prog: Record<string, number>; scores: Record<string, number> };
const len = (s: S) => s.round + 1;

const game: GameDef<S> = {
  meta: {
    id: "memory-lights", name: "Memory Lights", category: "party", minPlayers: 1, maxPlayers: 8,
    description: "Watch the pads flash, then repeat the pattern. It gets one step longer every round.",
    modes: ["online"], controls: ["pointer"], difficulty: "medium", minutes: 2,
    howTo: ["Watch the sequence of flashing pads.", "When it says Go, tap the pads in the same order on your own screen.", "A full correct pattern scores its length. One wrong tap and you sit the round out. 8 rounds."],
    style: "Glowing pads", accent: "#06d6a0",
  },
  W, H,
  init(players, rng) { const ids = players.map((p) => p.id); return { ids, seq: Array.from({ length: ROUNDS + 1 }, () => Math.floor(rng() * 4)), phase: "show", t: -1, round: 1, prog: Object.fromEntries(ids.map((id) => [id, 0])), scores: Object.fromEntries(ids.map((id) => [id, 0])) }; },
  tick(s, _i, dt) {
    s.t += dt;
    if (s.phase === "show" && s.t >= len(s) * STEP) { s.phase = "input"; s.t = 0; fx(s, "go"); }
    else if (s.phase === "input" && (s.t >= 3 + len(s) * 1.5 || s.ids.every((id) => s.prog[id] < 0 || s.prog[id] >= len(s)))) { for (const id of s.ids) if (s.prog[id] >= len(s)) s.scores[id] += len(s); s.phase = "score"; s.t = 0; }
    else if (s.phase === "score" && s.t >= 2) { s.round++; s.phase = "show"; s.t = -0.6; for (const id of s.ids) s.prog[id] = 0; }
  },
  action(s, pid, a) {
    if (s.phase !== "input" || !Number.isInteger(a.i) || a.i < 0 || a.i > 3) return;
    const p = s.prog[pid]; if (p === undefined || p < 0 || p >= len(s)) return;
    if (s.seq[p] === a.i) { s.prog[pid] = p + 1; fx(s, p + 1 >= len(s) ? "win" : "click"); } else { s.prog[pid] = -1; fx(s, "wrong"); }
  },
  result: (s) => (s.round > ROUNDS ? byScore(s.scores) : null),
  render(g, s, env) {
    bg(g, W, H, "#073b4c"); hud(g, env.players, s.scores, W, env.me);
    const n = len(s), k = Math.floor(s.t / STEP), lit = s.phase === "show" && s.t >= 0 && k < n && s.t - k * STEP < STEP * 0.7 ? s.seq[k] : -1, mine = env.me ? s.prog[env.me] : undefined;
    PADS.forEach(([x, y, c], i) => { g.globalAlpha = lit === i ? 1 : s.phase === "input" && mine !== undefined && mine >= 0 && mine < n ? 0.75 : 0.3; rrect(g, x, y, PS, PH, 24, c, lit === i ? "#fff" : INK, lit === i ? 8 : 4); g.globalAlpha = 1; });
    text(g, `Round ${Math.min(s.round, ROUNDS)} / ${ROUNDS}`, 120, 80, 22, "#fff");
    const msg = s.phase === "show" ? "Watch…" : s.phase === "score" ? "Next pattern coming" : mine === undefined ? "Players are repeating" : mine < 0 ? "Wrong pad!" : mine >= n ? "Got it!" : `Go! ${mine} / ${n}`;
    text(g, msg, 840, 250, 26, "#fff", "center", INK);
    s.ids.forEach((id, j) => { const p = s.prog[id]; text(g, `${pname(env.players, id).slice(0, 8)} ${s.phase === "show" ? "" : p < 0 ? "✕" : p >= n ? "✓" : "…"}`, 30, 150 + j * 30, 16, "#fff", "left"); });
  },
  pointer(s, env, ev) {
    if (ev.type !== "down" || !env.me) return null;
    const i = PADS.findIndex(([x, y]) => ev.x >= x && ev.x <= x + PS && ev.y >= y && ev.y <= y + PH);
    return i >= 0 ? { i } : null;
  },
};
export default game;
