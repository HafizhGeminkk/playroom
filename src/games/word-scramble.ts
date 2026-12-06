import { GameDef, byScore, fx, shuffle } from "@/sdk/types";
import { bg, hud, pname, rrect, text, timer, INK } from "@/sdk/draw";

const W = 960, H = 540, ROUNDS = 8, ASK = 20, SHOW = 2.5;
const WORDS = ["planet", "guitar", "window", "pencil", "rocket", "garden", "bridge", "castle", "monkey", "orange", "school", "friend", "dragon", "pirate", "jungle", "silver", "button", "candle", "puzzle", "rabbit", "island", "market", "tunnel", "winter", "summer", "pocket", "thunder", "blanket", "kitchen", "holiday", "diamond", "captain", "library", "morning", "picture", "rainbow", "volcano", "village", "balloon", "chicken"];
type S = { ids: string[]; words: string[]; i: number; scr: string; t: number; phase: "ask" | "show"; winner: string | null; scores: Record<string, number> };
function next(s: S, rng: () => number) { const w = s.words[s.i]; let scr = w; for (let k = 0; k < 10 && scr === w; k++) scr = shuffle(w.split(""), rng).join(""); s.scr = scr; s.t = 0; s.phase = "ask"; s.winner = null; }

const game: GameDef<S, any> = {
  meta: {
    id: "word-scramble", name: "Word Scramble", category: "party", minPlayers: 1, maxPlayers: 8,
    description: "Unscramble the letters and type the word before anyone else.",
    modes: ["online"], controls: ["text"], difficulty: "medium", minutes: 2,
    howTo: ["Rearrange the jumbled letters in your head.", "Type the word and press Send. The first correct answer takes the round.", "Faster answers score more. 8 rounds."],
    style: "Letter tiles", accent: "#00afb9",
  },
  W, H,
  init(players, rng) { const ids = players.map((p) => p.id); const s: S = { ids, words: shuffle(WORDS, rng).slice(0, ROUNDS), i: 0, scr: "", t: 0, phase: "ask", winner: null, scores: Object.fromEntries(ids.map((id) => [id, 0])) }; next(s, rng); return s; },
  tick(s, _i, dt, rng) {
    s.t += dt;
    if (s.phase === "ask" && s.t >= ASK) { s.phase = "show"; s.t = 0; fx(s, "wrong"); }
    else if (s.phase === "show" && s.t >= SHOW) { s.i++; if (s.i < ROUNDS) next(s, rng); }
  },
  action(s, pid, a) {
    if (s.phase !== "ask" || s.i >= ROUNDS || typeof a.text !== "string") return;
    if (a.text.trim().toLowerCase() !== s.words[s.i]) return;
    s.winner = pid; s.scores[pid] += 100 - Math.floor(s.t) * 4; s.phase = "show"; s.t = 0; fx(s, "win");
  },
  view: (s) => ({ ...s, words: undefined, answer: s.phase === "show" ? s.words[Math.min(s.i, ROUNDS - 1)] : "" }),
  result: (s) => (s.i >= ROUNDS ? byScore(s.scores) : null),
  render(g, v, env) {
    bg(g, W, H, "#0081a7"); hud(g, env.players, v.scores, W, env.me);
    text(g, `Word ${Math.min(v.i + 1, ROUNDS)} / ${ROUNDS}`, 60, 80, 22, "#fdfcdc", "left");
    if (v.phase === "ask") timer(g, ASK - v.t, W - 80, 80);
    const letters: string[] = (v.phase === "show" ? v.answer : v.scr).toUpperCase().split(""), tw = 84, x0 = W / 2 - (letters.length * tw) / 2;
    letters.forEach((c, i) => { const bob = v.phase === "ask" ? Math.sin(env.t * 3 + i) * 5 : 0; rrect(g, x0 + i * tw + 5, 200 + bob, tw - 10, 96, 14, v.phase === "show" ? "#b9fbc0" : "#fed9b7"); text(g, c, x0 + i * tw + tw / 2, 250 + bob, 58); });
    text(g, v.phase === "ask" ? "Type the word below" : v.winner ? `${pname(env.players, v.winner)} got it!` : "Nobody got it", W / 2, 380, 32, "#fff", "center", INK);
  },
};
export default game;
