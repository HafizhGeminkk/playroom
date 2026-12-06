import { GameDef, byScore, fx, shuffle } from "@/sdk/types";
import { bg, hud, pname, rrect, text, timer, INK } from "@/sdk/draw";

const W = 960, H = 540, ROUNDS = 5, ASK = 45, SHOW = 3;
const WORDS = ["elephant", "treasure", "mountain", "football", "dinosaur", "sandwich", "umbrella", "notebook", "airplane", "campfire", "painting", "kangaroo", "computer", "starfish", "blizzard", "lemonade", "backpack", "skeleton", "magician", "hospital", "necklace", "pancakes", "scooter", "lantern", "octopus", "penguin", "giraffe", "popcorn", "cabbage", "whistle"];
type S = { ids: string[]; words: string[]; i: number; t: number; phase: "ask" | "show"; open: string; tried: string; note: string; scores: Record<string, number> };
const solved = (s: S) => s.words[s.i].split("").every((c) => s.open.includes(c));

const game: GameDef<S, any> = {
  meta: {
    id: "letter-hunt", name: "Letter Hunt", category: "party", minPlayers: 1, maxPlayers: 8,
    description: "A hidden word, one letter at a time. Everyone guesses at once, so be quick with the good letters.",
    modes: ["online"], controls: ["text"], difficulty: "easy", minutes: 3,
    howTo: ["Type a single letter and press Send. Each time it appears in the word you score 10.", "A letter that is not in the word costs 5.", "Type the whole word to take 20 for every letter still hidden. 5 words."],
    style: "Chalkboard", accent: "#52b788",
  },
  W, H,
  init(players, rng) { const ids = players.map((p) => p.id); return { ids, words: shuffle(WORDS, rng).slice(0, ROUNDS), i: 0, t: 0, phase: "ask", open: "", tried: "", note: "", scores: Object.fromEntries(ids.map((id) => [id, 0])) }; },
  tick(s, _i, dt) {
    s.t += dt;
    if (s.phase === "ask" && s.t >= ASK) { s.phase = "show"; s.t = 0; s.note = "Time is up"; fx(s, "wrong"); }
    else if (s.phase === "show" && s.t >= SHOW) { s.i++; s.t = 0; s.phase = "ask"; s.open = ""; s.tried = ""; s.note = ""; }
  },
  action(s, pid, a) {
    if (s.phase !== "ask" || s.i >= ROUNDS || typeof a.text !== "string" || !(pid in s.scores)) return;
    const g = a.text.trim().toLowerCase(), w = s.words[s.i];
    if (/^[a-z]$/.test(g)) {
      if (s.tried.includes(g)) return; s.tried += g;
      const n = w.split("").filter((c) => c === g).length;
      if (n) { s.open += g; s.scores[pid] += 10 * n; s.note = `${pid}:found ${g.toUpperCase()}`; fx(s, "eat"); } else { s.scores[pid] = Math.max(0, s.scores[pid] - 5); s.note = `${pid}:missed with ${g.toUpperCase()}`; fx(s, "wrong"); }
      if (solved(s)) { s.phase = "show"; s.t = 0; fx(s, "win"); }
    } else if (g === w) { s.scores[pid] += 20 * w.split("").filter((c) => !s.open.includes(c)).length; s.open = w; s.note = `${pid}:solved it`; s.phase = "show"; s.t = 0; fx(s, "win"); }
  },
  view(s) { const w = s.words[Math.min(s.i, ROUNDS - 1)]; return { i: s.i, t: s.t, phase: s.phase, tried: s.tried, note: s.note, scores: s.scores, mask: w.split("").map((c) => (s.phase === "show" || s.open.includes(c) ? c : "_")) }; },
  result: (s) => (s.i >= ROUNDS ? byScore(s.scores) : null),
  render(g, v, env) {
    bg(g, W, H, "#1b4332"); hud(g, env.players, v.scores, W, env.me); text(g, `Word ${Math.min(v.i + 1, ROUNDS)} / ${ROUNDS}`, 60, 80, 22, "#d8f3dc", "left"); if (v.phase === "ask") timer(g, ASK - v.t, W - 80, 80);
    const m: string[] = v.mask, tw = 80, x0 = W / 2 - (m.length * tw) / 2;
    m.forEach((c, i) => { rrect(g, x0 + i * tw + 5, 170, tw - 10, 96, 12, c === "_" ? "#2d6a4f" : "#d8f3dc"); if (c !== "_") text(g, c.toUpperCase(), x0 + i * tw + tw / 2, 220, 54); });
    "abcdefghijklmnopqrstuvwxyz".split("").forEach((c, i) => { const used = v.tried.includes(c), hit = m.includes(c); rrect(g, 142 + (i % 13) * 52, 320 + Math.floor(i / 13) * 52, 44, 44, 8, !used ? "#40916c" : hit ? "#b7e4c7" : "#081c15", INK, 2); text(g, c.toUpperCase(), 164 + (i % 13) * 52, 343 + Math.floor(i / 13) * 52, 22, !used ? "#fff" : hit ? INK : "#40916c"); });
    const [who, what] = String(v.note).includes(":") ? String(v.note).split(":") : ["", v.note];
    text(g, who ? `${pname(env.players, who)} ${what}` : what || "Type a letter, or the whole word", W / 2, 470, 26, "#fff", "center", INK);
  },
};
export default game;
