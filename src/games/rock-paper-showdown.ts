import { GameDef, byScore, fx } from "@/sdk/types";
import { bg, blob, pcolor, pname, rrect, text, timer, INK } from "@/sdk/draw";

const W = 960, H = 540, GOAL = 4, MAXR = 12, PICK = 8, SHOW = 2.4, ICON = ["✊", "✋", "✌"], NAME = ["Rock", "Paper", "Scissors"];
type S = { ids: string[]; picks: number[]; phase: "pick" | "show"; t: number; wins: number[]; round: number; res: number };
const btn = (i: number) => ({ x: 255 + i * 160, y: 400, w: 130, h: 110 });

const game: GameDef<S, any> = {
  meta: {
    id: "rock-paper-showdown", name: "Rock Paper Showdown", category: "party", minPlayers: 2, maxPlayers: 2,
    description: "Secret picks, simultaneous reveal. First to four wins takes it.",
    modes: ["online"], controls: ["pointer"], difficulty: "easy", minutes: 1,
    howTo: ["Secretly tap rock, paper or scissors.", "Both picks are revealed together. Too slow and one is picked for you.", "First to 4 round wins."],
    style: "Bold duel", accent: "#e63946",
  },
  W, H,
  init: (players) => ({ ids: players.map((p) => p.id), picks: [-1, -1], phase: "pick", t: 0, wins: [0, 0], round: 1, res: -1 }),
  tick(s, _i, dt, rng) {
    s.t += dt;
    if (s.phase === "pick" && s.t >= PICK) { s.picks = s.picks.map((p) => (p < 0 ? Math.floor(rng() * 3) : p)); reveal(s); }
    else if (s.phase === "show" && s.t >= SHOW) { s.round++; s.picks = [-1, -1]; s.phase = "pick"; s.t = 0; s.res = -1; }
  },
  action(s, pid, a) {
    const k = s.ids.indexOf(pid);
    if (k < 0 || s.phase !== "pick" || s.picks[k] !== -1 || !Number.isInteger(a.i) || a.i < 0 || a.i > 2) return;
    s.picks[k] = a.i; fx(s, "click"); if (s.picks.every((p) => p >= 0)) reveal(s);
  },
  view(s, pid) { return s.phase === "show" ? s : { ...s, picks: s.picks.map((p, k) => (s.ids[k] === pid ? p : p < 0 ? -1 : 9)) }; },
  result: (s) => (s.phase === "show" && s.t >= SHOW - 0.05 && (Math.max(...s.wins) >= GOAL || s.round >= MAXR) ? byScore({ [s.ids[0]]: s.wins[0], [s.ids[1]]: s.wins[1] }) : null),
  render(g, v, env) {
    bg(g, W, H, "#1d3557"); text(g, `Round ${v.round}   ·   first to ${GOAL}`, W / 2, 36, 22, "#f1faee");
    if (v.phase === "pick") timer(g, PICK - v.t, W / 2, 80);
    v.ids.forEach((id: string, k: number) => {
      const x = k ? 700 : 260, p = v.picks[k];
      blob(g, x, 150, 34, pcolor(env.players, id), k ? -1 : 1, 0); text(g, pname(env.players, id) + (id === env.me ? " (you)" : ""), x, 205, 20, "#fff", "center", INK); text(g, `${v.wins[k]}`, x, 100, 40, "#ffd23f", "center", INK);
      rrect(g, x - 70, 230, 140, 140, 20, v.phase === "show" && v.res === k ? "#06d6a0" : "#f1faee");
      text(g, p < 0 ? "…" : p > 2 ? "✓" : ICON[p], x, 302, 76);
    });
    text(g, v.phase === "show" ? (v.res < 0 ? "Draw!" : `${pname(env.players, v.ids[v.res])} wins the round`) : "VS", W / 2, 300, v.phase === "show" ? 24 : 54, "#fff", "center", INK);
    const k = env.me ? v.ids.indexOf(env.me) : -1;
    if (k >= 0 && v.phase === "pick") for (let i = 0; i < 3; i++) { const b = btn(i); rrect(g, b.x, b.y, b.w, b.h, 18, v.picks[k] === i ? "#ffd23f" : v.picks[k] >= 0 ? "#8d99ae" : "#fff"); text(g, ICON[i], b.x + b.w / 2, b.y + 46, 50); text(g, NAME[i], b.x + b.w / 2, b.y + 92, 16); }
  },
  pointer(_v, _env, ev) { if (ev.type !== "down") return null; for (let i = 0; i < 3; i++) { const b = btn(i); if (ev.x >= b.x && ev.x <= b.x + b.w && ev.y >= b.y && ev.y <= b.y + b.h) return { i }; } return null; },
};
function reveal(s: S) { const [a, b] = s.picks; s.res = a === b ? -1 : (a - b + 3) % 3 === 1 ? 0 : 1; if (s.res >= 0) s.wins[s.res]++; s.phase = "show"; s.t = 0; fx(s, s.res < 0 ? "tick" : "win"); }
export default game;
